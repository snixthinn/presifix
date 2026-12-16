import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FolderCheck,
  Plus,
  Search,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import type { TicketListItem, TicketStatus, TicketType } from '../types';
import { Button } from '../components/ui/Button';
import { PriorityBadge, StatusBadge, TypeBadge } from '../components/ui/Badge';
import { EmptyState, LoadingState } from '../components/ui/States';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';
import {
  FF_EASE,
  MiniRingGauge,
  PageHeader,
  SpotlightCard,
  StaggerContainer,
  StaggerItem,
} from '../components/ui/MotionPrimitives';

const STEP_INDEX: Record<TicketStatus, number> = {
  submitted: 1,
  under_review: 2,
  reopened: 2,
  assigned: 3,
  in_progress: 4,
  resolved: 5,
  closed: 5,
  rejected: 0,
};

export function ReporterDashboard() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<TicketListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (typeFilter) params.set('ticket_type', typeFilter);
      if (search.trim()) params.set('search', search.trim());
      const qs = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest<TicketListItem[]>(`/api/tickets${qs}`);
      setTickets(data);
    } catch {
      setError('Unable to load your tickets.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, search]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const totalCount = tickets.length;
  const activeCount = tickets.filter((t) => !['resolved', 'closed', 'rejected'].includes(t.status)).length;
  const awaitingConfirmCount = tickets.filter((t) => t.status === 'resolved').length;
  const closedCount = tickets.filter((t) => t.status === 'closed').length;
  const resolutionPct = totalCount > 0 ? Math.round(((awaitingConfirmCount + closedCount) / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="President University · Reporter Portal"
        title="My facility tickets"
        description={`Signed in as ${user?.full_name} · Track your campus facility reports and room setup requests across Jababeka Campus.`}
        actions={
          <>
            <Link to="/submit?type=complaint">
              <Button variant="primary" size="md">
                <Plus className="w-4 h-4" />
                Report complaint
              </Button>
            </Link>
            <Link to="/submit?type=service_request">
              <Button variant="outline" size="md">
                <Wrench className="w-4 h-4" />
                Request service
              </Button>
            </Link>
          </>
        }
      />

      {/* Choreographed Bento KPI Cards */}
      <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StaggerItem>
          <SpotlightCard
            asButton
            onClick={() => setStatusFilter('')}
            className={`w-full p-4 sm:p-5 ${
              statusFilter === '' ? 'ring-2 ring-[var(--ff-accent)]/25 border-[var(--ff-accent)]/50' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                All shown
              </span>
              <span className="w-7 h-7 rounded-lg bg-[var(--ff-accent-soft)] text-[var(--ff-accent)] flex items-center justify-center">
                <ClipboardList className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--ff-ink)]">
                <AnimatedNumber value={totalCount} />
              </span>
              <span className="text-[11px] text-[var(--ff-muted)]">View all</span>
            </div>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard hoverLift={false} className="w-full p-4 sm:p-5" spotlightColor="rgba(217, 119, 6, 0.08)">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                Open / active
              </span>
              <span className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200/70 text-amber-700 flex items-center justify-center">
                <Activity className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="font-display text-2xl sm:text-[28px] font-semibold text-amber-800">
                <AnimatedNumber value={activeCount} />
              </span>
              <span className="text-[11px] text-amber-700/85 font-medium">In pipeline</span>
            </div>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard
            asButton
            onClick={() => setStatusFilter(statusFilter === 'resolved' ? '' : 'resolved')}
            spotlightColor="rgba(5, 150, 105, 0.09)"
            className={`w-full p-4 sm:p-5 ${
              statusFilter === 'resolved' ? 'ring-2 ring-emerald-500/30 border-emerald-500/50' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                Awaiting confirm
              </span>
              <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between">
              <span className="font-display text-2xl sm:text-[28px] font-semibold text-emerald-800">
                <AnimatedNumber value={awaitingConfirmCount} />
              </span>
              <span className="text-[11px] text-emerald-700 font-semibold">
                {awaitingConfirmCount > 0 ? 'Action needed' : 'Filter'}
              </span>
            </div>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard
            asButton
            onClick={() => setStatusFilter(statusFilter === 'closed' ? '' : 'closed')}
            className={`w-full p-4 sm:p-5 ${
              statusFilter === 'closed' ? 'ring-2 ring-slate-500/25 border-slate-400' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)] block">
                  Closed / Rate
                </span>
                <span className="mt-2 font-display text-2xl sm:text-[28px] font-semibold text-[var(--ff-ink)] block">
                  <AnimatedNumber value={closedCount} />
                </span>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <MiniRingGauge percent={resolutionPct} color="#059669" size={40} />
                <span className="text-[10px] font-mono-code text-[var(--ff-muted)]">{resolutionPct}%</span>
              </div>
            </div>
          </SpotlightCard>
        </StaggerItem>
      </StaggerContainer>

      {/* Unified Elevated Ticket Sheet */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.14, ease: FF_EASE }}
        className="rounded-xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] overflow-hidden"
      >
        <div className="p-3.5 sm:p-4 border-b border-[var(--ff-border)] bg-[var(--ff-surface)] flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[var(--ff-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search my tickets"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticket ID, title, building, or room..."
              className="ff-input h-9.5 pl-9 pr-3.5 text-xs"
            />
          </div>
          <select
            aria-label="Filter by type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as TicketType | '')}
            className="ff-input sm:w-44 h-9.5 px-3 text-xs"
          >
            <option value="">All types</option>
            <option value="complaint">Complaint</option>
            <option value="service_request">Service Request</option>
          </select>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TicketStatus | '')}
            className="ff-input sm:w-44 h-9.5 px-3 text-xs"
          >
            <option value="">All statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
            <option value="rejected">Rejected</option>
            <option value="reopened">Reopened</option>
          </select>
        </div>

        {loading ? (
          <LoadingState label="Loading your tickets..." />
        ) : error ? (
          <div className="p-4 text-xs text-red-800 bg-red-50">{error}</div>
        ) : tickets.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No matching tickets"
              description="Submit a facility complaint or room service request to start tracking it here."
              action={
                <Link to="/submit">
                  <Button variant="primary" size="sm">
                    <FolderCheck className="w-3.5 h-3.5" />
                    Submit a ticket
                  </Button>
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--ff-border)] bg-[var(--ff-surface)]/80 text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Subject &amp; Category</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Lifecycle Progress</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ff-border)] text-[13px]">
                {tickets.map((t, idx) => {
                  const step = STEP_INDEX[t.status] ?? 1;
                  const isWorking = t.status === 'in_progress' || t.status === 'reopened';
                  return (
                    <tr
                      key={t.id}
                      style={{ '--stagger-i': idx } as React.CSSProperties}
                      className="ff-stagger-item ff-interactive-row group hover:bg-[var(--ff-surface)]"
                    >
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <Link
                          to={`/tickets/${t.id}`}
                          className="font-mono-code text-xs font-semibold text-[var(--ff-accent)] hover:underline block"
                        >
                          {t.ticket_number}
                        </Link>
                        <div className="mt-1">
                          <TypeBadge type={t.ticket_type} />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 align-top max-w-md">
                        <Link
                          to={`/tickets/${t.id}`}
                          className="font-semibold text-[var(--ff-ink)] group-hover:text-[var(--ff-accent)] transition-colors block leading-snug"
                        >
                          {t.title}
                        </Link>
                        <span className="text-xs text-[var(--ff-muted)] mt-0.5 block">
                          {t.category_name} · {new Date(t.created_at).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <span className="font-semibold block text-xs text-[var(--ff-ink)]">{t.building_name}</span>
                        <span className="text-xs text-[var(--ff-muted)] font-mono-code">
                          {t.floor_name} · {t.room_number}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <div className="space-y-1.5">
                          <StatusBadge status={t.status} />
                          {t.status !== 'rejected' && (
                            <div className="flex items-center gap-1" aria-hidden="true">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <span
                                  key={s}
                                  className={`h-1.5 w-4 rounded-full transition-all duration-300 ${
                                    s <= step
                                      ? isWorking && s === step
                                        ? 'bg-amber-500 ff-shimmer-track'
                                        : 'bg-[var(--ff-accent)]'
                                      : 'bg-slate-200'
                                  }`}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                        {t.status === 'resolved' ? (
                          <Link to={`/tickets/${t.id}`}>
                            <Button size="sm" variant="primary">
                              Confirm work
                              <ArrowRight className="w-3.5 h-3.5 ff-btn-arrow" />
                            </Button>
                          </Link>
                        ) : (
                          <Link
                            to={`/tickets/${t.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--ff-accent)] hover:bg-[var(--ff-accent-soft)] transition-colors"
                          >
                            View
                            <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  );
}
