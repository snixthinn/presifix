import React from 'react';
import { Inbox } from 'lucide-react';

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-4 text-center">
      <div className="relative w-9 h-9 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full border-2 border-[var(--ff-accent)]/20" />
        <div className="w-9 h-9 border-2 border-[var(--ff-accent)] border-t-transparent rounded-full animate-spin" />
      </div>
      <p className="mt-3 text-xs font-medium text-[var(--ff-muted)] font-mono-code tracking-wide">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center bg-gradient-to-b from-white to-[var(--ff-surface)] rounded-xl border border-dashed border-[var(--ff-border-strong)]">
      <div className="w-11 h-11 rounded-xl bg-[var(--ff-accent-soft)] border border-[var(--ff-accent)]/15 flex items-center justify-center text-[var(--ff-accent)] shadow-xs">
        <Inbox className="w-5 h-5" />
      </div>
      <h3 className="mt-3.5 font-display text-sm font-semibold text-[var(--ff-ink)]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-[var(--ff-muted)] leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
