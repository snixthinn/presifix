import React, { useEffect, useMemo, useState } from 'react';
import { Camera, CheckCircle2, FileText, Upload, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { apiRequest, ApiError } from '../../services/api';
import { Button } from './Button';
import { Modal } from './Modal';

interface ResolveTicketModalProps {
  open: boolean;
  onClose: () => void;
  ticketId: string | null;
  ticketLabel?: string;
  requireProof?: boolean;
  onResolved: () => Promise<void> | void;
}

const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;

export function ResolveTicketModal({
  open,
  onClose,
  ticketId,
  ticketLabel,
  requireProof = true,
  onResolved,
}: ResolveTicketModalProps) {
  const { addToast } = useToast();
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setNotes('');
      setFiles([]);
      setError('');
      setSubmitting(false);
    }
  }, [open, ticketId]);

  const previews = useMemo(
    () =>
      files.map((file) => ({
        file,
        url: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
      })),
    [files]
  );

  useEffect(() => {
    return () => {
      previews.forEach((p) => {
        if (p.url) URL.revokeObjectURL(p.url);
      });
    };
  }, [previews]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    e.target.value = '';
    if (incoming.length === 0) return;

    const next = [...files];
    for (const file of incoming) {
      if (next.length >= MAX_FILES) {
        setError(`Maximum ${MAX_FILES} proof files allowed.`);
        break;
      }
      if (file.size > MAX_BYTES) {
        setError(`"${file.name}" exceeds the 5 MB limit.`);
        continue;
      }
      next.push(file);
    }
    setFiles(next);
    if (next.length > 0) setError('');
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketId) return;

    if (notes.trim().length < 5) {
      setError('Resolution notes must be at least 5 characters.');
      return;
    }
    if (requireProof && files.length === 0) {
      setError('Please upload at least 1 photo or PDF as proof that the issue has been resolved.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('status', 'resolved');
      formData.append('resolution_notes', notes.trim());
      for (const file of files) {
        formData.append('proof_files', file);
      }

      await apiRequest(`/api/tickets/${ticketId}/status`, {
        method: 'PATCH',
        body: formData,
        isFormData: true,
      });

      addToast('Work marked as resolved with completion proof', 'success');
      onClose();
      await onResolved();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to submit resolution';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Mark work as resolved"
      subtitle={ticketLabel || 'Document the completed repair and attach visual proof.'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border-l-3 border-l-red-600 border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="resolve-notes-input" className="block text-xs font-semibold mb-1.5">
            Resolution notes *
          </label>
          <textarea
            id="resolve-notes-input"
            required
            minLength={5}
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Describe parts replaced, tests performed, and final condition..."
            className="ff-input p-3 text-sm"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="proof-files-input" className="text-xs font-semibold text-[var(--ff-ink)]">
              Proof of completion (Photo / PDF) {requireProof ? '*' : '(optional)'}
            </label>
            <span className="text-[11px] font-mono-code text-[var(--ff-muted)]">
              {files.length}/{MAX_FILES} · Max 5 MB
            </span>
          </div>

          <label
            htmlFor="proof-files-input"
            className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--ff-border-strong)] bg-[var(--ff-surface)] hover:bg-[var(--ff-accent-soft)] hover:border-[var(--ff-accent)] px-4 py-4 text-center cursor-pointer transition-colors"
          >
            <span className="w-8 h-8 rounded-lg bg-white border border-[var(--ff-border)] flex items-center justify-center text-[var(--ff-accent)] shadow-2xs">
              {files.length > 0 ? <Upload className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
            </span>
            <span className="text-xs font-semibold text-[var(--ff-ink)]">
              Click to upload photo or PDF proof
            </span>
            <span className="text-[11px] text-[var(--ff-muted)]">
              Attach after-repair photo or inspection report (JPEG, PNG, WEBP, GIF, PDF)
            </span>
            <input
              id="proof-files-input"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          {previews.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {previews.map((item, idx) => (
                <div
                  key={`${item.file.name}-${idx}`}
                  className="relative rounded-lg border border-[var(--ff-border)] bg-white overflow-hidden"
                >
                  {item.url ? (
                    <img
                      src={item.url}
                      alt={item.file.name}
                      className="w-full h-24 object-cover bg-slate-100"
                    />
                  ) : (
                    <div className="h-24 flex flex-col items-center justify-center gap-1 bg-[var(--ff-surface)] text-[var(--ff-muted)] px-2">
                      <FileText className="w-5 h-5" />
                      <span className="text-[10px] font-mono-code">PDF</span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    aria-label={`Remove ${item.file.name}`}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#081529]/75 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <div className="px-2 py-1.5 border-t border-[var(--ff-border)] flex items-center justify-between gap-1.5 text-[11px]">
                    <span className="truncate font-medium text-[var(--ff-ink)]">{item.file.name}</span>
                    <span className="font-mono-code text-[var(--ff-muted)] shrink-0">
                      {Math.max(1, Math.round(item.file.size / 1024))} KB
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            <CheckCircle2 className="w-4 h-4" />
            Submit resolution &amp; proof
          </Button>
        </div>
      </form>
    </Modal>
  );
}
