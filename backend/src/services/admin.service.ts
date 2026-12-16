import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../db/index.js';
import type { AccountStatus } from '../types/domain.js';
import { ConflictError, NotFoundError, ValidationError } from '../utils/errors.js';
import { recordAuditLog } from './audit.service.js';

export async function getAdminDashboardMetrics(dateFrom?: string, dateTo?: string) {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (dateFrom) {
    params.push(dateFrom);
    conditions.push(`t.created_at >= $${params.length}::date`);
  }
  if (dateTo) {
    params.push(dateTo);
    conditions.push(`t.created_at < ($${params.length}::date + INTERVAL '1 day')`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const summaryRes = await query<{
    total_tickets: string;
    unresolved_tickets: string;
    resolved_or_closed: string;
    assigned_tickets: string;
    avg_resolution_hours: string | null;
  }>(
    `SELECT
       COUNT(*)::text AS total_tickets,
       COUNT(*) FILTER (WHERE t.status NOT IN ('resolved', 'closed', 'rejected'))::text AS unresolved_tickets,
       COUNT(*) FILTER (WHERE t.status IN ('resolved', 'closed'))::text AS resolved_or_closed,
       COUNT(*) FILTER (WHERE EXISTS (
         SELECT 1 FROM ticket_assignments ta WHERE ta.ticket_id = t.id
       ))::text AS assigned_tickets,
       ROUND(AVG(EXTRACT(EPOCH FROM (t.resolved_at - t.created_at)) / 3600.0)::numeric, 1)::text AS avg_resolution_hours
     FROM tickets t
     ${where}`,
    params
  );

  const byStatusRes = await query<{ status: string; count: string }>(
    `SELECT t.status, COUNT(*)::text AS count
     FROM tickets t
     ${where}
     GROUP BY t.status`,
    params
  );

  const byPriorityRes = await query<{ priority: string; count: string }>(
    `SELECT t.priority, COUNT(*)::text AS count
     FROM tickets t
     ${where}
     GROUP BY t.priority`,
    params
  );

  const byTypeRes = await query<{ ticket_type: string; count: string }>(
    `SELECT t.ticket_type, COUNT(*)::text AS count
     FROM tickets t
     ${where}
     GROUP BY t.ticket_type`,
    params
  );

  const staffWorkloadRes = await query<{
    staff_id: string;
    full_name: string;
    email: string;
    active_count: string;
    resolved_count: string;
  }>(
    `SELECT
       u.id AS staff_id,
       u.full_name,
       u.email,
       COUNT(ta.id) FILTER (
         WHERE ta.unassigned_at IS NULL AND t.status IN ('assigned', 'in_progress')
       )::text AS active_count,
       COUNT(ta.id) FILTER (
         WHERE t.status IN ('resolved', 'closed')
       )::text AS resolved_count
     FROM users u
     LEFT JOIN ticket_assignments ta ON ta.staff_id = u.id
     LEFT JOIN tickets t ON t.id = ta.ticket_id ${conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : ''}
     WHERE u.role = 'maintenance_staff' AND u.account_status = 'active'
     GROUP BY u.id, u.full_name, u.email
     ORDER BY active_count DESC, u.full_name ASC`,
    params
  );

  const summary = summaryRes.rows[0];
  const total = Number(summary?.total_tickets || 0);
  const resolved = Number(summary?.resolved_or_closed || 0);
  const assigned = Number(summary?.assigned_tickets || 0);

  return {
    summary: {
      total_tickets: total,
      unresolved_tickets: Number(summary?.unresolved_tickets || 0),
      resolved_or_closed: resolved,
      assignment_rate_percent: total > 0 ? Number(((assigned / total) * 100).toFixed(1)) : 0,
      completion_rate_percent: total > 0 ? Number(((resolved / total) * 100).toFixed(1)) : 0,
      avg_resolution_hours: summary?.avg_resolution_hours ? Number(summary.avg_resolution_hours) : null,
    },
    by_status: byStatusRes.rows.map((r) => ({ status: r.status, count: Number(r.count) })),
    by_priority: byPriorityRes.rows.map((r) => ({ priority: r.priority, count: Number(r.count) })),
    by_type: byTypeRes.rows.map((r) => ({ ticket_type: r.ticket_type, count: Number(r.count) })),
    staff_workload: staffWorkloadRes.rows.map((r) => ({
      staff_id: r.staff_id,
      full_name: r.full_name,
      email: r.email,
      active_count: Number(r.active_count),
      resolved_count: Number(r.resolved_count),
    })),
  };
}

export async function listUsers(roleFilter?: string) {
  const params: unknown[] = [];
  let where = '';
  if (roleFilter) {
    params.push(roleFilter);
    where = 'WHERE role = $1';
  }
  const res = await query(
    `SELECT id, full_name, email, role, account_status, email_verified_at, created_at, updated_at
     FROM users
     ${where}
     ORDER BY created_at DESC`,
    params
  );
  return res.rows;
}

export async function createMaintenanceStaff(
  adminId: string,
  input: { full_name: string; email: string; password: string }
) {
  const email = input.email.trim().toLowerCase();
  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  return withTransaction(async (tx) => {
    const res = await tx.query<{ id: string }>(
      `INSERT INTO users (full_name, email, password_hash, role, account_status, email_verified_at)
       VALUES ($1, $2, $3, 'maintenance_staff', 'active', NOW())
       RETURNING id, full_name, email, role, account_status, email_verified_at, created_at`,
      [input.full_name.trim(), email, passwordHash]
    );

    await recordAuditLog(
      {
        userId: adminId,
        action: 'MAINTENANCE_STAFF_CREATED',
        entityType: 'user',
        entityId: res.rows[0].id,
        details: { email, full_name: input.full_name.trim() },
      },
      tx
    );

    return res.rows[0];
  });
}

export async function updateUserAccountStatus(
  adminId: string,
  targetUserId: string,
  accountStatus: AccountStatus
) {
  if (adminId === targetUserId && accountStatus !== 'active') {
    throw new ValidationError('Administrators cannot suspend or deactivate their own active account');
  }

  const existing = await query<{ id: string; email: string; account_status: string }>(
    `SELECT id, email, account_status FROM users WHERE id = $1`,
    [targetUserId]
  );
  if (existing.rows.length === 0) {
    throw new NotFoundError('User account not found');
  }

  return withTransaction(async (tx) => {
    const updated = await tx.query(
      `UPDATE users SET account_status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, full_name, email, role, account_status, email_verified_at, created_at`,
      [accountStatus, targetUserId]
    );

    await recordAuditLog(
      {
        userId: adminId,
        action: 'USER_STATUS_UPDATED',
        entityType: 'user',
        entityId: targetUserId,
        details: {
          email: existing.rows[0].email,
          old_status: existing.rows[0].account_status,
          new_status: accountStatus,
        },
      },
      tx
    );

    return updated.rows[0];
  });
}

export async function listCategories(includeInactive = false, ticketType?: string) {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!includeInactive) {
    conditions.push('is_active = TRUE');
  }
  if (ticketType === 'complaint' || ticketType === 'service_request') {
    params.push(ticketType);
    conditions.push(`(applicable_type = 'both' OR applicable_type = $${params.length})`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const res = await query(
    `SELECT id, name, applicable_type, description, is_active FROM categories ${where} ORDER BY name ASC`,
    params
  );
  return res.rows;
}

export async function createCategory(
  adminId: string,
  input: { name: string; applicable_type: 'complaint' | 'service_request' | 'both'; description?: string }
) {
  const dup = await query('SELECT id FROM categories WHERE LOWER(name) = LOWER($1)', [input.name]);
  if (dup.rows.length > 0) throw new ConflictError('A category with this name already exists');

  return withTransaction(async (tx) => {
    const res = await tx.query<{ id: string }>(
      `INSERT INTO categories (name, applicable_type, description, is_active)
       VALUES ($1, $2, $3, TRUE)
       RETURNING id, name, applicable_type, description, is_active`,
      [input.name, input.applicable_type, input.description || null]
    );
    await recordAuditLog(
      {
        userId: adminId,
        action: 'CATEGORY_CREATED',
        entityType: 'category',
        entityId: res.rows[0].id,
        details: input,
      },
      tx
    );
    return res.rows[0];
  });
}

export async function updateCategory(
  adminId: string,
  categoryId: string,
  input: { name?: string; applicable_type?: 'complaint' | 'service_request' | 'both'; description?: string; is_active?: boolean }
) {
  const existing = await query('SELECT id FROM categories WHERE id = $1', [categoryId]);
  if (existing.rows.length === 0) throw new NotFoundError('Category not found');

  return withTransaction(async (tx) => {
    const res = await tx.query(
      `UPDATE categories
       SET name = COALESCE($1, name),
           applicable_type = COALESCE($2, applicable_type),
           description = COALESCE($3, description),
           is_active = COALESCE($4, is_active)
       WHERE id = $5
       RETURNING id, name, applicable_type, description, is_active`,
      [input.name ?? null, input.applicable_type ?? null, input.description ?? null, input.is_active ?? null, categoryId]
    );
    await recordAuditLog(
      {
        userId: adminId,
        action: 'CATEGORY_UPDATED',
        entityType: 'category',
        entityId: categoryId,
        details: input,
      },
      tx
    );
    return res.rows[0];
  });
}

export async function listAuditLogs(limit = 100) {
  const res = await query(
    `SELECT al.id, al.user_id, u.full_name AS actor_name, u.email AS actor_email, u.role AS actor_role,
            al.action, al.entity_type, al.entity_id, al.details, al.created_at
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.user_id
     ORDER BY al.created_at DESC
     LIMIT $1`,
    [limit]
  );
  return res.rows;
}
