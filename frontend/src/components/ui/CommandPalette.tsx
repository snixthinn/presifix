import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Building2,
  ClipboardList,
  CornerDownLeft,
  LayoutDashboard,
  MapPin,
  PlusCircle,
  Search,
  Settings,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import type { Building } from '../../types';
import { FF_EASE } from './MotionPrimitives';

interface CommandItem {
  id: string;
  label: string;
  hint: string;
  group: 'Navigation' | 'Quick Action' | 'Campus Buildings';
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open || !user) return;
    setQuery('');
    setActiveIndex(0);
    apiRequest<Building[]>('/api/locations/buildings')
      .then(setBuildings)
      .catch(() => {});
  }, [open, user]);

  const items = useMemo<CommandItem[]>(() => {
    if (!user) return [];
    const base: CommandItem[] = [];

    if (user.role === 'admin') {
      base.push(
        { id: 'nav-admin', label: 'Operations & Analytics', hint: '/admin', group: 'Navigation', to: '/admin', icon: LayoutDashboard },
        { id: 'nav-manage', label: 'Manage Campus Directory', hint: '/admin/manage', group: 'Navigation', to: '/admin/manage', icon: Settings }
      );
    } else if (user.role === 'maintenance_staff') {
      base.push({
        id: 'nav-maint',
        label: 'Assigned Work Orders',
        hint: '/maintenance',
        group: 'Navigation',
        to: '/maintenance',
        icon: Wrench,
      });
    } else {
      base.push({
        id: 'nav-rep',
        label: 'My Facility Tickets',
        hint: '/reporter',
        group: 'Navigation',
        to: '/reporter',
        icon: ClipboardList,
      });
    }

    base.push({
      id: 'nav-campus',
      label: 'Campus Buildings & Rooms Explorer',
      hint: '/campus',
      group: 'Navigation',
      to: '/campus',
      icon: MapPin,
    });

    if (user.role !== 'maintenance_staff') {
      base.push(
        {
          id: 'act-complaint',
          label: 'Report a Facility Complaint',
          hint: 'New complaint',
          group: 'Quick Action',
          to: '/submit?type=complaint',
          icon: PlusCircle,
        },
        {
          id: 'act-service',
          label: 'Request a Room Setup / Service',
          hint: 'Service request',
          group: 'Quick Action',
          to: '/submit?type=service_request',
          icon: Wrench,
        }
      );
    }

    for (const b of buildings) {
      base.push({
        id: `bld-${b.id}`,
        label: b.name,
        hint: b.code || 'Building',
        group: 'Campus Buildings',
        to: user.role === 'maintenance_staff' ? '/campus' : `/submit?buildingId=${encodeURIComponent(b.id)}`,
        icon: Building2,
      });
    }

    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.hint.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q)
    );
  }, [user, buildings, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        navigate(items[activeIndex].to);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, activeIndex, navigate, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[60] flex items-start justify-center pt-[12vh] bg-[#081529]/55 backdrop-blur-[5px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Quick command palette"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: FF_EASE }}
            className="w-full max-w-xl rounded-2xl border border-[var(--ff-border-strong)] bg-white shadow-[0_28px_70px_-18px_rgba(8,21,41,0.45)] overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--ff-border)] bg-[var(--ff-surface)]">
              <Search className="w-4 h-4 text-[var(--ff-accent)] shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to workspace, campus building, or action..."
                className="flex-1 bg-transparent text-sm text-[var(--ff-ink)] placeholder:text-[var(--ff-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick jump"
                className="p-1 rounded-md text-[var(--ff-muted)] hover:text-[var(--ff-ink)] hover:bg-[var(--ff-surface-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[340px] overflow-y-auto p-2 space-y-1">
              {items.length === 0 ? (
                <p className="py-10 text-center text-xs text-[var(--ff-muted)]">
                  No matching destinations or campus buildings.
                </p>
              ) : (
                items.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        navigate(item.to);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--ff-accent-soft)] text-[var(--ff-ink)]'
                          : 'text-[var(--ff-ink-secondary)] hover:bg-[var(--ff-surface)]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-[var(--ff-accent)] text-white'
                              : 'bg-[var(--ff-surface-muted)] text-[var(--ff-muted)]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="min-w-0">
                          <span className="font-semibold block truncate text-[13px]">{item.label}</span>
                          <span className="text-[10.5px] font-mono-code text-[var(--ff-muted)]">
                            {item.group}
                          </span>
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] text-[var(--ff-muted)] shrink-0">
                        {item.hint}
                        {active && <CornerDownLeft className="w-3 h-3 text-[var(--ff-accent)]" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-4 py-2 border-t border-[var(--ff-border)] bg-[var(--ff-surface)] flex items-center justify-between text-[11px] text-[var(--ff-muted)] font-mono-code">
              <span>↑↓ Navigate · ↵ Open · Esc Close</span>
              <span>PresiFix Command</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
