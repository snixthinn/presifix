export type UserRole = 'student' | 'lecturer' | 'maintenance_staff' | 'admin';
export type AccountStatus = 'pending' | 'active' | 'suspended' | 'deactivated';
export type TicketType = 'complaint' | 'service_request';
export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type TicketStatus =
  | 'submitted'
  | 'under_review'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'closed'
  | 'rejected'
  | 'reopened';

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  account_status: AccountStatus;
  email_verified_at: string | null;
  created_at: string;
}

export interface Building {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Floor {
  id: string;
  building_id: string;
  name: string;
  floor_number: number;
  is_active: boolean;
}

export interface Room {
  id: string;
  floor_id: string;
  room_number: string;
  room_name: string | null;
  is_active: boolean;
}

export interface Category {
  id: string;
  name: string;
  applicable_type: 'complaint' | 'service_request' | 'both';
  description: string | null;
  is_active: boolean;
}

export interface TicketListItem {
  id: string;
  ticket_number: string;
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
  reporter_id: string;
  reporter_name: string;
  reporter_email: string;
  reporter_role: UserRole;
  category_id: string;
  category_name: string;
  room_id: string;
  room_number: string;
  room_name: string | null;
  floor_id: string;
  floor_name: string;
  floor_number: number;
  building_id: string;
  building_name: string;
  building_code: string | null;
  assigned_staff_id: string | null;
  assigned_staff_name: string | null;
  assigned_at: string | null;
}

export interface TicketAttachment {
  id: string;
  ticket_id: string;
  uploaded_by: string;
  uploaded_by_name: string;
  file_name: string;
  file_url: string;
  mime_type: string;
  file_size: number;
  attachment_kind?: 'report' | 'resolution_proof';
  created_at: string;
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  user_id: string;
  author_name: string;
  author_role: UserRole;
  comment: string;
  visibility: 'public' | 'internal';
  created_at: string;
}

export interface TicketHistoryEntry {
  id: string;
  ticket_id: string;
  changed_by: string;
  changed_by_name: string;
  changed_by_role: UserRole;
  old_status: TicketStatus | null;
  new_status: TicketStatus;
  notes: string | null;
  changed_at: string;
}

export interface TicketAssignmentEntry {
  id: string;
  ticket_id: string;
  staff_id: string;
  staff_name: string;
  staff_email: string;
  assigned_by: string;
  assigned_by_name: string;
  assigned_at: string;
  unassigned_at: string | null;
}

export interface TicketDetailResponse {
  ticket: TicketListItem & {
    preferred_date: string | null;
    quantity: number | null;
    purpose: string | null;
    assigned_staff_email: string | null;
  };
  attachments: TicketAttachment[];
  comments: TicketComment[];
  history: TicketHistoryEntry[];
  assignments: TicketAssignmentEntry[];
}

export interface NotificationItem {
  id: string;
  user_id: string;
  ticket_id: string | null;
  ticket_number: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface AdminDashboardMetrics {
  summary: {
    total_tickets: number;
    unresolved_tickets: number;
    resolved_or_closed: number;
    assignment_rate_percent: number;
    completion_rate_percent: number;
    avg_resolution_hours: number | null;
  };
  by_status: Array<{ status: TicketStatus; count: number }>;
  by_priority: Array<{ priority: TicketPriority; count: number }>;
  by_type: Array<{ ticket_type: TicketType; count: number }>;
  staff_workload: Array<{
    staff_id: string;
    full_name: string;
    email: string;
    active_count: number;
    resolved_count: number;
  }>;
}

export interface AuditLogEntry {
  id: string;
  user_id: string | null;
  actor_name: string | null;
  actor_email: string | null;
  actor_role: UserRole | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}
