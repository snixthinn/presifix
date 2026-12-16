import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CheckCircle2, ClipboardCheck, Flame, MapPin, Search, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest, ApiError } from '../services/api';
import type { TicketListItem, TicketPriority } from '../types';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { PriorityBadge, StatusBadge, TypeBadge } from '../components/ui/Badge';
import { EmptyState, LoadingState } from '../components/ui/States';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';
import {
  FF_EASE,
  FF_SPRING,
  MiniRingGauge,
  PageHeader,
  SpotlightCard,
  StaggerContainer,
  StaggerItem,
} from '../components/ui/MotionPrimitives';

const PRIORITY_RANK: Record<TicketPriority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const PRIORITY_LEFT_BORDER: Record<TicketPriority, string> = {
  critical: 'border-l-red-600',
  high: 'border-l-amber-500',
  medium: 'border-l-[var(--ff-accent)]',
  low: 'border-l-slate-300',
};

export function MaintenanceDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [tickets, setTickets] = useState<TicketListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const [resolvingTicket, setResolvingTicket] = useState<TicketListItem | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAssigned = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<TicketListItem[]>('/api/tickets');
      setTickets(data);
    } catch {
      addToast('Failed to load assigned tasks', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAssigned();
  }, [loadAssigned]);

  const handleStartWork = async (ticket: TicketListItem) => {
    setBusyId(ticket.id);
    try {
      await apiRequest(`/api/tickets/${ticket.id}/status`, {
        method: 'PATCH',
        body: { status: 'in_progress', notes: 'Technician started on-site work' },
      });
      addToast(`${ticket.ticket_number} moved to In Progress`, 'success');
      await loadAssigned();
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Unable to start work', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingTicket) return;
    setBusyId(resolvingTicket.id);
    try {
      await apiRequest(`/api/tickets/${resolvingTicket.id}/status`, {
        method: 'PATCH',
        body: { status: 'resolved', resolution_notes: resolutionNotes.trim() },
      });
      addToast(`${resolvingTicket.ticket_number} marked as Resolved`, 'success');
      setResolvingTicket(null);
      setResolutionNotes('');
      await loadAssigned();
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Could not resolve ticket', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const counts = useMemo(
    () => ({
      all: tickets.length,
      assigned: tickets.filter((t) => t.status === 'assigned').length,
      in_progress: tickets.filter((t) => t.status === 'in_progress').length,
      completed: tickets.filter((t) => t.status === 'resolved' || t.status === 'closed').length,
      critical: tickets.filter((t) => t.priority === 'critical' && !['resolved', 'closed'].includes(t.status)).length,
    }),
    [tickets]
  );

  const completionPct = counts.all > 0 ? Math.round((counts.completed / counts.all) * 100) : 0;

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets
      .filter((t) => {
        if (statusFilter === 'completed') {
          if (t.status !== 'resolved' && t.status !== 'closed') return false;
        } else if (statusFilter && t.status !== statusFilter) {
          return false;
        }
        if (q) {
          const hay = `${t.ticket_number} ${t.title} ${t.building_name} ${t.room_number}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  }, [tickets, statusFilter, search]);

  const tabs = [
    { id: '', label: 'All work orders', count: counts.all },
    { id: 'assigned', label: 'Ready to start', count: counts.assigned },
    { id: 'in_progress', label: 'In progress', count: counts.in_progress },
    { id: 'completed', label: 'Completed', count: counts.completed },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="President University · Field Technician Desk"
        title="Assigned work orders"
        description={`Maintenance queue for ${user?.full_name} · Prioritized automatically with critical campus issues first.`}
      />

      {/* Choreographed Telemetry Cards */}
      <StaggerContainer className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StaggerItem>
          <SpotlightCard asButton onClick={() => setStatusFilter('assigned')} className="w-full p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                Ready to start
              </span>
              <span className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-200/70 text-sky-700 flex items-center justify-center">
                <ClipboardCheck className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="mt-2 font-display text-2xl sm:text-[28px] font-semibold text-[var(--ff-ink)]">
              <AnimatedNumber value={counts.assigned} />
            </p>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard
            asButton
            onClick={() => setStatusFilter('in_progress')}
            spotlightColor="rgba(217, 119, 6, 0.08)"
            className="w-full p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                In progress
              </span>
              <span className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200/70 text-amber-700 flex items-center justify-center">
                <Wrench className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="mt-2 font-display text-2xl sm:text-[28px] font-semibold text-amber-800">
              <AnimatedNumber value={counts.in_progress} />
            </p>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard hoverLift={false} spotlightColor="rgba(220, 38, 38, 0.08)" className="w-full p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                Critical active
              </span>
              <span className="w-7 h-7 rounded-lg bg-red-50 border border-red-200/70 text-red-600 flex items-center justify-center">
                <Flame className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="mt-2 font-display text-2xl sm:text-[28px] font-semibold text-red-700">
              <AnimatedNumber value={counts.critical} />
            </p>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard
            asButton
            onClick={() => setStatusFilter('completed')}
            spotlightColor="rgba(5, 150, 105, 0.09)"
            className="w-full p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)] block">
                  Completed
                </span>
                <p className="mt-2 font-display text-2xl sm:text-[28px] font-semibold text-emerald-800">
                  <AnimatedNumber value={counts.completed} />
                </p>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <MiniRingGauge percent={completionPct} color="#059669" size={40} />
                <span className="text-[10px] font-mono-code text-emerald-700">{completionPct}%</span>
              </div>
            </div>
          </SpotlightCard>
        </StaggerItem>
      </StaggerContainer>

      {/* Unified Workbench Sheet */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.14, ease: FF_EASE }}
        className="rounded-xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] overflow-hidden"
      >
        <div className="border-b border-[var(--ff-border)] bg-[var(--ff-surface)] px-4 py-2.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[var(--ff-surface-muted)] border border-[var(--ff-border)]" role="tablist">
            {tabs.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id || 'all'}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`relative inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${active ? 'text-[var(--ff-ink)]' : 'text-[var(--ff-muted)] hover:text-[var(--ff-ink)]'
                    }`}
                >
                  {active && (
                    <motion.span
                      layoutId="maint-tab-pill"
                      transition={FF_SPRING}
                      className="absolute inset-0 rounded-lg bg-white shadow-xs border border-[var(--ff-border)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                  <span
                    className={`relative z-10 font-mono-code text-[11px] px-1.5 py-0.2 rounded-md ${active
                      ? 'bg-[var(--ff-accent-soft)] text-[var(--ff-accent)] font-semibold'
                      : 'bg-white/70 text-[var(--ff-ink-secondary)]'
                      }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative lg:w-72">
            <Search className="w-3.5 h-3.5 text-[var(--ff-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search assigned tasks"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, room, or title..."
              className="ff-input h-9 pl-8.5 pr-3 text-xs"
            />
          </div>
        </div>

        {loading ? (
          <LoadingState label="Loading work orders..." />
        ) : (
          <AnimatePresence mode="wait">
            {filteredTickets.length === 0 ? (
              <motion.div
                key="maint-empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="p-6"
              >
                <EmptyState
                  title="No matching work orders"
                  description="You have no assigned tasks matching the current filter."
                />
              </motion.div>
            ) : (
              <motion.div
                key={`maint-list-${statusFilter}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="divide-y divide-[var(--ff-border)]"
              >
                {filteredTickets.map((t, idx) => (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: Math.min(idx, 10) * 0.03, ease: FF_EASE }}
                    className={`ff-interactive-row border-l-[3px] ${PRIORITY_LEFT_BORDER[t.priority]} px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[var(--ff-surface)]`}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/tickets/${t.id}`}
                          className="font-mono-code text-xs font-semibold text-[var(--ff-accent)] hover:underline"
                        >
                          {t.ticket_number}
                        </Link>
                        <PriorityBadge priority={t.priority} />
                        <StatusBadge status={t.status} />
                        <TypeBadge type={t.ticket_type} />
                      </div>

                      <Link
                        to={`/tickets/${t.id}`}
                        className="font-display text-[15px] font-semibold text-[var(--ff-ink)] hover:text-[var(--ff-accent)] transition-colors block"
                      >
                        {t.title}
                      </Link>

                      <p className="text-xs text-[var(--ff-ink-secondary)] line-clamp-1">{t.description}</p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ff-muted)] pt-0.5">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ff-ink)]">
                          <MapPin className="w-3.5 h-3.5 text-[var(--ff-accent)]" />
                          {t.building_name} · {t.floor_name} · Room {t.room_number}
                          {t.room_name ? ` (${t.room_name})` : ''}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[var(--ff-surface-muted)] text-[11px] font-medium">
                          {t.category_name}
                        </span>
                        <span>Reporter: {t.reporter_name}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {t.status === 'assigned' && (
                        <Button
                          size="sm"
                          variant="primary"
                          loading={busyId === t.id}
                          onClick={() => handleStartWork(t)}
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          Start work
                        </Button>
                      )}
                      {t.status === 'in_progress' && (
                        <Button
                          size="sm"
                          variant="primary"
                          loading={busyId === t.id}
                          onClick={() => {
                            setResolvingTicket(t);
                            setResolutionNotes('');
                          }}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark resolved
                        </Button>
                      )}
                      <Link to={`/tickets/${t.id}`}>
                        <Button size="sm" variant="outline">
                          Inspect
                          <ArrowRight className="w-3.5 h-3.5 ff-btn-arrow" />
                        </Button>
                      </Link>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </motion.div>

      <Modal
        open={Boolean(resolvingTicket)}
        onClose={() => setResolvingTicket(null)}
        title="Resolve assigned ticket"
        subtitle={resolvingTicket ? `${resolvingTicket.ticket_number} — ${resolvingTicket.title}` : ''}
      >
        <form onSubmit={handleResolveSubmit} className="space-y-4">
          <div>
            <label htmlFor="maint-resolution" className="block text-xs font-semibold mb-1.5">
              Resolution notes *
            </label>
            <textarea
              id="maint-resolution"
              required
              minLength={5}
              rows={4}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Document the completed repair or setup details..."
              className="ff-input p-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setResolvingTicket(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={busyId === resolvingTicket?.id}>
              Complete &amp; resolve
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
