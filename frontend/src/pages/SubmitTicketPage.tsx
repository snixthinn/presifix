import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Check, FileCheck2, MapPin, Sparkles, UploadCloud, Wrench, X } from 'lucide-react';
import { apiRequest, ApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { Building, Category, Floor, Room, TicketType } from '../types';
import { Button } from '../components/ui/Button';
import { FF_EASE, FF_SPRING, MiniRingGauge, PageHeader } from '../components/ui/MotionPrimitives';

export function SubmitTicketPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const initialType: TicketType =
    searchParams.get('type') === 'service_request' ? 'service_request' : 'complaint';

  const prefillBuildingId = searchParams.get('buildingId') || '';
  const prefillFloorId = searchParams.get('floorId') || '';
  const prefillRoomId = searchParams.get('roomId') || '';
  const prefillAppliedRef = useRef({ floor: false, room: false });

  const [ticketType, setTicketType] = useState<TicketType>(initialType);
  const [categories, setCategories] = useState<Category[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);

  const [buildingId, setBuildingId] = useState(prefillBuildingId);
  const [floorId, setFloorId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [preferredDate, setPreferredDate] = useState('');
  const [quantity, setQuantity] = useState('');
  const [purpose, setPurpose] = useState('');

  const [files, setFiles] = useState<File[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<Building[]>('/api/locations/buildings')
      .then(setBuildings)
      .catch(() => setError('Failed to load campus buildings.'));
  }, []);

  useEffect(() => {
    setCategoryId('');
    apiRequest<Category[]>(`/api/categories?ticket_type=${ticketType}`)
      .then(setCategories)
      .catch(() => setError('Failed to load categories.'));
  }, [ticketType]);

  useEffect(() => {
    setFloorId('');
    setRoomId('');
    setFloors([]);
    setRooms([]);
    if (!buildingId) return;
    apiRequest<Floor[]>(`/api/locations/buildings/${buildingId}/floors`)
      .then((data) => {
        setFloors(data);
        if (
          !prefillAppliedRef.current.floor &&
          prefillFloorId &&
          buildingId === prefillBuildingId &&
          data.some((f) => f.id === prefillFloorId)
        ) {
          prefillAppliedRef.current.floor = true;
          setFloorId(prefillFloorId);
        }
      })
      .catch(() => setError('Failed to load floors for selected building.'));
  }, [buildingId, prefillBuildingId, prefillFloorId]);

  useEffect(() => {
    setRoomId('');
    setRooms([]);
    if (!floorId) return;
    apiRequest<Room[]>(`/api/locations/floors/${floorId}/rooms`)
      .then((data) => {
        setRooms(data);
        if (
          !prefillAppliedRef.current.room &&
          prefillRoomId &&
          floorId === prefillFloorId &&
          data.some((r) => r.id === prefillRoomId)
        ) {
          prefillAppliedRef.current.room = true;
          setRoomId(prefillRoomId);
        }
      })
      .catch(() => setError('Failed to load rooms for selected floor.'));
  }, [floorId, prefillFloorId, prefillRoomId]);

  const appendFiles = (incoming: File[]) => {
    setFiles((prev) => [...prev, ...incoming].slice(0, 5));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    appendFiles(Array.from(e.target.files || []));
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    appendFiles(Array.from(e.dataTransfer.files || []));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('ticket_type', ticketType);
      formData.append('category_id', categoryId);
      formData.append('room_id', roomId);
      formData.append('title', title.trim());
      formData.append('description', description.trim());

      if (ticketType === 'service_request') {
        if (preferredDate) formData.append('preferred_date', preferredDate);
        if (quantity) formData.append('quantity', quantity);
        if (purpose.trim()) formData.append('purpose', purpose.trim());
      }

      for (const f of files) {
        formData.append('attachments', f);
      }

      const created = await apiRequest<{ id: string; ticket_number: string }>('/api/tickets', {
        method: 'POST',
        body: formData,
        isFormData: true,
      });

      addToast(`Ticket ${created.ticket_number} submitted`, 'success');
      navigate(`/tickets/${created.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedBuilding = buildings.find((b) => b.id === buildingId);
  const selectedFloor = floors.find((f) => f.id === floorId);
  const selectedRoom = rooms.find((r) => r.id === roomId);
  const selectedCategory = categories.find((c) => c.id === categoryId);

  const completionSteps = [
    Boolean(buildingId),
    Boolean(floorId),
    Boolean(roomId),
    Boolean(categoryId),
    title.trim().length >= 5 && description.trim().length >= 10,
  ].filter(Boolean).length;
  const readinessPct = Math.round((completionSteps / 5) * 100);

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/reporter"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ff-muted)] hover:text-[var(--ff-ink)] mb-2 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to tickets
        </Link>
        <PageHeader
          eyebrow="President University · New Submission"
          title="Submit facility ticket"
          description="Pinpoint the exact campus building and room so President University Facilities Management can dispatch rapidly."
        />
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Main Intake Sheet */}
        <motion.form
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: FF_EASE }}
          onSubmit={handleSubmit}
          className="lg:col-span-8 rounded-xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] divide-y divide-[var(--ff-border)] overflow-hidden"
        >
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                role="alert"
                className="p-4 bg-red-50/80 border-l-3 border-l-red-600 text-xs text-red-900 font-medium"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Section 1: Spring Type Switcher */}
          <div className="p-5 sm:p-6 space-y-3">
            <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
              1. Submission Type
            </h2>
            <div className="relative grid grid-cols-2 p-1.5 rounded-xl bg-[var(--ff-surface-muted)] border border-[var(--ff-border)]">
              {(
                [
                  {
                    id: 'complaint',
                    title: 'Facility Complaint',
                    desc: 'Malfunctions, leaks, electrical or HVAC faults',
                  },
                  {
                    id: 'service_request',
                    title: 'Service Request',
                    desc: 'Room setups, furniture, event AV installation',
                  },
                ] as const
              ).map((opt) => {
                const active = ticketType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTicketType(opt.id)}
                    className="relative px-4 py-3 text-left min-h-[54px] cursor-pointer rounded-lg"
                  >
                    {active && (
                      <motion.div
                        layoutId="submit-type-pill"
                        transition={FF_SPRING}
                        className="absolute inset-0 rounded-lg bg-white shadow-sm border border-[var(--ff-border)]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 block text-sm font-semibold text-[var(--ff-ink)]">
                      {opt.title}
                    </span>
                    <span className="relative z-10 block text-xs text-[var(--ff-muted)] mt-0.5">
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Location Cascade */}
          <div className="p-5 sm:p-6 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                  2. Campus Location (Building → Floor → Room)
                </h2>
                <Link
                  to="/campus"
                  className="text-[11px] font-semibold text-[var(--ff-accent)] hover:underline"
                >
                  Browse campus directory →
                </Link>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono-code">
                {[buildingId, floorId, roomId].map((val, i) => (
                  <motion.span
                    key={i}
                    animate={{ scale: val ? 1.06 : 1 }}
                    transition={FF_SPRING}
                    className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${val
                      ? 'bg-[var(--ff-accent)] text-white shadow-xs'
                      : 'bg-[var(--ff-surface-muted)] text-[var(--ff-muted)]'
                      }`}
                  >
                    {val ? <Check className="w-3.5 h-3.5" /> : i + 1}
                  </motion.span>
                ))}
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="building-select" className="block text-xs font-semibold mb-1.5">
                  Building *
                </label>
                <select
                  id="building-select"
                  required
                  value={buildingId}
                  onChange={(e) => setBuildingId(e.target.value)}
                  className="ff-input h-10 px-3 text-sm"
                >
                  <option value="">Select building</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.code ? `(${b.code})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="floor-select" className="block text-xs font-semibold mb-1.5">
                  Floor *
                </label>
                <select
                  id="floor-select"
                  required
                  disabled={!buildingId}
                  value={floorId}
                  onChange={(e) => setFloorId(e.target.value)}
                  className="ff-input h-10 px-3 text-sm disabled:bg-[var(--ff-surface-muted)] disabled:text-[var(--ff-muted)]"
                >
                  <option value="">{buildingId ? 'Select floor' : 'Select building first'}</option>
                  {floors.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="room-select" className="block text-xs font-semibold mb-1.5">
                  Room / Area *
                </label>
                <select
                  id="room-select"
                  required
                  disabled={!floorId}
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  className="ff-input h-10 px-3 text-sm disabled:bg-[var(--ff-surface-muted)] disabled:text-[var(--ff-muted)]"
                >
                  <option value="">{floorId ? 'Select room' : 'Select floor first'}</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.room_number} {r.room_name ? `— ${r.room_name}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <AnimatePresence>
              {selectedBuilding && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)] px-3.5 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[var(--ff-ink)]">
                      {selectedBuilding.name}
                      {selectedBuilding.code ? ` (${selectedBuilding.code})` : ''}
                    </p>
                    {selectedBuilding.description && (
                      <p className="text-[11px] text-[var(--ff-muted)]">{selectedBuilding.description}</p>
                    )}
                  </div>
                  {selectedRoom && (
                    <span className="shrink-0 font-mono-code text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white border border-[var(--ff-border-strong)] text-[var(--ff-accent)]">
                      {selectedRoom.room_number}
                      {selectedRoom.room_name ? ` · ${selectedRoom.room_name}` : ''}
                    </span>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Section 3: Issue or Request Details */}
          <div className="p-5 sm:p-6 space-y-4">
            <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
              3. Classification &amp; Description
            </h2>

            <div>
              <label htmlFor="category-select" className="block text-xs font-semibold mb-1.5">
                Category *
              </label>
              <select
                id="category-select"
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="ff-input h-10 px-3 text-sm"
              >
                <option value="">Select applicable category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ticket-title" className="block text-xs font-semibold mb-1.5">
                Subject title *
              </label>
              <input
                id="ticket-title"
                type="text"
                required
                minLength={5}
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  ticketType === 'complaint'
                    ? 'e.g. Ceiling AC leaking over lab bench 4'
                    : 'e.g. Arrange 20 extra chairs for seminar'
                }
                className="ff-input h-10 px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="ticket-desc" className="block text-xs font-semibold mb-1.5">
                Description *
              </label>
              <textarea
                id="ticket-desc"
                required
                minLength={10}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the exact issue, observable symptoms, or room setup requirements..."
                className="ff-input p-3.5 text-sm"
              />
            </div>

            <AnimatePresence>
              {ticketType === 'service_request' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.24, ease: FF_EASE }}
                  className="overflow-hidden"
                >
                  <div className="pt-4 border-t border-[var(--ff-border)] space-y-3">
                    <p className="text-xs font-semibold text-[var(--ff-accent)] flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5" />
                      Service Request Specifications
                    </p>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="req-date" className="block text-xs font-semibold mb-1.5">
                          Preferred service date
                        </label>
                        <input
                          id="req-date"
                          type="date"
                          value={preferredDate}
                          onChange={(e) => setPreferredDate(e.target.value)}
                          className="ff-input h-10 px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="req-qty" className="block text-xs font-semibold mb-1.5">
                          Quantity (if applicable)
                        </label>
                        <input
                          id="req-qty"
                          type="number"
                          min={1}
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          placeholder="e.g. 20"
                          className="ff-input h-10 px-3 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="req-purpose" className="block text-xs font-semibold mb-1.5">
                        Event or academic purpose
                      </label>
                      <input
                        id="req-purpose"
                        type="text"
                        value={purpose}
                        onChange={(e) => setPurpose(e.target.value)}
                        placeholder="e.g. Guest lecture workshop seating arrangement"
                        className="ff-input h-10 px-3.5 text-sm"
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Section 4: Drag-and-Drop Attachments & Submit */}
          <div className="p-5 sm:p-6 space-y-4">
            <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
              4. Supporting Evidence (optional)
            </h2>

            <label
              htmlFor="ticket-files"
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center cursor-pointer transition-all duration-150 ${dragActive
                ? 'border-[var(--ff-accent)] bg-[var(--ff-accent-soft)] scale-[1.01]'
                : 'border-[var(--ff-border-strong)] bg-[var(--ff-surface)] hover:bg-[var(--ff-surface-muted)]/60'
                }`}
            >
              <motion.span
                animate={{ y: dragActive ? -3 : 0 }}
                transition={FF_SPRING}
                className="w-10 h-10 rounded-xl bg-white border border-[var(--ff-border)] shadow-2xs flex items-center justify-center mb-2"
              >
                <UploadCloud
                  className={`w-5 h-5 ${
                    dragActive ? 'text-[var(--ff-accent)]' : 'text-[var(--ff-muted)]'
                  }`}
                />
              </motion.span>
              <span className="text-xs font-semibold text-[var(--ff-ink)]">
                Click or drag files here to attach
              </span>
              <span className="text-[11px] text-[var(--ff-muted)] mt-0.5">
                JPEG, PNG, WEBP, GIF, or PDF · Up to 5 files (5 MB max each)
              </span>
              <input
                id="ticket-files"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            <AnimatePresence>
              {files.length > 0 && (
                <ul className="divide-y divide-[var(--ff-border)] border border-[var(--ff-border)] rounded-xl overflow-hidden">
                  {files.map((f, idx) => (
                    <motion.li
                      key={`${f.name}-${idx}`}
                      layout
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 14 }}
                      transition={{ duration: 0.18 }}
                      className="flex items-center justify-between px-3.5 py-2.5 text-xs bg-[var(--ff-surface)]"
                    >
                      <span className="truncate pr-3 font-medium inline-flex items-center gap-2">
                        <FileCheck2 className="w-3.5 h-3.5 text-[var(--ff-accent)] shrink-0" />
                        <span className="truncate">{f.name}</span>
                        <span className="font-mono-code text-[var(--ff-muted)] shrink-0">
                          ({Math.round(f.size / 1024)} KB)
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remove ${f.name}`}
                        className="text-[var(--ff-muted)] hover:text-red-700 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </motion.li>
                  ))}
                </ul>
              )}
            </AnimatePresence>

            <div className="pt-2 flex flex-wrap justify-end gap-2.5">
              <Link to="/reporter">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" variant="primary" loading={submitting}>
                Submit {ticketType === 'complaint' ? 'complaint' : 'service request'}
              </Button>
            </div>
          </div>
        </motion.form>

        {/* Right Sticky Live PresiFix Ticket Pass */}
        <motion.aside
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, delay: 0.08, ease: FF_EASE }}
          className="lg:col-span-4 rounded-xl border border-[var(--ff-border-strong)] bg-white shadow-[var(--ff-shadow-elevated)] divide-y divide-[var(--ff-border)] lg:sticky lg:top-20 overflow-hidden"
        >
          <div className="px-4 py-3 ff-obsidian-panel text-white flex items-center justify-between">
            <h2 className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#e4b653]" />
              Live Ticket Pass
            </h2>
            <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-white/10 text-[#e4b653]">
              FAC-2026-NEW
            </span>
          </div>

          <div className="px-4 py-3 bg-[var(--ff-surface)] flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-[11px] font-semibold text-[var(--ff-ink)] block">Form readiness</span>
              <span className="text-[11px] font-mono-code text-[var(--ff-muted)]">
                {completionSteps} of 5 sections complete
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-code text-xs font-semibold text-[var(--ff-accent)]">
                {readinessPct}%
              </span>
              <MiniRingGauge percent={readinessPct} color="#16449b" size={38} />
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-3.5 text-xs">
            <div>
              <span className="text-[10.5px] font-mono-code uppercase tracking-wider text-[var(--ff-muted)] font-semibold block">
                {ticketType === 'complaint' ? 'Facility Complaint' : 'Service Request'} ·{' '}
                {selectedCategory?.name || 'Uncategorized'}
              </span>
              <p className="mt-1 font-display text-[15px] font-semibold text-[var(--ff-ink)] leading-snug">
                {title.trim() || 'Your ticket title will appear here'}
              </p>
            </div>

            <div className="pt-3 border-t border-[var(--ff-border)] space-y-1.5">
              <span className="text-[var(--ff-muted)] flex items-center gap-1.5 font-medium">
                <MapPin className="w-3.5 h-3.5 text-[var(--ff-accent)]" />
                Target Room
              </span>
              {selectedBuilding ? (
                <div className="space-y-0.5">
                  <p className="font-semibold text-[var(--ff-ink)]">
                    {selectedBuilding.name}
                    {selectedFloor ? ` · ${selectedFloor.name}` : ''}
                  </p>
                  {selectedRoom && (
                    <p className="text-[11px] font-mono-code text-[var(--ff-accent)] font-semibold">
                      {selectedRoom.room_number}
                      {selectedRoom.room_name ? ` — ${selectedRoom.room_name}` : ''}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[var(--ff-muted)]">Select building, floor, and room</p>
              )}
            </div>

            {files.length > 0 && (
              <div className="pt-3 border-t border-[var(--ff-border)] flex justify-between">
                <span className="text-[var(--ff-muted)]">Attachments</span>
                <span className="font-mono-code font-semibold text-[var(--ff-accent)]">{files.length} file(s)</span>
              </div>
            )}
          </div>

          <div className="p-4 space-y-2 text-xs text-[var(--ff-muted)] bg-[var(--ff-surface)]/70">
            <p className="font-semibold text-[var(--ff-ink)]">Processing lifecycle</p>
            <ol className="space-y-1.5 list-decimal list-inside">
              <li>Unique <span className="font-mono-code">FAC</span> ticket number generated.</li>
              <li>Facilities Admin assigns priority &amp; technician.</li>
              <li>Real-time activity notifications sent to your inbox.</li>
            </ol>
          </div>
        </motion.aside>
      </div>
    </div>
  );
}
