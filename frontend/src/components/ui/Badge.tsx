import type { AccountStatus, TicketPriority, TicketStatus, TicketType, UserRole } from '../../types';

const STATUS_CFG: Record<TicketStatus, { label: string; dot: string; text: string; pulse?: boolean }> = {
  submitted: {
    label: 'Submitted',
    dot: 'bg-slate-400',
    text: 'text-slate-700 bg-slate-100/90 border-slate-200/90',
  },
  under_review: {
    label: 'Under Review',
    dot: 'bg-[var(--ff-accent)]',
    text: 'text-blue-900 bg-blue-50/90 border-blue-200/90',
  },
  assigned: {
    label: 'Assigned',
    dot: 'bg-sky-600',
    text: 'text-sky-900 bg-sky-50/90 border-sky-200/90',
  },
  in_progress: {
    label: 'In Progress',
    dot: 'bg-amber-500 text-amber-500',
    text: 'text-amber-950 bg-amber-50 border-amber-200/90',
    pulse: true,
  },
  resolved: {
    label: 'Resolved',
    dot: 'bg-emerald-600',
    text: 'text-emerald-950 bg-emerald-50 border-emerald-200/90',
  },
  closed: {
    label: 'Closed',
    dot: 'bg-slate-800',
    text: 'text-slate-900 bg-slate-200/75 border-slate-300/90',
  },
  rejected: {
    label: 'Rejected',
    dot: 'bg-red-600',
    text: 'text-red-900 bg-red-50 border-red-200/90',
  },
  reopened: {
    label: 'Reopened',
    dot: 'bg-orange-600 text-orange-600',
    text: 'text-orange-950 bg-orange-50 border-orange-200/90',
    pulse: true,
  },
};

const PRIORITY_CFG: Record<TicketPriority, { label: string; bar: string; text: string; pill: string }> = {
  low: {
    label: 'Low',
    bar: 'bg-slate-300',
    text: 'text-[var(--ff-muted)]',
    pill: 'bg-slate-50 border-slate-200/80',
  },
  medium: {
    label: 'Medium',
    bar: 'bg-[var(--ff-accent)]',
    text: 'text-[var(--ff-ink)] font-medium',
    pill: 'bg-blue-50/50 border-blue-200/60',
  },
  high: {
    label: 'High',
    bar: 'bg-amber-500',
    text: 'text-amber-900 font-semibold',
    pill: 'bg-amber-50/70 border-amber-200/80',
  },
  critical: {
    label: 'Critical',
    bar: 'bg-red-600',
    text: 'text-red-700 font-semibold',
    pill: 'bg-red-50/80 border-red-200/80',
  },
};

const ACCOUNT_CFG: Record<AccountStatus, { label: string; dot: string; text: string; bg: string }> = {
  active: {
    label: 'Active',
    dot: 'bg-emerald-600',
    text: 'text-emerald-900',
    bg: 'bg-emerald-50 border-emerald-200/80',
  },
  pending: {
    label: 'Pending',
    dot: 'bg-amber-500',
    text: 'text-amber-900',
    bg: 'bg-amber-50 border-amber-200/80',
  },
  suspended: {
    label: 'Suspended',
    dot: 'bg-red-600',
    text: 'text-red-800',
    bg: 'bg-red-50 border-red-200/80',
  },
  deactivated: {
    label: 'Deactivated',
    dot: 'bg-slate-400',
    text: 'text-slate-600',
    bg: 'bg-slate-100 border-slate-200',
  },
};

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  lecturer: 'Lecturer',
  maintenance_staff: 'Maintenance Staff',
  admin: 'Administrator',
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  const cfg = STATUS_CFG[status] || STATUS_CFG.submitted;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${cfg.text}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot} ${cfg.pulse ? 'ff-pulse-dot' : ''}`}
        aria-hidden="true"
      />
      {cfg.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const cfg = PRIORITY_CFG[priority] || PRIORITY_CFG.medium;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs whitespace-nowrap ${cfg.pill} ${cfg.text}`}
    >
      <span className={`w-1 h-3 rounded-full shrink-0 ${cfg.bar}`} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

export function TypeBadge({ type }: { type: TicketType }) {
  const isComplaint = type === 'complaint';
  return (
    <span className="inline-flex items-center text-[10.5px] font-mono-code font-semibold text-[var(--ff-muted)] uppercase tracking-wider">
      {isComplaint ? 'Complaint' : 'Service Req'}
    </span>
  );
}

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  const cfg = ACCOUNT_CFG[status] || ACCOUNT_CFG.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs font-medium ${cfg.bg} ${cfg.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

export function formatRoleLabel(role: UserRole): string {
  return ROLE_LABELS[role] || role;
}
