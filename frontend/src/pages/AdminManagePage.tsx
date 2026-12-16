import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Building2, FolderKanban, History, Plus, Users } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { apiRequest, ApiError } from '../services/api';
import type { AuditLogEntry, Building, Category, Floor, Room, User } from '../types';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { AccountStatusBadge, formatRoleLabel } from '../components/ui/Badge';
import { LoadingState } from '../components/ui/States';
import { FF_EASE, FF_SPRING, PageHeader } from '../components/ui/MotionPrimitives';

type ManageTab = 'users' | 'locations' | 'categories' | 'audit';

export function AdminManagePage() {
  const { addToast } = useToast();
  const [tab, setTab] = useState<ManageTab>('users');

  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState('');
  const [floors, setFloors] = useState<Floor[]>([]);
  const [selectedFloorId, setSelectedFloorId] = useState('');
  const [rooms, setRooms] = useState<Room[]>([]);

  const [newBuildingName, setNewBuildingName] = useState('');
  const [newBuildingCode, setNewBuildingCode] = useState('');
  const [newBuildingDesc, setNewBuildingDesc] = useState('');
  const [newFloorName, setNewFloorName] = useState('');
  const [newFloorNumber, setNewFloorNumber] = useState('1');
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newRoomName, setNewRoomName] = useState('');

  const [categories, setCategories] = useState<Category[]>([]);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<'complaint' | 'service_request' | 'both'>('both');
  const [catDesc, setCatDesc] = useState('');

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const data = await apiRequest<User[]>('/api/admin/users');
      setUsers(data);
    } catch {
      addToast('Failed to load users', 'error');
    } finally {
      setLoadingUsers(false);
    }
  }, [addToast]);

  const loadBuildings = useCallback(async () => {
    try {
      const data = await apiRequest<Building[]>('/api/locations/buildings?include_inactive=true');
      setBuildings(data);
    } catch {
      addToast('Failed to load buildings', 'error');
    }
  }, [addToast]);

  const loadFloors = useCallback(async (bId: string) => {
    if (!bId) {
      setFloors([]);
      return;
    }
    const data = await apiRequest<Floor[]>(`/api/locations/buildings/${bId}/floors?include_inactive=true`);
    setFloors(data);
  }, []);

  const loadRooms = useCallback(async (fId: string) => {
    if (!fId) {
      setRooms([]);
      return;
    }
    const data = await apiRequest<Room[]>(`/api/locations/floors/${fId}/rooms?include_inactive=true`);
    setRooms(data);
  }, []);

  const loadCategories = useCallback(async () => {
    try {
      const data = await apiRequest<Category[]>('/api/categories?include_inactive=true');
      setCategories(data);
    } catch {
      addToast('Failed to load categories', 'error');
    }
  }, [addToast]);

  const loadAuditLogs = useCallback(async () => {
    try {
      const data = await apiRequest<AuditLogEntry[]>('/api/admin/audit-logs?limit=100');
      setAuditLogs(data);
    } catch {
      addToast('Failed to load audit logs', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    if (tab === 'users') loadUsers();
    if (tab === 'locations') loadBuildings();
    if (tab === 'categories') loadCategories();
    if (tab === 'audit') loadAuditLogs();
  }, [tab, loadUsers, loadBuildings, loadCategories, loadAuditLogs]);

  useEffect(() => {
    setSelectedFloorId('');
    setRooms([]);
    if (selectedBuildingId) loadFloors(selectedBuildingId);
  }, [selectedBuildingId, loadFloors]);

  useEffect(() => {
    if (selectedFloorId) loadRooms(selectedFloorId);
  }, [selectedFloorId, loadRooms]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest('/api/admin/users/maintenance-staff', {
        method: 'POST',
        body: { full_name: staffName, email: staffEmail, password: staffPassword },
      });
      addToast('Maintenance staff account created', 'success');
      setStaffModalOpen(false);
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
      await loadUsers();
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Failed to create staff account', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleUserStatusChange = async (userId: string, status: 'active' | 'suspended' | 'deactivated') => {
    try {
      await apiRequest(`/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        body: { account_status: status },
      });
      addToast(`User status updated to ${status}`, 'success');
      await loadUsers();
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Failed to update status', 'error');
    }
  };

  const handleAddBuilding = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/locations/buildings', {
        method: 'POST',
        body: {
          name: newBuildingName,
          code: newBuildingCode || undefined,
          description: newBuildingDesc || undefined,
        },
      });
      setNewBuildingName('');
      setNewBuildingCode('');
      setNewBuildingDesc('');
      addToast('Building created', 'success');
      await loadBuildings();
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Failed to create building', 'error');
    }
  };

  const handleToggleBuilding = async (b: Building) => {
    try {
      await apiRequest(`/api/locations/buildings/${b.id}`, {
        method: 'PATCH',
        body: { is_active: !b.is_active },
      });
      await loadBuildings();
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Failed to update building', 'error');
    }
  };

  const handleAddFloor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBuildingId) return;
    try {
      await apiRequest('/api/locations/floors', {
        method: 'POST',
        body: {
          building_id: selectedBuildingId,
          name: newFloorName,
          floor_number: Number(newFloorNumber),
        },
      });
      setNewFloorName('');
      addToast('Floor added', 'success');
      await loadFloors(selectedBuildingId);
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Failed to add floor', 'error');
    }
  };

  const handleToggleFloor = async (f: Floor) => {
    try {
      await apiRequest(`/api/locations/floors/${f.id}`, {
        method: 'PATCH',
        body: { is_active: !f.is_active },
      });
      await loadFloors(selectedBuildingId);
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Failed to update floor', 'error');
    }
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFloorId) return;
    try {
      await apiRequest('/api/locations/rooms', {
        method: 'POST',
        body: {
          floor_id: selectedFloorId,
          room_number: newRoomNumber,
          room_name: newRoomName || undefined,
        },
      });
      setNewRoomNumber('');
      setNewRoomName('');
      addToast('Room added', 'success');
      await loadRooms(selectedFloorId);
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Failed to add room', 'error');
    }
  };

  const handleToggleRoom = async (r: Room) => {
    try {
      await apiRequest(`/api/locations/rooms/${r.id}`, {
        method: 'PATCH',
        body: { is_active: !r.is_active },
      });
      await loadRooms(selectedFloorId);
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Failed to update room', 'error');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/categories', {
        method: 'POST',
        body: { name: catName, applicable_type: catType, description: catDesc || undefined },
      });
      setCatName('');
      setCatDesc('');
      addToast('Category created', 'success');
      await loadCategories();
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Failed to create category', 'error');
    }
  };

  const handleToggleCategory = async (c: Category) => {
    try {
      await apiRequest(`/api/categories/${c.id}`, {
        method: 'PATCH',
        body: { is_active: !c.is_active },
      });
      await loadCategories();
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : 'Failed to update category', 'error');
    }
  };

  const tabs: Array<{ id: ManageTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'users', label: 'Users & Staff', icon: Users },
    { id: 'locations', label: 'Campus Locations', icon: Building2 },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'audit', label: 'Audit Logs', icon: History },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="President University · Directory & Governance"
        title="Campus directory"
        description="Manage President University user access, campus buildings and rooms, ticket categories, and traceable audit events."
      />

      {/* Spring Pill Tab Bar */}
      <div
        className="inline-flex flex-wrap gap-1 p-1.5 rounded-xl bg-white border border-[var(--ff-border)] shadow-2xs"
        role="tablist"
      >
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                active ? 'text-white' : 'text-[var(--ff-muted)] hover:text-[var(--ff-ink)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="manage-tab-pill"
                  transition={FF_SPRING}
                  className="absolute inset-0 rounded-lg bg-[var(--ff-obsidian)] shadow-xs"
                  aria-hidden="true"
                />
              )}
              <Icon className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* TAB 1: USERS */}
        {tab === 'users' && (
          <motion.div
            key="tab-users"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: FF_EASE }}
            className="rounded-2xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] overflow-hidden"
          >
            <div className="px-4 py-3.5 border-b border-[var(--ff-border)] bg-[var(--ff-surface)] flex items-center justify-between gap-3">
              <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                System Accounts ({users.length})
              </h2>
              <Button size="sm" onClick={() => setStaffModalOpen(true)}>
                <Plus className="w-3.5 h-3.5" />
                Add maintenance staff
              </Button>
            </div>

            {loadingUsers ? (
              <LoadingState label="Loading accounts..." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--ff-border)] text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Account Status</th>
                      <th className="py-3 px-4 text-right">Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ff-border)]">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-[var(--ff-accent-soft)]/30 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-semibold text-sm text-[var(--ff-ink)] block">{u.full_name}</span>
                          <span className="text-[11px] text-[var(--ff-muted)] font-mono-code">{u.email}</span>
                        </td>
                        <td className="py-3 px-4 font-medium">{formatRoleLabel(u.role)}</td>
                        <td className="py-3 px-4">
                          <AccountStatusBadge status={u.account_status} />
                        </td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          {u.account_status !== 'active' && u.account_status !== 'pending' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUserStatusChange(u.id, 'active')}
                            >
                              Activate
                            </Button>
                          )}
                          {u.account_status === 'active' && u.role !== 'admin' && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleUserStatusChange(u.id, 'suspended')}
                              >
                                Suspend
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => handleUserStatusChange(u.id, 'deactivated')}
                              >
                                Deactivate
                              </Button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 2: 3-Pane Hierarchical Location Directory */}
        {tab === 'locations' && (
          <motion.div
            key="tab-locations"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: FF_EASE }}
            className="rounded-2xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] grid lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[var(--ff-border)] overflow-hidden"
          >
            {/* Pane 1: Buildings */}
            <div className="p-4 sm:p-5 space-y-3.5">
              <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                1. Buildings
              </h2>
              <form onSubmit={handleAddBuilding} className="space-y-2">
                <input
                  type="text"
                  required
                  value={newBuildingName}
                  onChange={(e) => setNewBuildingName(e.target.value)}
                  placeholder="Building name (e.g. Building C)"
                  className="ff-input h-9 px-3 text-xs"
                />
                <input
                  type="text"
                  value={newBuildingDesc}
                  onChange={(e) => setNewBuildingDesc(e.target.value)}
                  placeholder="Description (faculties, labs, auditoriums...)"
                  className="ff-input h-9 px-3 text-xs"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newBuildingCode}
                    onChange={(e) => setNewBuildingCode(e.target.value)}
                    placeholder="Code (e.g. PU-C)"
                    className="ff-input flex-1 h-9 px-3 text-xs font-mono-code"
                  />
                  <Button type="submit" size="sm">
                    Add
                  </Button>
                </div>
              </form>
              <ul className="divide-y divide-[var(--ff-border)] text-xs">
                {buildings.map((b) => (
                  <li
                    key={b.id}
                    className={`py-2.5 px-2.5 rounded-lg my-0.5 flex items-start justify-between gap-2 transition-colors ${
                      selectedBuildingId === b.id ? 'bg-[var(--ff-accent-soft)]' : 'hover:bg-[var(--ff-surface)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedBuildingId(b.id)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span className="font-semibold block truncate">
                        {b.name}{' '}
                        {b.code && <span className="font-mono-code text-[var(--ff-muted)]">({b.code})</span>}
                      </span>
                      {b.description && (
                        <span className="text-[11px] text-[var(--ff-muted)] line-clamp-2 mt-0.5 block">
                          {b.description}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleBuilding(b)}
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border cursor-pointer ${
                        b.is_active
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-neutral-300 bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {b.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Pane 2: Floors */}
            <div className="p-4 sm:p-5 space-y-3.5">
              <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                2. Floors
              </h2>
              {!selectedBuildingId ? (
                <p className="text-xs text-[var(--ff-muted)] py-4">Select a building to inspect its floors.</p>
              ) : (
                <>
                  <form onSubmit={handleAddFloor} className="space-y-2">
                    <input
                      type="text"
                      required
                      value={newFloorName}
                      onChange={(e) => setNewFloorName(e.target.value)}
                      placeholder="Floor name (e.g. Floor 3)"
                      className="ff-input h-9 px-3 text-xs"
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        required
                        value={newFloorNumber}
                        onChange={(e) => setNewFloorNumber(e.target.value)}
                        placeholder="Floor #"
                        className="ff-input flex-1 h-9 px-3 text-xs font-mono-code"
                      />
                      <Button type="submit" size="sm">
                        Add
                      </Button>
                    </div>
                  </form>
                  <ul className="divide-y divide-[var(--ff-border)] text-xs">
                    {floors.map((f) => (
                      <li
                        key={f.id}
                        className={`py-2 px-2.5 rounded-lg my-0.5 flex items-center justify-between gap-2 transition-colors ${
                          selectedFloorId === f.id ? 'bg-[var(--ff-accent-soft)]' : 'hover:bg-[var(--ff-surface)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedFloorId(f.id)}
                          className="text-left font-semibold flex-1 truncate cursor-pointer"
                        >
                          {f.name} <span className="font-mono-code text-[var(--ff-muted)]">#{f.floor_number}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFloor(f)}
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border cursor-pointer ${
                            f.is_active
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-neutral-300 bg-neutral-100 text-neutral-600'
                          }`}
                        >
                          {f.is_active ? 'Active' : 'Inactive'}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            {/* Pane 3: Rooms */}
            <div className="p-4 sm:p-5 space-y-3.5">
              <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                3. Rooms &amp; Shared Areas
              </h2>
              {!selectedFloorId ? (
                <p className="text-xs text-[var(--ff-muted)] py-4">Select a floor to inspect its rooms.</p>
              ) : (
                <>
                  <form onSubmit={handleAddRoom} className="space-y-2">
                    <input
                      type="text"
                      required
                      value={newRoomNumber}
                      onChange={(e) => setNewRoomNumber(e.target.value)}
                      placeholder="Room number (e.g. 301)"
                      className="ff-input h-9 px-3 text-xs font-mono-code"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newRoomName}
                        onChange={(e) => setNewRoomName(e.target.value)}
                        placeholder="Display name"
                        className="ff-input flex-1 h-9 px-3 text-xs"
                      />
                      <Button type="submit" size="sm">
                        Add
                      </Button>
                    </div>
                  </form>
                  <ul className="divide-y divide-[var(--ff-border)] text-xs">
                    {rooms.map((r) => (
                      <li key={r.id} className="py-2 px-2.5 flex items-center justify-between gap-2">
                        <span className="truncate">
                          <strong className="font-mono-code">{r.room_number}</strong>{' '}
                          {r.room_name ? `— ${r.room_name}` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleRoom(r)}
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border cursor-pointer ${
                            r.is_active
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-neutral-300 bg-neutral-100 text-neutral-600'
                          }`}
                        >
                          {r.is_active ? 'Active' : 'Inactive'}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </motion.div>
        )}

        {/* TAB 3: CATEGORIES */}
        {tab === 'categories' && (
          <motion.div
            key="tab-categories"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: FF_EASE }}
            className="grid lg:grid-cols-12 gap-5 items-start"
          >
            <form
              onSubmit={handleAddCategory}
              className="lg:col-span-4 rounded-2xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] p-5 space-y-3.5"
            >
              <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                Add Category
              </h2>
              <div>
                <label htmlFor="cat-name" className="block text-xs font-semibold mb-1.5">
                  Category name *
                </label>
                <input
                  id="cat-name"
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Network & Wi-Fi"
                  className="ff-input h-9.5 px-3 text-xs"
                />
              </div>
              <div>
                <label htmlFor="cat-type" className="block text-xs font-semibold mb-1.5">
                  Applicable type *
                </label>
                <select
                  id="cat-type"
                  value={catType}
                  onChange={(e) => setCatType(e.target.value as 'complaint' | 'service_request' | 'both')}
                  className="ff-input h-9.5 px-3 text-xs"
                >
                  <option value="both">Both</option>
                  <option value="complaint">Complaint only</option>
                  <option value="service_request">Service Request only</option>
                </select>
              </div>
              <div>
                <label htmlFor="cat-desc" className="block text-xs font-semibold mb-1.5">
                  Description
                </label>
                <input
                  id="cat-desc"
                  type="text"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  className="ff-input h-9.5 px-3 text-xs"
                />
              </div>
              <Button type="submit" size="sm" className="w-full">
                Create category
              </Button>
            </form>

            <div className="lg:col-span-8 rounded-2xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--ff-border)] bg-[var(--ff-surface)] text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Applicable Type</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ff-border)]">
                  {categories.map((c) => (
                    <tr key={c.id} className="hover:bg-[var(--ff-surface)] transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-semibold text-sm block">{c.name}</span>
                        {c.description && <span className="text-[11px] text-[var(--ff-muted)]">{c.description}</span>}
                      </td>
                      <td className="py-3 px-4 capitalize font-medium">{c.applicable_type.replace('_', ' ')}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleCategory(c)}
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-md border cursor-pointer ${
                            c.is_active
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-neutral-300 bg-neutral-100 text-neutral-600'
                          }`}
                        >
                          {c.is_active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* TAB 4: AUDIT LOGS */}
        {tab === 'audit' && (
          <motion.div
            key="tab-audit"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: FF_EASE }}
            className="rounded-2xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] overflow-hidden"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--ff-border)] bg-[var(--ff-surface)] text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Entity</th>
                    <th className="py-3 px-4">Metadata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ff-border)]">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[var(--ff-surface)] transition-colors">
                      <td className="py-2.5 px-4 whitespace-nowrap font-mono-code text-[11px] text-[var(--ff-muted)]">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="font-semibold block">{log.actor_name || 'System'}</span>
                        <span className="text-[11px] text-[var(--ff-muted)]">
                          {log.actor_role ? formatRoleLabel(log.actor_role) : ''}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono-code text-[11px] font-semibold text-[var(--ff-accent)]">
                        {log.action}
                      </td>
                      <td className="py-2.5 px-4 capitalize font-medium">{log.entity_type}</td>
                      <td className="py-2.5 px-4 font-mono-code text-[11px] text-[var(--ff-muted)] max-w-md truncate">
                        {log.details ? JSON.stringify(log.details) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Maintenance Staff Modal */}
      <Modal
        open={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
        title="Create maintenance staff account"
        subtitle="Provision an active technician account for facility ticket assignments."
      >
        <form onSubmit={handleCreateStaff} className="space-y-4">
          <div>
            <label htmlFor="staff-name" className="block text-xs font-semibold mb-1.5">
              Full name *
            </label>
            <input
              id="staff-name"
              type="text"
              required
              minLength={2}
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="ff-input h-10 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="staff-email" className="block text-xs font-semibold mb-1.5">
              Staff email *
            </label>
            <input
              id="staff-email"
              type="email"
              required
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              placeholder="tech@president.ac.id"
              className="ff-input h-10 px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="staff-pass" className="block text-xs font-semibold mb-1.5">
              Initial password (min 8 chars) *
            </label>
            <input
              id="staff-pass"
              type="password"
              required
              minLength={8}
              value={staffPassword}
              onChange={(e) => setStaffPassword(e.target.value)}
              className="ff-input h-10 px-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setStaffModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Create account
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
