import fs from 'fs';
import type { AuthUser, TicketPriority, TicketStatus, TicketType } from '../types/domain.js';
import { query, withTransaction, type DbClient } from '../db/index.js';
import { ForbiddenError, NotFoundError, ValidationError } from '../utils/errors.js';
import { recordAuditLog } from './audit.service.js';
import { createNotification, notifyAdmins } from './notification.service.js';

interface TicketRow {
  id: string;
  ticket_number: string;
  reporter_id: string;
  category_id: string;
  room_id: string;
  ticket_type: TicketType;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  rejection_reason: string | null;
  resolution_notes: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}

const VALID_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  submitted: ['under_review'],
  under_review: ['assigned', 'rejected'],
  assigned: ['in_progress'],
  in_progress: ['resolved'],
  resolved: ['closed', 'reopened'],
  closed: [],
  rejected: [],
  reopened: ['under_review'],
};

export interface TicketFilterParams {
  status?: string;
  priority?: string;
  ticket_type?: string;
  category_id?: string;
  building_id?: string;
  floor_id?: string;
  room_id?: string;
  unresolved_only?: string;
  search?: string;
}

function readUploadedFileBuffer(file: Express.Multer.File): Buffer | null {
  if (file.buffer && file.buffer.length > 0) return file.buffer;
  if (file.path && fs.existsSync(file.path)) {
    return fs.readFileSync(file.path);
  }
  return null;
}

async function saveTicketAttachments(
  tx: DbClient,
  ticketId: string,
  uploadedBy: string,
  files: Express.Multer.File[],
  kind: 'report' | 'resolution_proof'
): Promise<void> {
  for (const file of files) {
    const fileData = readUploadedFileBuffer(file);
    await tx.query(
      `INSERT INTO ticket_attachments (ticket_id, uploaded_by, file_name, file_url, mime_type, file_size, attachment_kind, file_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        ticketId,
        uploadedBy,
        file.originalname,
        `/uploads/${file.filename}`,
        file.mimetype,
        file.size,
        kind,
        fileData,
      ]
    );
  }
}

export async function createTicket(
  reporter: AuthUser,
  input: {
    ticket_type: TicketType;
    category_id: string;
    room_id: string;
    title: string;
    description: string;
    preferred_date?: string | null;
    quantity?: number | null;
    purpose?: string | null;
  },
  files: Express.Multer.File[] = []
) {
  // BR-002 & BR-014: Room, floor, and building must all exist and be active
  const locRes = await query<{
    room_id: string;
    room_active: boolean;
    floor_active: boolean;
    building_active: boolean;
    building_name: string;
    room_number: string;
  }>(
    `SELECT r.id AS room_id, r.is_active AS room_active, f.is_active AS floor_active,
            b.is_active AS building_active, b.name AS building_name, r.room_number
     FROM rooms r
     JOIN floors f ON f.id = r.floor_id
     JOIN buildings b ON b.id = f.building_id
     WHERE r.id = $1`,
    [input.room_id]
  );

  const loc = locRes.rows[0];
  if (!loc) {
    throw new ValidationError('Selected room does not exist');
  }
  if (!loc.room_active || !loc.floor_active || !loc.building_active) {
    throw new ValidationError('Inactive buildings, floors, or rooms cannot be selected for new tickets');
  }

  // BR-004: Category must exist, be active, and match ticket_type
  const catRes = await query<{
    id: string;
    name: string;
    applicable_type: 'complaint' | 'service_request' | 'both';
    is_active: boolean;
  }>(`SELECT id, name, applicable_type, is_active FROM categories WHERE id = $1`, [input.category_id]);

  const category = catRes.rows[0];
  if (!category || !category.is_active) {
    throw new ValidationError('Selected category does not exist or is inactive');
  }
  if (category.applicable_type !== 'both' && category.applicable_type !== input.ticket_type) {
    throw new ValidationError(
      `Category "${category.name}" is only valid for ${category.applicable_type.replace('_', ' ')} submissions`
    );
  }

  return withTransaction(async (tx) => {
    const seqRes = await tx.query<{ seq: string }>(`SELECT nextval('ticket_number_seq')::text AS seq`);
    const year = new Date().getFullYear();
    const ticketNumber = `FAC-${year}-${seqRes.rows[0].seq.padStart(6, '0')}`;

    const inserted = await tx.query<TicketRow>(
      `INSERT INTO tickets (ticket_number, reporter_id, category_id, room_id, ticket_type, title, description, priority, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'medium', 'submitted')
       RETURNING *`,
      [
        ticketNumber,
        reporter.id,
        input.category_id,
        input.room_id,
        input.ticket_type,
        input.title,
        input.description,
      ]
    );
    const ticket = inserted.rows[0];

    if (input.ticket_type === 'service_request') {
      const hasDetails = input.preferred_date || input.quantity || input.purpose;
      if (hasDetails) {
        await tx.query(
          `INSERT INTO service_request_details (ticket_id, preferred_date, quantity, purpose)
           VALUES ($1, $2, $3, $4)`,
          [
            ticket.id,
            input.preferred_date ? input.preferred_date : null,
            input.quantity ?? null,
            input.purpose ?? null,
          ]
        );
      }
    }

    await saveTicketAttachments(tx, ticket.id, reporter.id, files, 'report');

    // BR-008: Initial status history entry
    await tx.query(
      `INSERT INTO ticket_status_history (ticket_id, changed_by, old_status, new_status, notes)
       VALUES ($1, $2, NULL, 'submitted', $3)`,
      [ticket.id, reporter.id, `${input.ticket_type === 'complaint' ? 'Complaint' : 'Service request'} submitted`]
    );

    await notifyAdmins(
      `New ${input.ticket_type === 'complaint' ? 'complaint' : 'service request'} ${ticket.ticket_number}: "${ticket.title}" at ${loc.building_name} (${loc.room_number}).`,
      ticket.id,
      tx
    );

    await recordAuditLog(
      {
        userId: reporter.id,
        action: 'TICKET_CREATED',
        entityType: 'ticket',
        entityId: ticket.id,
        details: { ticket_number: ticket.ticket_number, ticket_type: ticket.ticket_type },
      },
      tx
    );

    return ticket;
  });
}

export async function listTickets(user: AuthUser, filters: TicketFilterParams = {}) {
  const conditions: string[] = [];
  const params: unknown[] = [];

  // Role-based isolation (BR-013 & FR-035)
  if (user.role === 'student' || user.role === 'lecturer') {
    params.push(user.id);
    conditions.push(`t.reporter_id = $${params.length}`);
  } else if (user.role === 'maintenance_staff') {
    params.push(user.id);
    conditions.push(`ta.staff_id = $${params.length} AND ta.unassigned_at IS NULL`);
  }

  if (filters.status) {
    params.push(filters.status);
    conditions.push(`t.status = $${params.length}`);
  }
  if (filters.priority) {
    params.push(filters.priority);
    conditions.push(`t.priority = $${params.length}`);
  }
  if (filters.ticket_type) {
    params.push(filters.ticket_type);
    conditions.push(`t.ticket_type = $${params.length}`);
  }
  if (filters.category_id) {
    params.push(filters.category_id);
    conditions.push(`t.category_id = $${params.length}`);
  }
  if (filters.building_id) {
    params.push(filters.building_id);
    conditions.push(`b.id = $${params.length}`);
  }
  if (filters.floor_id) {
    params.push(filters.floor_id);
    conditions.push(`f.id = $${params.length}`);
  }
  if (filters.room_id) {
    params.push(filters.room_id);
    conditions.push(`r.id = $${params.length}`);
  }
  if (filters.unresolved_only === 'true') {
    conditions.push(`t.status NOT IN ('resolved', 'closed', 'rejected')`);
  }
  if (filters.search) {
    params.push(`%${filters.search.trim()}%`);
    conditions.push(
      `(t.ticket_number ILIKE $${params.length} OR t.title ILIKE $${params.length} OR t.description ILIKE $${params.length} OR r.room_number ILIKE $${params.length} OR b.name ILIKE $${params.length})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const res = await query(
    `SELECT
       t.id, t.ticket_number, t.ticket_type, t.title, t.description, t.priority, t.status,
       t.rejection_reason, t.resolution_notes, t.resolved_at, t.closed_at, t.created_at, t.updated_at,
       t.reporter_id, u.full_name AS reporter_name, u.email AS reporter_email, u.role AS reporter_role,
       c.id AS category_id, c.name AS category_name,
       r.id AS room_id, r.room_number, r.room_name,
       f.id AS floor_id, f.name AS floor_name, f.floor_number,
       b.id AS building_id, b.name AS building_name, b.code AS building_code,
       ta.staff_id AS assigned_staff_id, staff.full_name AS assigned_staff_name, ta.assigned_at
     FROM tickets t
     JOIN users u ON u.id = t.reporter_id
     JOIN categories c ON c.id = t.category_id
     JOIN rooms r ON r.id = t.room_id
     JOIN floors f ON f.id = r.floor_id
     JOIN buildings b ON b.id = f.building_id
     LEFT JOIN ticket_assignments ta ON ta.ticket_id = t.id AND ta.unassigned_at IS NULL
     LEFT JOIN users staff ON staff.id = ta.staff_id
     ${whereClause}
     ORDER BY t.created_at DESC`,
    params
  );

  return res.rows;
}

async function assertCanAccessTicket(user: AuthUser, ticketId: string): Promise<TicketRow> {
  const tRes = await query<TicketRow>(`SELECT * FROM tickets WHERE id = $1`, [ticketId]);
  const ticket = tRes.rows[0];
  if (!ticket) {
    throw new NotFoundError('Ticket not found');
  }

  if (user.role === 'admin') return ticket;

  if (user.role === 'student' || user.role === 'lecturer') {
    if (ticket.reporter_id !== user.id) {
      throw new ForbiddenError('You can only access your own tickets');
    }
    return ticket;
  }

  if (user.role === 'maintenance_staff') {
    const assignRes = await query(
      `SELECT id FROM ticket_assignments WHERE ticket_id = $1 AND staff_id = $2`,
      [ticketId, user.id]
    );
    if (assignRes.rows.length === 0) {
      throw new ForbiddenError('You can only access tickets assigned to you');
    }
    return ticket;
  }

  throw new ForbiddenError();
}

export async function getTicketDetail(user: AuthUser, ticketId: string) {
  await assertCanAccessTicket(user, ticketId);

  const ticketRes = await query(
    `SELECT
       t.*,
       u.full_name AS reporter_name, u.email AS reporter_email, u.role AS reporter_role,
       c.name AS category_name, c.applicable_type AS category_type,
       r.room_number, r.room_name,
       f.id AS floor_id, f.name AS floor_name, f.floor_number,
       b.id AS building_id, b.name AS building_name, b.code AS building_code,
       srd.preferred_date, srd.quantity, srd.purpose,
       ta.staff_id AS assigned_staff_id, staff.full_name AS assigned_staff_name,
       staff.email AS assigned_staff_email, ta.assigned_at
     FROM tickets t
     JOIN users u ON u.id = t.reporter_id
     JOIN categories c ON c.id = t.category_id
     JOIN rooms r ON r.id = t.room_id
     JOIN floors f ON f.id = r.floor_id
     JOIN buildings b ON b.id = f.building_id
     LEFT JOIN service_request_details srd ON srd.ticket_id = t.id
     LEFT JOIN ticket_assignments ta ON ta.ticket_id = t.id AND ta.unassigned_at IS NULL
     LEFT JOIN users staff ON staff.id = ta.staff_id
     WHERE t.id = $1`,
    [ticketId]
  );

  const ticket = ticketRes.rows[0];
  if (!ticket) throw new NotFoundError('Ticket not found');

  const attachmentsRes = await query(
    `SELECT a.id, a.ticket_id, a.uploaded_by, a.file_name, a.file_url, a.mime_type,
            a.file_size, a.attachment_kind, a.created_at, u.full_name AS uploaded_by_name
     FROM ticket_attachments a
     JOIN users u ON u.id = a.uploaded_by
     WHERE a.ticket_id = $1
     ORDER BY a.created_at ASC`,
    [ticketId]
  );

  const isReporter = user.role === 'student' || user.role === 'lecturer';
  const commentsRes = await query(
    `SELECT c.*, u.full_name AS author_name, u.role AS author_role
     FROM ticket_comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.ticket_id = $1 ${isReporter ? "AND c.visibility = 'public'" : ''}
     ORDER BY c.created_at ASC`,
    [ticketId]
  );

  const historyRes = await query(
    `SELECT h.*, u.full_name AS changed_by_name, u.role AS changed_by_role
     FROM ticket_status_history h
     JOIN users u ON u.id = h.changed_by
     WHERE h.ticket_id = $1
     ORDER BY h.changed_at ASC`,
    [ticketId]
  );

  const assignmentsRes = await query(
    `SELECT ta.*, staff.full_name AS staff_name, staff.email AS staff_email,
            assigner.full_name AS assigned_by_name
     FROM ticket_assignments ta
     JOIN users staff ON staff.id = ta.staff_id
     JOIN users assigner ON assigner.id = ta.assigned_by
     WHERE ta.ticket_id = $1
     ORDER BY ta.assigned_at DESC`,
    [ticketId]
  );

  return {
    ticket,
    attachments: attachmentsRes.rows,
    comments: commentsRes.rows,
    history: historyRes.rows,
    assignments: assignmentsRes.rows,
  };
}

export async function getTicketHistory(user: AuthUser, ticketId: string) {
  await assertCanAccessTicket(user, ticketId);
  const res = await query(
    `SELECT h.*, u.full_name AS changed_by_name, u.role AS changed_by_role
     FROM ticket_status_history h
     JOIN users u ON u.id = h.changed_by
     WHERE h.ticket_id = $1
     ORDER BY h.changed_at ASC`,
    [ticketId]
  );
  return res.rows;
}

export async function updateTicketPriority(admin: AuthUser, ticketId: string, priority: TicketPriority) {
  if (admin.role !== 'admin') {
    throw new ForbiddenError('Only administrators can change ticket priority');
  }

  const tRes = await query<TicketRow>(`SELECT * FROM tickets WHERE id = $1`, [ticketId]);
  const ticket = tRes.rows[0];
  if (!ticket) throw new NotFoundError('Ticket not found');
  if (ticket.status === 'closed') {
    throw new ValidationError('Closed tickets cannot be modified');
  }

  return withTransaction(async (tx) => {
    const updated = await tx.query<TicketRow>(
      `UPDATE tickets SET priority = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [priority, ticketId]
    );
    await recordAuditLog(
      {
        userId: admin.id,
        action: 'PRIORITY_UPDATED',
        entityType: 'ticket',
        entityId: ticketId,
        details: {
          ticket_number: ticket.ticket_number,
          old_priority: ticket.priority,
          new_priority: priority,
        },
      },
      tx
    );
    return updated.rows[0];
  });
}

export async function assignTicketStaff(
  admin: AuthUser,
  ticketId: string,
  staffId: string,
  notes?: string
) {
  if (admin.role !== 'admin') {
    throw new ForbiddenError('Only administrators can assign maintenance staff');
  }

  const tRes = await query<TicketRow>(`SELECT * FROM tickets WHERE id = $1`, [ticketId]);
  const ticket = tRes.rows[0];
  if (!ticket) throw new NotFoundError('Ticket not found');

  if (ticket.status === 'closed' || ticket.status === 'rejected') {
    throw new ValidationError(`Cannot assign staff to a ${ticket.status} ticket`);
  }
  if (ticket.status === 'submitted') {
    throw new ValidationError('Ticket must be moved to Under Review before assigning maintenance staff');
  }

  const staffRes = await query<{ id: string; full_name: string; role: string; account_status: string }>(
    `SELECT id, full_name, role, account_status FROM users WHERE id = $1`,
    [staffId]
  );
  const staff = staffRes.rows[0];
  if (!staff || staff.role !== 'maintenance_staff') {
    throw new ValidationError('Selected user is not a maintenance staff member');
  }
  if (staff.account_status !== 'active') {
    throw new ValidationError('Cannot assign ticket to an inactive or suspended staff member');
  }

  return withTransaction(async (tx) => {
    const currentAssign = await tx.query<{ id: string; staff_id: string }>(
      `SELECT id, staff_id FROM ticket_assignments WHERE ticket_id = $1 AND unassigned_at IS NULL`,
      [ticketId]
    );

    if (currentAssign.rows[0]?.staff_id === staffId) {
      throw new ValidationError('This ticket is already assigned to the selected staff member');
    }

    const isReassignment = currentAssign.rows.length > 0;
    if (isReassignment) {
      await tx.query(
        `UPDATE ticket_assignments SET unassigned_at = NOW() WHERE ticket_id = $1 AND unassigned_at IS NULL`,
        [ticketId]
      );
    }

    await tx.query(
      `INSERT INTO ticket_assignments (ticket_id, staff_id, assigned_by) VALUES ($1, $2, $3)`,
      [ticketId, staffId, admin.id]
    );

    const oldStatus = ticket.status;
    const newStatus: TicketStatus = 'assigned';
    await tx.query(`UPDATE tickets SET status = $1, updated_at = NOW() WHERE id = $2`, [newStatus, ticketId]);

    await tx.query(
      `INSERT INTO ticket_status_history (ticket_id, changed_by, old_status, new_status, notes)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        ticketId,
        admin.id,
        oldStatus,
        newStatus,
        notes || `${isReassignment ? 'Reassigned' : 'Assigned'} to ${staff.full_name}`,
      ]
    );

    await createNotification(
      staff.id,
      `You have been ${isReassignment ? 'reassigned' : 'assigned'} ticket ${ticket.ticket_number}: "${ticket.title}".`,
      ticket.id,
      tx
    );

    await createNotification(
      ticket.reporter_id,
      `Ticket ${ticket.ticket_number} has been assigned to maintenance technician ${staff.full_name}.`,
      ticket.id,
      tx
    );

    await recordAuditLog(
      {
        userId: admin.id,
        action: isReassignment ? 'TICKET_REASSIGNED' : 'TICKET_ASSIGNED',
        entityType: 'ticket',
        entityId: ticketId,
        details: {
          ticket_number: ticket.ticket_number,
          staff_id: staff.id,
          staff_name: staff.full_name,
        },
      },
      tx
    );

    return { ticket_id: ticketId, status: newStatus, assigned_staff_id: staff.id, assigned_staff_name: staff.full_name };
  });
}

export async function updateTicketStatus(
  user: AuthUser,
  ticketId: string,
  input: {
    status: TicketStatus;
    notes?: string;
    rejection_reason?: string;
    resolution_notes?: string;
  },
  files: Express.Multer.File[] = []
) {
  const ticket = await assertCanAccessTicket(user, ticketId);

  // BR-012: Closed tickets cannot be modified through ordinary ticket operations
  if (ticket.status === 'closed') {
    throw new ValidationError('Closed tickets cannot be modified');
  }

  const allowedNext = VALID_TRANSITIONS[ticket.status] || [];
  if (!allowedNext.includes(input.status)) {
    throw new ValidationError(
      `Invalid status transition from "${ticket.status}" to "${input.status}"`
    );
  }

  // Role-based transition enforcement
  if (input.status === 'under_review' || input.status === 'rejected') {
    if (user.role !== 'admin') {
      throw new ForbiddenError('Only administrators can review or reject tickets');
    }
  } else if (input.status === 'assigned') {
    throw new ValidationError('Use the staff assignment endpoint to assign maintenance staff');
  } else if (input.status === 'in_progress' || input.status === 'resolved') {
    if (user.role === 'maintenance_staff') {
      const activeAssign = await query(
        `SELECT id FROM ticket_assignments WHERE ticket_id = $1 AND staff_id = $2 AND unassigned_at IS NULL`,
        [ticketId, user.id]
      );
      if (activeAssign.rows.length === 0) {
        throw new ForbiddenError('Only the currently assigned technician can update work progress');
      }
    } else if (user.role !== 'admin') {
      throw new ForbiddenError('Only assigned maintenance staff or administrators can update work progress');
    }
  } else if (input.status === 'closed' || input.status === 'reopened') {
    if (user.role !== 'admin' && ticket.reporter_id !== user.id) {
      throw new ForbiddenError('Only administrators or the ticket reporter can close or reopen resolved tickets');
    }
  }

  // BR-009 & BR-010 mandatory fields
  const rejectionReason = input.rejection_reason?.trim() || input.notes?.trim() || '';
  if (input.status === 'rejected' && !rejectionReason) {
    throw new ValidationError('A rejection reason is required when rejecting a ticket');
  }

  const resolutionNotes = input.resolution_notes?.trim() || input.notes?.trim() || '';
  if (input.status === 'resolved' && !resolutionNotes) {
    throw new ValidationError('Resolution notes are required when marking a ticket as resolved');
  }
  if (files.length > 0 && input.status !== 'resolved') {
    throw new ValidationError('Proof files can only be uploaded when resolving a ticket');
  }

  return withTransaction(async (tx) => {
    const updatedRes = await tx.query<TicketRow>(
      `UPDATE tickets
       SET status = $1::varchar,
           rejection_reason = CASE WHEN $1::text = 'rejected' THEN $2 ELSE rejection_reason END,
           resolution_notes = CASE WHEN $1::text = 'resolved' THEN $3 ELSE resolution_notes END,
           resolved_at = CASE WHEN $1::text = 'resolved' THEN NOW() ELSE resolved_at END,
           closed_at = CASE WHEN $1::text = 'closed' THEN NOW() ELSE closed_at END,
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [input.status, rejectionReason || null, resolutionNotes || null, ticketId]
    );

    const historyNote =
      input.status === 'rejected'
        ? rejectionReason
        : input.status === 'resolved'
          ? resolutionNotes
          : input.notes?.trim() || `Status updated to ${input.status.replace('_', ' ')}`;

    if (input.status === 'resolved' && files.length > 0) {
      await saveTicketAttachments(tx, ticketId, user.id, files, 'resolution_proof');
    }

    await tx.query(
      `INSERT INTO ticket_status_history (ticket_id, changed_by, old_status, new_status, notes)
       VALUES ($1, $2, $3, $4, $5)`,
      [ticketId, user.id, ticket.status, input.status, historyNote]
    );

    if (ticket.reporter_id !== user.id) {
      await createNotification(
        ticket.reporter_id,
        `Ticket ${ticket.ticket_number} status changed to ${input.status.replace('_', ' ')}.`,
        ticket.id,
        tx
      );
    }

    if (input.status === 'reopened') {
      await notifyAdmins(
        `Ticket ${ticket.ticket_number} was reopened by ${user.full_name}.`,
        ticket.id,
        tx
      );
    }

    await recordAuditLog(
      {
        userId: user.id,
        action: 'TICKET_STATUS_UPDATED',
        entityType: 'ticket',
        entityId: ticketId,
        details: {
          ticket_number: ticket.ticket_number,
          old_status: ticket.status,
          new_status: input.status,
          ...(input.status === 'resolved' ? { proof_count: files.length } : {}),
        },
      },
      tx
    );

    return updatedRes.rows[0];
  });
}

export async function addTicketComment(
  user: AuthUser,
  ticketId: string,
  input: { comment: string; visibility: 'public' | 'internal' }
) {
  const ticket = await assertCanAccessTicket(user, ticketId);

  if (ticket.status === 'closed') {
    throw new ValidationError('Comments cannot be added to closed tickets');
  }

  const isReporter = user.role === 'student' || user.role === 'lecturer';
  const visibility = isReporter ? 'public' : input.visibility;

  return withTransaction(async (tx) => {
    const res = await tx.query(
      `INSERT INTO ticket_comments (ticket_id, user_id, comment, visibility)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [ticketId, user.id, input.comment, visibility]
    );

    if (visibility === 'public' && ticket.reporter_id !== user.id) {
      await createNotification(
        ticket.reporter_id,
        `New comment on ticket ${ticket.ticket_number} from ${user.full_name}.`,
        ticket.id,
        tx
      );
    }

    return res.rows[0];
  });
}
