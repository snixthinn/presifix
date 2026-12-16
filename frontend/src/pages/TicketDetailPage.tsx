import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  FileText,
  MapPin,
  Send,
  ShieldAlert,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest, ApiError, resolveAssetUrl } from '../services/api';
import type { TicketAttachment, TicketDetailResponse, TicketPriority, TicketStatus, User } from '../types';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { ResolveTicketModal } from '../components/ui/ResolveTicketModal';
import { PriorityBadge, StatusBadge, TypeBadge, formatRoleLabel } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/States';
import { FF_EASE, FF_SPRING, SignalConnector } from '../components/ui/MotionPrimitives';

const LIFECYCLE_STEPS: Array<{ key: TicketStatus; label: string }> = [
  { key: 'submitted', label: 'Submitted' },
  { key: 'under_review', label: 'Review' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'closed', label: 'Closed' },
];

const STAGE_INDEX: Record<TicketStatus, number> = {
  submitted: 0,
  under_review: 1,
  reopened: 1,
  assigned: 2,
  in_progress: 3,
  resolved: 4,
  closed: 5,
  rejected: -1,
};

function AttachmentCard({
  att,
  badge,
}: {
  att: TicketAttachment;
  badge?: string;
}) {
  const isImage = att.mime_type.startsWith('image/');
  const assetUrl = resolveAssetUrl(att.file_url);
  return (
    <a
      href={assetUrl}
      target="_blank"
      rel="noreferrer"
      className="group rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)] hover:border-[var(--ff-accent)] overflow-hidden transition-all shadow-2xs hover:shadow-md flex flex-col"
    >
      {isImage ? (
        <div className="relative overflow-hidden bg-slate-100">
          <img
            src={assetUrl}
            alt={att.file_name}
            className="ff-zoom-img w-full h-36 object-cover"
          />
          {badge && (
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-emerald-700/90 text-white text-[10px] font-mono-code font-semibold shadow-xs">
              {badge}
            </span>
          )}
        </div>
      ) : (
        <div className="relative h-20 flex items-center justify-center text-[var(--ff-muted)] bg-white">
          <FileText className="w-6 h-6" />
          {badge && (
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-emerald-700/90 text-white text-[10px] font-mono-code font-semibold">
              {badge}
            </span>
          )}
        </div>
      )}
      <div className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs bg-white border-t border-[var(--ff-border)]">
        <div className="min-w-0">
          <span className="truncate block font-semibold group-hover:text-[var(--ff-accent)] transition-colors">
            {att.file_name}
          </span>
          {att.uploaded_by_name && (
            <span className="truncate block text-[10.5px] text-[var(--ff-muted)]">
              By {att.uploaded_by_name}
            </span>
          )}
        </div>
        <span className="font-mono-code text-[var(--ff-muted)] shrink-0">
          {Math.max(1, Math.round(att.file_size / 1024))} KB
        </span>
      </div>
    </a>
  );
}

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { addToast } = useToast();

  const [detail, setDetail] = useState<TicketDetailResponse | null>(null);
  const [staffList, setStaffList] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [commentText, setCommentText] = useState('');
  const [commentVisibility, setCommentVisibility] = useState<'public' | 'internal'>('public');
  const [postingComment, setPostingComment] = useState(false);

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const [resolveModalOpen, setResolveModalOpen] = useState(false);

  const [reopenModalOpen, setReopenModalOpen] = useState(false);
  const [reopenNotes, setReopenNotes] = useState('');

  const [actionBusy, setActionBusy] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<TicketDetailResponse>(`/api/tickets/${id}`);
      setDetail(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load ticket details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (user?.role === 'admin') {
      apiRequest<User[]>('/api/admin/users?role=maintenance_staff')
        .then((users) => setStaffList(users.filter((u) => u.account_status === 'active')))
        .catch(() => { });
    }
  }, [user?.role]);

  if (loading) return <LoadingState label="Loading ticket..." />;
  if (error || !detail) {
    return (
      <div className="max-w-3xl space-y-4">
        <Link
          to={user?.role === 'admin' ? '/admin' : user?.role === 'maintenance_staff' ? '/maintenance' : '/reporter'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ff-muted)] hover:text-[var(--ff-ink)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to dashboard
        </Link>
        <div className="rounded-xl border-l-3 border-l-red-600 border border-red-200 bg-red-50/70 p-4 text-xs text-red-900">
          {error || 'Ticket not found.'}
        </div>
      </div>
    );
  }

  const { ticket, attachments, comments, history, assignments } = detail;
  const reportAttachments = attachments.filter((a) => a.attachment_kind !== 'resolution_proof');
  const proofAttachments = attachments.filter((a) => a.attachment_kind === 'resolution_proof');
  const isAdmin = user?.role === 'admin';
  const isStaff = user?.role === 'maintenance_staff';
  const isReporter = user?.id === ticket.reporter_id;
  const backPath = isAdmin ? '/admin' : isStaff ? '/maintenance' : '/reporter';

  const hasActions =
    (isAdmin && ticket.status !== 'closed' && ticket.status !== 'rejected') ||
    (isStaff && (ticket.status === 'assigned' || ticket.status === 'in_progress')) ||
    (isReporter && !isAdmin && ticket.status === 'resolved');

  const currentStageIdx = STAGE_INDEX[ticket.status] ?? 0;

  const handleStatusTransition = async (
    status: string,
    payload: { notes?: string; rejection_reason?: string; resolution_notes?: string } = {}
  ) => {
    setActionBusy(true);
    try {
      await apiRequest(`/api/tickets/${ticket.id}/status`, {
        method: 'PATCH',
        body: { status, ...payload },
      });
      addToast(`Ticket moved to ${status.replace('_', ' ')}`, 'success');
      setRejectModalOpen(false);
      setReopenModalOpen(false);
      setRejectionReason('');
      setReopenNotes('');
      await loadDetail();
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Status update failed', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handlePriorityChange = async (priority: TicketPriority) => {
    setActionBusy(true);
    try {
      await apiRequest(`/api/tickets/${ticket.id}/priority`, {
        method: 'PATCH',
        body: { priority },
      });
      addToast(`Priority set to ${priority}`, 'success');
      await loadDetail();
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Could not update priority', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaffId) return;
    setActionBusy(true);
    try {
      await apiRequest(`/api/tickets/${ticket.id}/assignments`, {
        method: 'POST',
        body: { staff_id: selectedStaffId, notes: assignNotes.trim() || undefined },
      });
      addToast('Technician assigned', 'success');
      setAssignModalOpen(false);
      setSelectedStaffId('');
      setAssignNotes('');
      await loadDetail();
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Assignment failed', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      await apiRequest(`/api/tickets/${ticket.id}/comments`, {
        method: 'POST',
        body: {
          comment: commentText.trim(),
          visibility: isAdmin || isStaff ? commentVisibility : 'public',
        },
      });
      setCommentText('');
      addToast('Comment posted', 'success');
      await loadDetail();
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Failed to post comment', 'error');
    } finally {
      setPostingComment(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={backPath}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ff-muted)] hover:text-[var(--ff-ink)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to queue
        </Link>
        <span className="font-mono-code text-xs text-[var(--ff-muted)] px-2.5 py-1 rounded-full bg-white border border-[var(--ff-border)]">
          Logged {new Date(ticket.created_at).toLocaleString()}
        </span>
      </div>

      {/* Interactive Visual Lifecycle Stepper with SVG Signal Flow */}
      {ticket.status !== 'rejected' && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: FF_EASE }}
          className="rounded-xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] overflow-hidden"
        >
          <div className="px-5 py-4 overflow-x-auto">
            <div className="flex items-center justify-between min-w-[540px] gap-2">
              {LIFECYCLE_STEPS.map((st, idx) => {
                const completed = idx < currentStageIdx || (idx === 5 && ticket.status === 'closed');
                const current = idx === currentStageIdx && ticket.status !== 'closed';
                return (
                  <React.Fragment key={st.key}>
                    <div className="flex items-center gap-2 shrink-0">
                      <motion.span
                        animate={{ scale: current ? 1.12 : 1 }}
                        transition={FF_SPRING}
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-mono-code font-semibold transition-colors duration-300 ${
                          completed
                            ? 'bg-[var(--ff-accent)] text-white shadow-xs'
                            : current
                              ? 'bg-[var(--ff-accent)] text-white ring-4 ring-[var(--ff-accent-soft)] ff-pulse-dot'
                              : 'bg-[var(--ff-surface-muted)] text-[var(--ff-muted)]'
                        }`}
                      >
                        {completed ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                      </motion.span>
                      <span
                        className={`text-xs font-semibold ${
                          completed || current ? 'text-[var(--ff-ink)]' : 'text-[var(--ff-muted)]'
                        }`}
                      >
                        {st.label}
                      </span>
                    </div>
                    {idx < LIFECYCLE_STEPS.length - 1 && (
                      <SignalConnector
                        active={idx < currentStageIdx}
                        flowing={idx === currentStageIdx - 1 || (current && idx === currentStageIdx)}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Main Ticket Specification & Comments Sheet */}
        <div className="lg:col-span-8 rounded-xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] divide-y divide-[var(--ff-border)] overflow-hidden">
          <div className="p-5 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono-code text-xs font-semibold text-[var(--ff-accent)] bg-[var(--ff-accent-soft)] border border-[var(--ff-accent)]/15 px-2.5 py-0.5 rounded-md">
                {ticket.ticket_number}
              </span>
              <TypeBadge type={ticket.ticket_type} />
              <PriorityBadge priority={ticket.priority} />
              <StatusBadge status={ticket.status} />
            </div>

            <h1 className="font-display text-2xl font-semibold text-[var(--ff-ink)] leading-snug">
              {ticket.title}
            </h1>

            <p className="text-sm text-[var(--ff-ink-secondary)] leading-relaxed whitespace-pre-wrap">
              {ticket.description}
            </p>

            {ticket.ticket_type === 'service_request' &&
              (ticket.preferred_date || ticket.quantity || ticket.purpose) && (
                <div className="rounded-xl border-l-3 border-l-[var(--ff-accent)] border border-[var(--ff-border)] bg-[var(--ff-surface)] px-4 py-3.5 space-y-2">
                  <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-accent)]">
                    Service Request Specifications
                  </h2>
                  <div className="grid sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-[var(--ff-muted)] block">Preferred date</span>
                      <span className="font-semibold font-mono-code">
                        {ticket.preferred_date ? new Date(ticket.preferred_date).toLocaleDateString() : '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[var(--ff-muted)] block">Quantity</span>
                      <span className="font-semibold font-mono-code">{ticket.quantity ?? '—'}</span>
                    </div>
                    <div>
                      <span className="text-[var(--ff-muted)] block">Purpose</span>
                      <span className="font-semibold">{ticket.purpose || '—'}</span>
                    </div>
                  </div>
                </div>
              )}

            {ticket.rejection_reason && (
              <div className="rounded-xl border-l-3 border-l-red-600 border border-red-200 bg-red-50/70 px-4 py-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-red-900">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Rejection reason
                </div>
                <p className="text-xs text-red-900 leading-relaxed">{ticket.rejection_reason}</p>
              </div>
            )}

            {(ticket.resolution_notes || proofAttachments.length > 0) && (
              <div className="rounded-xl border-l-3 border-l-emerald-600 border border-emerald-200 bg-emerald-50/70 px-4 py-3.5 space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-950">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Resolution notes &amp; verified proof
                    </div>
                    {ticket.resolved_at && (
                      <span className="text-[11px] text-emerald-800 font-mono-code">
                        {new Date(ticket.resolved_at).toLocaleString()}
                      </span>
                    )}
                  </div>
                  {ticket.resolution_notes && (
                    <p className="text-xs text-emerald-950 whitespace-pre-wrap leading-relaxed">
                      {ticket.resolution_notes}
                    </p>
                  )}
                </div>

                {proofAttachments.length > 0 && (
                  <div className="pt-2 border-t border-emerald-200/80 space-y-2">
                    <p className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-emerald-900">
                      Proof of completion ({proofAttachments.length})
                    </p>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {proofAttachments.map((att) => (
                        <AttachmentCard key={att.id} att={att} badge="Verified Proof" />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {reportAttachments.length > 0 && (
              <div className="pt-3 space-y-2.5">
                <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                  Reporter Attachments ({reportAttachments.length})
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {reportAttachments.map((att) => (
                    <AttachmentCard key={att.id} att={att} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Activity & Comments Thread */}
          <div className="p-5 sm:p-7 space-y-4">
            <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
              Discussion &amp; Notes ({comments.length})
            </h2>

            {comments.length === 0 ? (
              <p className="text-xs text-[var(--ff-muted)]">No comments recorded yet.</p>
            ) : (
              <div className="divide-y divide-[var(--ff-border)] border border-[var(--ff-border)] rounded-xl overflow-hidden">
                {comments.map((c, idx) => (
                  <div
                    key={c.id}
                    style={{ '--stagger-i': idx } as React.CSSProperties}
                    className={`ff-stagger-item p-4 ${c.visibility === 'internal' ? 'bg-amber-50/45' : 'bg-white'
                      }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[var(--ff-ink)]">{c.author_name}</span>
                        <span className="px-1.5 py-0.5 rounded bg-[var(--ff-surface-muted)] text-[10.5px] font-medium text-[var(--ff-ink-secondary)]">
                          {formatRoleLabel(c.author_role)}
                        </span>
                        {c.visibility === 'internal' && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10.5px] font-semibold">
                            Internal note
                          </span>
                        )}
                      </div>
                      <span className="font-mono-code text-[11px] text-[var(--ff-muted)]">
                        {new Date(c.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[var(--ff-ink-secondary)] whitespace-pre-wrap leading-relaxed">
                      {c.comment}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {ticket.status !== 'closed' && (
              <form onSubmit={handleAddComment} className="space-y-2.5 pt-2">
                <label htmlFor="new-comment" className="sr-only">
                  Add a comment
                </label>
                <textarea
                  id="new-comment"
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write an update or clarification..."
                  className="ff-input p-3.5 text-xs"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {isAdmin || isStaff ? (
                    <div className="flex items-center gap-4 text-xs">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="visibility"
                          checked={commentVisibility === 'public'}
                          onChange={() => setCommentVisibility('public')}
                          className="accent-[var(--ff-accent)]"
                        />
                        <span>Public</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="visibility"
                          checked={commentVisibility === 'internal'}
                          onChange={() => setCommentVisibility('internal')}
                          className="accent-[var(--ff-accent)]"
                        />
                        <span>Internal (staff &amp; admin only)</span>
                      </label>
                    </div>
                  ) : (
                    <span className="text-[11px] text-[var(--ff-muted)]">
                      Visible to assigned maintenance staff &amp; administrators
                    </span>
                  )}
                  <Button type="submit" size="sm" loading={postingComment} disabled={!commentText.trim()}>
                    <Send className="w-3.5 h-3.5" />
                    Post comment
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right Sticky Inspector Sheet */}
        <aside className="lg:col-span-4 rounded-2xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] divide-y divide-[var(--ff-border)] lg:sticky lg:top-24 overflow-hidden">
          {hasActions && (
            <div className="p-4 sm:p-5 space-y-3 bg-[var(--ff-surface)]">
              <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                Workflow Actions
              </h2>

              {isAdmin && (
                <div className="space-y-2.5">
                  <div>
                    <label htmlFor="admin-priority" className="block text-xs font-semibold text-[var(--ff-muted)] mb-1">
                      Priority
                    </label>
                    <select
                      id="admin-priority"
                      value={ticket.priority}
                      disabled={actionBusy}
                      onChange={(e) => handlePriorityChange(e.target.value as TicketPriority)}
                      className="ff-input h-9.5 px-3 text-xs"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-2">
                    {(ticket.status === 'submitted' || ticket.status === 'reopened') && (
                      <Button
                        size="sm"
                        variant="primary"
                        loading={actionBusy}
                        onClick={() =>
                          handleStatusTransition('under_review', {
                            notes: 'Moved to administrative review',
                          })
                        }
                      >
                        Start administrative review
                      </Button>
                    )}

                    {['under_review', 'assigned', 'in_progress'].includes(ticket.status) && (
                      <Button
                        size="sm"
                        variant="primary"
                        loading={actionBusy}
                        onClick={() => setAssignModalOpen(true)}
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        {ticket.assigned_staff_id ? 'Reassign technician' : 'Assign technician'}
                      </Button>
                    )}

                    {ticket.status === 'under_review' && (
                      <Button
                        size="sm"
                        variant="danger"
                        loading={actionBusy}
                        onClick={() => setRejectModalOpen(true)}
                      >
                        Reject ticket
                      </Button>
                    )}

                    {ticket.status === 'resolved' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={actionBusy}
                        onClick={() =>
                          handleStatusTransition('closed', {
                            notes: 'Closed by administrator after resolution',
                          })
                        }
                      >
                        Close ticket
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {isStaff && (
                <div className="flex flex-col gap-2">
                  {ticket.status === 'assigned' && (
                    <Button
                      size="sm"
                      variant="primary"
                      loading={actionBusy}
                      onClick={() =>
                        handleStatusTransition('in_progress', {
                          notes: 'Technician started on-site work',
                        })
                      }
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      Start work
                    </Button>
                  )}
                  {ticket.status === 'in_progress' && (
                    <Button
                      size="sm"
                      variant="primary"
                      loading={actionBusy}
                      onClick={() => setResolveModalOpen(true)}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark resolved
                    </Button>
                  )}
                </div>
              )}

              {isReporter && !isAdmin && ticket.status === 'resolved' && (
                <div className="space-y-2">
                  <p className="text-xs text-[var(--ff-ink-secondary)]">
                    Verify the technician&apos;s resolution notes and confirm closure.
                  </p>
                  <Button
                    size="sm"
                    variant="primary"
                    className="w-full"
                    loading={actionBusy}
                    onClick={() =>
                      handleStatusTransition('closed', {
                        notes: 'Resolution confirmed by reporter',
                      })
                    }
                  >
                    Confirm &amp; close ticket
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    loading={actionBusy}
                    onClick={() => setReopenModalOpen(true)}
                  >
                    Reopen ticket
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Metadata Ledger */}
          <div className="p-4 sm:p-5 space-y-3 text-xs">
            <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
              Location &amp; Parties
            </h2>
            <dl className="space-y-2.5">
              <div>
                <dt className="text-[var(--ff-muted)] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[var(--ff-accent)]" />
                  Location
                </dt>
                <dd className="font-semibold text-[var(--ff-ink)] mt-0.5">
                  {ticket.building_name} · {ticket.floor_name} · Room {ticket.room_number}
                  {ticket.room_name ? ` (${ticket.room_name})` : ''}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ff-muted)]">Category</dt>
                <dd className="font-semibold">{ticket.category_name}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ff-muted)]">Reporter</dt>
                <dd className="font-semibold text-right">
                  {ticket.reporter_name} ({formatRoleLabel(ticket.reporter_role)})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ff-muted)]">Assigned tech</dt>
                <dd className="font-semibold text-right">
                  {ticket.assigned_staff_name || 'Unassigned'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Chronological Status Timeline */}
          <div className="p-4 sm:p-5 space-y-3">
            <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
              Status History
            </h2>
            <ol className="space-y-3.5 border-l border-[var(--ff-border-strong)] ml-1.5 pl-3.5">
              {history.map((h, idx) => {
                const isLatest = idx === history.length - 1;
                return (
                  <li
                    key={h.id}
                    style={{ '--stagger-i': idx } as React.CSSProperties}
                    className="ff-stagger-item relative"
                  >
                    <span
                      className={`absolute -left-[19px] top-1.5 w-2 h-2 rounded-full bg-[var(--ff-accent)] ring-4 ring-white ${isLatest ? 'ff-pulse-dot text-[var(--ff-accent)]' : ''
                        }`}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={h.new_status} />
                      <span className="text-[11px] font-mono-code text-[var(--ff-muted)]">
                        {new Date(h.changed_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[var(--ff-ink)]">{h.changed_by_name}</p>
                    {h.notes && <p className="mt-0.5 text-xs text-[var(--ff-muted)]">{h.notes}</p>}
                  </li>
                );
              })}
            </ol>
          </div>

          {assignments.length > 0 && (
            <div className="p-4 sm:p-5 space-y-2.5">
              <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                Assignment History
              </h2>
              <ul className="space-y-2 text-xs">
                {assignments.map((a) => (
                  <li key={a.id} className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-semibold block">{a.staff_name}</span>
                      <span className="text-[11px] text-[var(--ff-muted)]">
                        By {a.assigned_by_name} · {new Date(a.assigned_at).toLocaleDateString()}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-semibold ${a.unassigned_at ? 'text-[var(--ff-muted)]' : 'text-emerald-700'
                        }`}
                    >
                      {a.unassigned_at ? 'Reassigned' : 'Active'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Modals */}
      <Modal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title={ticket.assigned_staff_id ? 'Reassign maintenance staff' : 'Assign maintenance staff'}
        subtitle={`Ticket ${ticket.ticket_number}`}
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label htmlFor="staff-select" className="block text-xs font-semibold mb-1.5">
              Select maintenance technician *
            </label>
            <select
              id="staff-select"
              required
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="ff-input h-10 px-3 text-sm"
            >
              <option value="">Choose active technician</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id} disabled={s.id === ticket.assigned_staff_id}>
                  {s.full_name} ({s.email}){s.id === ticket.assigned_staff_id ? ' — currently assigned' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="assign-notes" className="block text-xs font-semibold mb-1.5">
              Assignment instructions (optional)
            </label>
            <textarea
              id="assign-notes"
              rows={3}
              value={assignNotes}
              onChange={(e) => setAssignNotes(e.target.value)}
              placeholder="Access instructions or safety context..."
              className="ff-input p-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAssignModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={actionBusy}>
              Confirm assignment
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title="Reject ticket"
        subtitle="Provide a clear reason for the reporter (mandatory)."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleStatusTransition('rejected', { rejection_reason: rejectionReason });
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="reject-reason" className="block text-xs font-semibold mb-1.5">
              Rejection reason *
            </label>
            <textarea
              id="reject-reason"
              required
              minLength={5}
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Duplicate request or outside Campus Facilities scope."
              className="ff-input p-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setRejectModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={actionBusy}>
              Reject ticket
            </Button>
          </div>
        </form>
      </Modal>

      <ResolveTicketModal
        open={resolveModalOpen}
        onClose={() => setResolveModalOpen(false)}
        ticketId={ticket.id}
        ticketLabel={`${ticket.ticket_number} — ${ticket.title}`}
        requireProof={isStaff}
        onResolved={loadDetail}
      />

      <Modal
        open={reopenModalOpen}
        onClose={() => setReopenModalOpen(false)}
        title="Reopen ticket"
        subtitle="Explain why the facility issue still needs attention."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleStatusTransition('reopened', { notes: reopenNotes });
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="reopen-notes" className="block text-xs font-semibold mb-1.5">
              Reason for reopening *
            </label>
            <textarea
              id="reopen-notes"
              required
              minLength={5}
              rows={3}
              value={reopenNotes}
              onChange={(e) => setReopenNotes(e.target.value)}
              placeholder="Describe what is still not working..."
              className="ff-input p-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setReopenModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={actionBusy}>
              Reopen ticket
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
