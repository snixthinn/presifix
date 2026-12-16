import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  CheckCheck,
  ClipboardList,
  Command,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Plus,
  PlusCircle,
  Search,
  Settings,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import type { NotificationItem } from '../types';
import { formatRoleLabel } from '../components/ui/Badge';
import { FF_EASE, FF_SPRING, PageTransition } from '../components/ui/MotionPrimitives';
import { PresUnivCrest } from '../components/ui/PresUnivCrest';
import { CommandPalette } from '../components/ui/CommandPalette';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { addToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const notifRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const list = await apiRequest<NotificationItem[]>('/api/notifications');
      setNotifications(list);
    } catch {
      // Quiet fail on background poll
    }
  }, [user]);

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 20000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  if (!user) return <>{children}</>;

  const workspaceName =
    user.role === 'admin'
      ? 'Facilities Administration'
      : user.role === 'maintenance_staff'
        ? 'Maintenance Desk'
        : 'Reporter Portal';

  const navItems: NavItem[] =
    user.role === 'admin'
      ? [
        { to: '/admin', label: 'Operations & Queue', icon: LayoutDashboard },
        { to: '/submit', label: 'New Ticket', icon: PlusCircle },
        { to: '/campus', label: 'Campus & Rooms', icon: MapPin },
        { to: '/admin/manage', label: 'Manage Directory', icon: Settings },
      ]
      : user.role === 'maintenance_staff'
        ? [
          { to: '/maintenance', label: 'Work Orders', icon: Wrench },
          { to: '/campus', label: 'Campus & Rooms', icon: MapPin },
        ]
        : [
          { to: '/reporter', label: 'My Tickets', icon: ClipboardList },
          { to: '/submit', label: 'Submit Request', icon: PlusCircle },
          { to: '/campus', label: 'Campus & Rooms', icon: MapPin },
        ];

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkRead = async (n: NotificationItem) => {
    if (!n.is_read) {
      try {
        await apiRequest(`/api/notifications/${n.id}/read`, { method: 'PATCH' });
        setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      } catch {
        addToast('Failed to update notification', 'error');
      }
    }
    if (n.ticket_id) {
      setNotifOpen(false);
      navigate(`/tickets/${n.ticket_id}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((x) => ({ ...x, is_read: true })));
      addToast('All notifications marked as read', 'success');
    } catch {
      addToast('Could not mark notifications as read', 'error');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const homeRoute =
    user.role === 'admin' ? '/admin' : user.role === 'maintenance_staff' ? '/maintenance' : '/reporter';

  const canQuickSubmit = user.role !== 'maintenance_staff' && location.pathname !== '/submit';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row ff-workspace-bg text-[var(--ff-ink)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[var(--ff-accent)] focus:text-white focus:px-3 focus:py-2 focus:rounded-lg focus:text-sm"
      >
        Skip to content
      </a>

      {/* Desktop Left Presidential Navy Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[254px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen ff-obsidian-panel text-slate-200 border-r border-slate-900 shadow-[4px_0_24px_-12px_rgba(8,21,41,0.35)]">
        <div className="h-[2px] w-full ff-presidential-rule shrink-0" aria-hidden="true" />
        <div className="h-15 px-4 flex items-center gap-3 border-b border-white/[0.08]">
          <Link to={homeRoute} className="group flex items-center gap-2.5 min-w-0">
            <motion.div whileHover={{ scale: 1.06 }} transition={FF_SPRING}>
              <PresUnivCrest className="w-8.5 h-8.5 shrink-0" />
            </motion.div>
            <div className="min-w-0 leading-tight">
              <span className="font-display font-semibold text-[15.5px] text-white tracking-tight block truncate">
                PresiFix
              </span>
              <span className="text-[10.5px] font-mono-code font-medium text-[#e4b653] block truncate">
                President University
              </span>
            </div>
          </Link>
        </div>

        {/* Quick Jump Trigger inside Sidebar */}
        <div className="px-3 pt-4 pb-1">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-xs text-slate-300 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span>Quick jump...</span>
            </span>
            <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white/[0.08] text-[10px] font-mono-code text-slate-300">
              <Command className="w-2.5 h-2.5" />K
            </kbd>
          </button>
        </div>

        <div className="px-4 pt-4 pb-1.5">
          <span className="text-[10px] font-mono-code font-semibold uppercase tracking-[0.13em] text-slate-500">
            {workspaceName}
          </span>
        </div>

        <nav className="flex-1 px-2.5 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors duration-150 ${active ? 'text-white' : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                  }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-nav-active"
                    transition={FF_SPRING}
                    className="absolute inset-0 rounded-lg bg-white/[0.1] border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    aria-hidden="true"
                  />
                )}
                {active && (
                  <motion.span
                    layoutId="sidebar-nav-marker"
                    transition={FF_SPRING}
                    className="relative z-10 w-[3px] h-4 rounded-full bg-[var(--ff-gold-light)] -ml-1 mr-0.5"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`w-4 h-4 relative z-10 shrink-0 transition-transform duration-150 group-hover:scale-105 ${active ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                />
                <span className="relative z-10 truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Campus Telemetry Footer */}
        <div className="mx-3 mb-2.5 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-between text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 ff-pulse-dot text-emerald-400" aria-hidden="true" />
            Jababeka Campus
          </span>
          <span className="font-mono-code text-[10px] text-[#e4b653]">LIVE</span>
        </div>

        {/* User Profile Card */}
        <div className="p-2.5 border-t border-white/[0.08] bg-black/20">
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#16449b] to-[#0f2240] border border-[#e4b653]/30 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                {getInitials(user.full_name)}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user.full_name}</p>
                <p className="text-[11px] text-slate-400 truncate">{formatRoleLabel(user.role)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-400 hover:text-red-300 hover:bg-red-500/15 transition-colors shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14.5 bg-white/85 backdrop-blur-md border-b border-[var(--ff-border)] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--ff-border)] bg-white text-[var(--ff-ink)] hover:bg-[var(--ff-surface-muted)] transition-colors"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <Link to={homeRoute} className="lg:hidden flex items-center gap-2 font-display font-semibold text-sm">
              <PresUnivCrest className="w-6.5 h-6.5" />
              <span>PresiFix</span>
            </Link>

            <div className="hidden lg:flex items-center gap-2 text-xs text-[var(--ff-muted)]">
              <span className="font-medium text-[var(--ff-ink-secondary)]">President University Facilities</span>
              <span className="text-slate-300">/</span>
              <span className="text-[var(--ff-ink)] font-semibold">{workspaceName}</span>
            </div>
          </div>

          <div className="flex items-center gap-2" ref={notifRef}>
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--ff-border)] bg-white text-[var(--ff-ink)]"
              aria-label="Quick search"
            >
              <Search className="w-4 h-4" />
            </button>

            {canQuickSubmit && (
              <Link
                to="/submit"
                className="ff-btn hidden sm:inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-lg bg-[var(--ff-obsidian)] hover:bg-[var(--ff-obsidian-elevated)] text-white text-xs font-semibold shadow-xs"
              >
                <Plus className="w-3.5 h-3.5 text-[#e4b653]" />
                New ticket
              </Link>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={`Notifications (${unreadCount} unread)`}
                aria-expanded={notifOpen}
                className={`ff-btn relative inline-flex items-center gap-1.5 h-8.5 px-3 rounded-lg border text-xs font-semibold min-h-[34px] cursor-pointer ${notifOpen
                    ? 'border-[var(--ff-accent)] bg-[var(--ff-accent-soft)] text-[var(--ff-accent)]'
                    : 'border-[var(--ff-border-strong)] bg-white hover:bg-[var(--ff-surface)] text-[var(--ff-ink)]'
                  }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Activity</span>
                <AnimatePresence>
                  {unreadCount > 0 && (
                    <motion.span
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      transition={FF_SPRING}
                      className="min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--ff-accent)] text-white text-[10px] font-semibold flex items-center justify-center font-mono-code"
                    >
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: FF_EASE }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-[var(--ff-border-strong)] bg-white shadow-[var(--ff-shadow-elevated)] z-40 overflow-hidden"
                  >
                    <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--ff-border)] bg-[var(--ff-surface)]">
                      <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ff-accent)] hover:underline cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[var(--ff-border)]">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-xs text-[var(--ff-muted)]">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((n, idx) => (
                          <motion.button
                            key={n.id}
                            type="button"
                            initial={{ opacity: 0, x: 6 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.16, delay: Math.min(idx, 6) * 0.03 }}
                            onClick={() => handleMarkRead(n)}
                            className={`w-full text-left px-4 py-3 hover:bg-[var(--ff-surface)] transition-colors flex items-start gap-2.5 cursor-pointer ${n.is_read ? 'opacity-65' : 'bg-[var(--ff-accent-soft)]'
                              }`}
                          >
                            <span
                              className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${n.is_read ? 'bg-transparent' : 'bg-[var(--ff-accent)] ff-pulse-dot text-[var(--ff-accent)]'
                                }`}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs text-[var(--ff-ink)] leading-relaxed">{n.message}</p>
                              <p className="mt-1 text-[11px] text-[var(--ff-muted)] font-mono-code">
                                {new Date(n.created_at).toLocaleString()}
                              </p>
                            </div>
                          </motion.button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: FF_EASE }}
              className="lg:hidden overflow-hidden border-b border-slate-800 ff-obsidian-panel text-slate-200 px-4 py-3 space-y-1"
            >
              {navItems.map((item) => {
                const active = location.pathname === item.to;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium min-h-[42px] transition-colors ${active
                        ? 'bg-white/10 text-white'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              <div className="pt-2.5 mt-2 border-t border-white/10 flex items-center justify-between px-3 py-2">
                <div>
                  <p className="text-sm font-medium text-white">{user.full_name}</p>
                  <p className="text-xs text-slate-400">{formatRoleLabel(user.role)}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 bg-white/5 text-xs font-medium text-white min-h-[38px]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main id="main-content" className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <PageTransition key={location.pathname}>{children}</PageTransition>
        </main>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}
