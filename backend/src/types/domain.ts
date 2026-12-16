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

export interface AuthUser {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  account_status: AccountStatus;
}
