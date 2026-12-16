import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Layers,
  Search,
  Send,
  UserCheck,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { apiRequest, ApiError } from '../services/api';
import type {
  AdminDashboardMetrics,
  Building,
  Category,
  TicketListItem,
  TicketPriority,
  User,
} from '../types';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { PriorityBadge, StatusBadge, TypeBadge } from '../components/ui/Badge';
import { EmptyState, LoadingState } from '../components/ui/States';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';
import { FF_EASE, MiniRingGauge, PageHeader, SpotlightCard, StaggerContainer, StaggerItem } from '../components/ui/MotionPrimitives';

export function AdminDashboard() {
  const { addToast } = useToast();

  const [metrics, setMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [tickets, setTickets] = useState<TicketListItem[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);

  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [loadingTickets, setLoadingTickets] = useState(true);

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [buildingFilter, setBuildingFilter] = useState('');
  const [unresolvedOnly, setUnresolvedOnly] = useState(false);

  const [assigningTicket, setAssigningTicket] = useState<TicketListItem | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [selectedPriority, setSelectedPriority] = useState<TicketPriority>('medium');
  const [assignNotes, setAssignNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const loadMetrics = useCallback(async () => {
    setLoadingMetrics(true);
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.set('date_from', dateFrom);
      if (dateTo) params.set('date_to', dateTo);
      const qs = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest<AdminDashboardMetrics>(`/api/admin/dashboard${qs}`);
      setMetrics(data);
    } catch {
      addToast('Failed to load dashboard metrics', 'error');
    } finally {
      setLoadingMetrics(false);
    }
  }, [dateFrom, dateTo, addToast]);

  const loadTickets = useCallback(async () => {
    setLoadingTickets(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (priorityFilter) params.set('priority', priorityFilter);
      if (categoryFilter) params.set('category_id', categoryFilter);
      if (buildingFilter) params.set('building_id', buildingFilter);
      if (unresolvedOnly) params.set('unresolved_only', 'true');
      const qs = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest<TicketListItem[]>(`/api/tickets${qs}`);
      setTickets(data);
    } catch {
      addToast('Failed to load tickets', 'error');
    } finally {
      setLoadingTickets(false);
    }
  }, [search, statusFilter, priorityFilter, categoryFilter, buildingFilter, unresolvedOnly, addToast]);

  useEffect(() => {
    Promise.all([
      apiRequest<Building[]>('/api/locations/buildings?include_inactive=true'),
      apiRequest<Category[]>('/api/categories?include_inactive=true'),
      apiRequest<User[]>('/api/admin/users?role=maintenance_staff'),
    ])
      .then(([b, c, u]) => {
        setBuildings(b);
        setCategories(c);
        setStaffList(u.filter((x) => x.account_status === 'active'));
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    loadMetrics();
  }, [loadMetrics]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const openQuickAssign = (t: TicketListItem) => {
    setAssigningTicket(t);
    setSelectedStaffId(t.assigned_staff_id || '');
    setSelectedPriority(t.priority);
    setAssignNotes('');
  };

  const handleQuickReviewAndAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningTicket) return;
    setBusy(true);
    try {
      if (selectedPriority !== assigningTicket.priority) {
        await apiRequest(`/api/tickets/${assigningTicket.id}/priority`, {
          method: 'PATCH',
          body: { priority: selectedPriority },
        });
      }

      if (assigningTicket.status === 'submitted' || assigningTicket.status === 'reopened') {
        await apiRequest(`/api/tickets/${assigningTicket.id}/status`, {
          method: 'PATCH',
          body: { status: 'under_review', notes: 'Reviewed by administrator' },
        });
      }

      if (selectedStaffId && selectedStaffId !== assigningTicket.assigned_staff_id) {
        await apiRequest(`/api/tickets/${assigningTicket.id}/assignments`, {
          method: 'POST',
          body: { staff_id: selectedStaffId, notes: assignNotes.trim() || undefined },
        });
      }

      addToast(`Updated ${assigningTicket.ticket_number}`, 'success');
      setAssigningTicket(null);
      await Promise.all([loadTickets(), loadMetrics()]);
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Operation failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const totalForBars = Math.max(metrics?.summary.total_tickets || 0, 1);
  const maxWorkload = Math.max(
    ...(metrics?.staff_workload.map((s) => s.active_count + s.resolved_count) || [1]),
    1
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="President University · Operations Command"
        title="Operations & analytics"
        description="Live ticket telemetry, technician capacity balance, and rapid dispatch across President University campus."
        actions={
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white border border-[var(--ff-border)] px-3 py-1.5 shadow-2xs">
            <label htmlFor="dash-from" className="text-[11px] font-mono-code text-[var(--ff-muted)]">
              From
            </label>
            <input
              id="dash-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-7 px-2 rounded-md border border-[var(--ff-border)] bg-[var(--ff-surface)] text-xs font-mono-code"
            />
            <label htmlFor="dash-to" className="text-[11px] font-mono-code text-[var(--ff-muted)]">
              To
            </label>
            <input
              id="dash-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-7 px-2 rounded-md border border-[var(--ff-border)] bg-[var(--ff-surface)] text-xs font-mono-code"
            />
            {(dateFrom || dateTo) && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
              >
                Reset
              </Button>
            )}
          </div>
        }
      />

      {/* Interactive Bento Telemetry KPI Grid */}
      {loadingMetrics || !metrics ? (
        <LoadingState label="Calculating live metrics..." />
      ) : (
        <div className="space-y-5">
          <StaggerContainer className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            <StaggerItem>
              <SpotlightCard
                asButton
                onClick={() => {
                  setUnresolvedOnly(false);
                  setStatusFilter('');
                  setPriorityFilter('');
                }}
                className="w-full p-4 sm:p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                    Total Tickets
                  </span>
                  <span className="w-7 h-7 rounded-lg bg-[var(--ff-accent-soft)] text-[var(--ff-accent)] flex items-center justify-center">
                    <Layers className="w-3.5 h-3.5" />
                  </span>
                </div>
                <span className="mt-2.5 font-display text-2xl sm:text-[28px] font-semibold block text-[var(--ff-ink)]">
                  <AnimatedNumber value={metrics.summary.total_tickets} />
                </span>
              </SpotlightCard>
            </StaggerItem>

            <StaggerItem>
              <SpotlightCard
                asButton
                onClick={() => setUnresolvedOnly((v) => !v)}
                spotlightColor="rgba(217, 119, 6, 0.09)"
                className={`w-full p-4 sm:p-5 ${
                  unresolvedOnly ? 'ring-2 ring-amber-500/35 border-amber-400' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                    Unresolved
                  </span>
                  <span className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200/70 text-amber-700 flex items-center justify-center">
                    <AlertTriangle className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <span className="font-display text-2xl sm:text-[28px] font-semibold text-amber-800">
                    <AnimatedNumber value={metrics.summary.unresolved_tickets} />
                  </span>
                  {unresolvedOnly && (
                    <span className="text-[10.5px] font-mono-code font-semibold text-amber-700">ACTIVE</span>
                  )}
                </div>
              </SpotlightCard>
            </StaggerItem>

            <StaggerItem>
              <SpotlightCard hoverLift={false} className="w-full p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)] block">
                      Assignment
                    </span>
                    <span className="mt-2 font-display text-2xl font-semibold text-[var(--ff-accent)] block">
                      <AnimatedNumber value={metrics.summary.assignment_rate_percent} decimals={1} suffix="%" />
                    </span>
                  </div>
                  <MiniRingGauge percent={metrics.summary.assignment_rate_percent} color="#16449b" />
                </div>
              </SpotlightCard>
            </StaggerItem>

            <StaggerItem>
              <SpotlightCard hoverLift={false} spotlightColor="rgba(5, 150, 105, 0.09)" className="w-full p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)] block">
                      Completion
                    </span>
                    <span className="mt-2 font-display text-2xl font-semibold text-emerald-700 block">
                      <AnimatedNumber value={metrics.summary.completion_rate_percent} decimals={1} suffix="%" />
                    </span>
                  </div>
                  <MiniRingGauge percent={metrics.summary.completion_rate_percent} color="#059669" />
                </div>
              </SpotlightCard>
            </StaggerItem>

            <StaggerItem className="col-span-2 lg:col-span-1">
              <SpotlightCard hoverLift={false} className="w-full p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                    Avg Resolution
                  </span>
                  <span className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center">
                    <Clock className="w-3.5 h-3.5" />
                  </span>
                </div>
                <span className="mt-2.5 font-display text-2xl sm:text-[28px] font-semibold block text-[var(--ff-ink)]">
                  {metrics.summary.avg_resolution_hours !== null ? (
                    <AnimatedNumber value={metrics.summary.avg_resolution_hours} decimals={1} suffix="h" />
                  ) : (
                    '—'
                  )}
                </span>
              </SpotlightCard>
            </StaggerItem>
          </StaggerContainer>

          {/* 2-Column Operational Breakdown + Technician Workload */}
          <div className="grid lg:grid-cols-12 gap-5">
            {/* Interactive Distribution Bars */}
            <div className="lg:col-span-5 rounded-2xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--ff-border)] bg-[var(--ff-surface)] flex items-center justify-between">
                <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)] flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-[var(--ff-accent)]" />
                  Distribution (click to filter)
                </h2>
                {(statusFilter || priorityFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('');
                      setPriorityFilter('');
                    }}
                    className="text-xs font-semibold text-[var(--ff-accent)] hover:underline cursor-pointer"
                  >
                    Clear filter
                  </button>
                )}
              </div>
              <div className="p-4 sm:p-5 grid sm:grid-cols-2 gap-5 text-xs">
                <div className="space-y-2">
                  <p className="text-[11px] font-mono-code font-semibold text-[var(--ff-muted)] uppercase tracking-wider">
                    Status
                  </p>
                  {metrics.by_status.length === 0 ? (
                    <p className="text-[var(--ff-muted)]">No data</p>
                  ) : (
                    metrics.by_status.map((s) => {
                      const pct = Math.round((s.count / totalForBars) * 100);
                      const active = statusFilter === s.status;
                      return (
                        <button
                          key={s.status}
                          type="button"
                          onClick={() => setStatusFilter(active ? '' : s.status)}
                          className={`w-full text-left p-2 -mx-2 rounded-lg space-y-1.5 transition-colors cursor-pointer ${active ? 'bg-[var(--ff-accent-soft)]' : 'hover:bg-[var(--ff-surface)]'
                            }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <StatusBadge status={s.status} />
                            <span className="font-mono-code font-semibold">{s.count}</span>
                          </div>
                          <div className="h-1.5 w-full bg-[var(--ff-surface-muted)] rounded-full overflow-hidden">
                            <div
                              className="ff-bar-grow h-full bg-[var(--ff-obsidian)] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-mono-code font-semibold text-[var(--ff-muted)] uppercase tracking-wider">
                    Priority
                  </p>
                  {metrics.by_priority.length === 0 ? (
                    <p className="text-[var(--ff-muted)]">No data</p>
                  ) : (
                    metrics.by_priority.map((p) => {
                      const pct = Math.round((p.count / totalForBars) * 100);
                      const active = priorityFilter === p.priority;
                      return (
                        <button
                          key={p.priority}
                          type="button"
                          onClick={() => setPriorityFilter(active ? '' : p.priority)}
                          className={`w-full text-left p-2 -mx-2 rounded-lg space-y-1.5 transition-colors cursor-pointer ${active ? 'bg-[var(--ff-accent-soft)]' : 'hover:bg-[var(--ff-surface)]'
                            }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <PriorityBadge priority={p.priority} />
                            <span className="font-mono-code font-semibold">{p.count}</span>
                          </div>
                          <div className="h-1.5 w-full bg-[var(--ff-surface-muted)] rounded-full overflow-hidden">
                            <div
                              className="ff-bar-grow h-full bg-gradient-to-r from-[#1d4ed8] to-[#0284c7] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Staff Workload Table */}
            <div className="lg:col-span-7 rounded-2xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--ff-border)] bg-[var(--ff-surface)] flex items-center justify-between">
                <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)] flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[var(--ff-accent)]" />
                  Technician Workload
                </h2>
                <Link
                  to="/admin/manage"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ff-accent)] hover:underline"
                >
                  Manage staff
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--ff-border)] text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                      <th className="py-2.5 px-4">Technician</th>
                      <th className="py-2.5 px-4">Capacity Load</th>
                      <th className="py-2.5 px-4 text-right">Active</th>
                      <th className="py-2.5 px-4 text-right">Resolved</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ff-border)]">
                    {metrics.staff_workload.map((st) => {
                      const activePct = Math.round((st.active_count / maxWorkload) * 100);
                      const resolvedPct = Math.round((st.resolved_count / maxWorkload) * 100);
                      return (
                        <tr key={st.staff_id} className="hover:bg-[var(--ff-surface)] transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-semibold text-[var(--ff-ink)] block">{st.full_name}</span>
                            <span className="text-[11px] text-[var(--ff-muted)] font-mono-code">{st.email}</span>
                          </td>
                          <td className="py-3 px-4 w-44">
                            <div className="h-2.5 w-full bg-[var(--ff-surface-muted)] rounded-full overflow-hidden flex">
                              <div
                                className="ff-bar-grow h-full bg-[var(--ff-accent)]"
                                style={{ width: `${activePct}%` }}
                                title={`${st.active_count} active`}
                              />
                              <div
                                className="ff-bar-grow h-full bg-emerald-500"
                                style={{ width: `${resolvedPct}%` }}
                                title={`${st.resolved_count} resolved`}
                              />
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-code font-semibold text-[var(--ff-accent)]">
                            {st.active_count}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-code text-emerald-700 font-semibold">
                            {st.resolved_count}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Unified Master Ticket Queue Sheet */}
      <section className="rounded-2xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[var(--ff-border)] bg-[var(--ff-surface)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)] flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--ff-accent)]" />
              Master Ticket Queue ({tickets.length})
            </h2>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer px-2.5 py-1 rounded-lg bg-white border border-[var(--ff-border)]">
              <input
                type="checkbox"
                checked={unresolvedOnly}
                onChange={(e) => setUnresolvedOnly(e.target.checked)}
                className="w-3.5 h-3.5 rounded accent-[var(--ff-accent)]"
              />
              <span>Unresolved only</span>
            </label>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <div className="relative lg:col-span-2">
              <Search className="w-3.5 h-3.5 text-[var(--ff-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                aria-label="Search tickets"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, title, building, room..."
                className="ff-input h-9 pl-8.5 pr-3 text-xs"
              />
            </div>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="ff-input h-9 px-2.5 text-xs"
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

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="ff-input h-9 px-2.5 text-xs"
            >
              <option value="">All priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="ff-input h-9 px-2.5 text-xs"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by building"
              value={buildingFilter}
              onChange={(e) => setBuildingFilter(e.target.value)}
              className="ff-input h-9 px-2.5 text-xs"
            >
              <option value="">All buildings</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loadingTickets ? (
          <LoadingState label="Loading ticket queue..." />
        ) : tickets.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No matching tickets"
              description="Adjust your filters or search query to inspect other campus tickets."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--ff-border)] bg-[var(--ff-surface)]/80 text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Subject &amp; Reporter</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status &amp; Assignee</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ff-border)] text-[13px]">
                {tickets.map((t, idx) => (
                  <tr
                    key={t.id}
                    style={{ '--stagger-i': idx } as React.CSSProperties}
                    className="ff-stagger-item ff-interactive-row group hover:bg-[var(--ff-accent-soft)]/35"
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
                    <td className="py-3.5 px-4 align-top max-w-sm">
                      <Link
                        to={`/tickets/${t.id}`}
                        className="font-semibold text-[var(--ff-ink)] group-hover:text-[var(--ff-accent)] transition-colors block leading-snug"
                      >
                        {t.title}
                      </Link>
                      <span className="text-xs text-[var(--ff-muted)] mt-0.5 block">
                        {t.category_name} · {t.reporter_name}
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
                      <StatusBadge status={t.status} />
                      <span className="block mt-1 text-xs text-[var(--ff-muted)]">
                        {t.assigned_staff_name || 'Unassigned'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {!['closed', 'rejected', 'resolved'].includes(t.status) && (
                          <Button size="sm" variant="outline" onClick={() => openQuickAssign(t)}>
                            <Send className="w-3 h-3" />
                            Dispatch
                          </Button>
                        )}
                        <Link to={`/tickets/${t.id}`}>
                          <Button size="sm" variant="ghost">
                            Open
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(assigningTicket)}
        onClose={() => setAssigningTicket(null)}
        title="Review priority & dispatch technician"
        subtitle={assigningTicket ? `${assigningTicket.ticket_number} — ${assigningTicket.title}` : ''}
      >
        <form onSubmit={handleQuickReviewAndAssign} className="space-y-4">
          <div>
            <label htmlFor="quick-priority" className="block text-xs font-semibold mb-1.5">
              Set priority
            </label>
            <select
              id="quick-priority"
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value as TicketPriority)}
              className="ff-input h-10 px-3 text-sm"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div>
            <label htmlFor="quick-staff" className="block text-xs font-semibold mb-1.5">
              Assign maintenance staff (optional to review only)
            </label>
            <select
              id="quick-staff"
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="ff-input h-10 px-3 text-sm"
            >
              <option value="">Leave unassigned (review only)</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.email})
                </option>
              ))}
            </select>
          </div>

          {selectedStaffId && (
            <div>
              <label htmlFor="quick-notes" className="block text-xs font-semibold mb-1.5">
                Assignment notes
              </label>
              <textarea
                id="quick-notes"
                rows={2}
                value={assignNotes}
                onChange={(e) => setAssignNotes(e.target.value)}
                placeholder="Notes for technician..."
                className="ff-input p-3 text-sm"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAssigningTicket(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Save review &amp; dispatch
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
