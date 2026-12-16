import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Building2,
  DoorOpen,
  FlaskConical,
  GraduationCap,
  Home,
  Layers,
  Library,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import type { Building, Floor, Room } from '../types';
import { EmptyState, LoadingState } from '../components/ui/States';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';
import { FF_EASE, FF_SPRING, PageHeader, SpotlightCard, StaggerContainer, StaggerItem } from '../components/ui/MotionPrimitives';
import { LazyCampus3DMap } from '../components/campus/LazyCampus3DMap';

interface FloorWithRooms extends Floor {
  rooms: Room[];
}

interface BuildingWithTree extends Building {
  floors: FloorWithRooms[];
}

function classifyRoom(roomName: string | null, roomNumber: string) {
  const hay = `${roomNumber} ${roomName || ''}`.toLowerCase();
  if (hay.includes('auditorium') || hay.includes('convention') || hay.includes('hall') || hay.includes('moot')) {
    return { label: 'Auditorium / Hall', tone: 'bg-amber-50 text-amber-900 border-amber-200/80', icon: Sparkles };
  }
  if (hay.includes('lab') || hay.includes('fablab') || hay.includes('studio') || hay.includes('workshop')) {
    return { label: 'Lab & Studio', tone: 'bg-sky-50 text-sky-900 border-sky-200/80', icon: FlaskConical };
  }
  if (hay.includes('library') || hay.includes('study') || hay.includes('reading') || hay.includes('bi corner') || hay.includes('pod')) {
    return { label: 'Library & Study', tone: 'bg-emerald-50 text-emerald-900 border-emerald-200/80', icon: Library };
  }
  if (hay.includes('sbh') || hay.includes('nbh') || hay.includes('residence') || hay.includes('pantry') || hay.includes('dormitory')) {
    return { label: 'PUSH Housing', tone: 'bg-indigo-50 text-indigo-900 border-indigo-200/80', icon: Home };
  }
  if (hay.includes('classroom') || hay.includes('lecture') || hay.includes('seminar') || hay.includes('discussion')) {
    return { label: 'Classroom', tone: 'bg-blue-50 text-blue-900 border-blue-200/80', icon: GraduationCap };
  }
  return { label: 'Campus Facility', tone: 'bg-slate-100 text-slate-800 border-slate-200', icon: DoorOpen };
}

export function CampusDirectoryPage() {
  const { user } = useAuth();
  const [tree, setTree] = useState<BuildingWithTree[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCode, setSelectedCode] = useState<string>('ALL');

  const canSubmit = user?.role !== 'maintenance_staff';

  useEffect(() => {
    let active = true;
    async function loadAllCampusLocations() {
      setLoading(true);
      setError('');
      try {
        const buildings = await apiRequest<Building[]>('/api/locations/buildings');
        const fullTree = await Promise.all(
          buildings.map(async (b) => {
            const floors = await apiRequest<Floor[]>(`/api/locations/buildings/${b.id}/floors`);
            const floorsWithRooms = await Promise.all(
              floors.map(async (f) => {
                const rooms = await apiRequest<Room[]>(`/api/locations/floors/${f.id}/rooms`);
                return { ...f, rooms };
              })
            );
            return { ...b, floors: floorsWithRooms };
          })
        );
        if (active) setTree(fullTree);
      } catch {
        if (active) setError('Unable to load President University campus directory.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAllCampusLocations();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const totalBuildings = tree.length;
    const totalFloors = tree.reduce((acc, b) => acc + b.floors.length, 0);
    const totalRooms = tree.reduce(
      (acc, b) => acc + b.floors.reduce((fAcc, f) => fAcc + f.rooms.length, 0),
      0
    );
    return { totalBuildings, totalFloors, totalRooms };
  }, [tree]);

  const filteredTree = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tree
      .filter((b) => selectedCode === 'ALL' || (b.code || b.id) === selectedCode)
      .map((b) => {
        if (!q) return b;
        const buildingMatches =
          b.name.toLowerCase().includes(q) ||
          (b.code || '').toLowerCase().includes(q) ||
          (b.description || '').toLowerCase().includes(q);
        if (buildingMatches) return b;

        const matchingFloors = b.floors
          .map((f) => {
            const floorMatches = f.name.toLowerCase().includes(q);
            const matchingRooms = f.rooms.filter(
              (r) =>
                r.room_number.toLowerCase().includes(q) ||
                (r.room_name || '').toLowerCase().includes(q)
            );
            if (floorMatches) return f;
            if (matchingRooms.length > 0) return { ...f, rooms: matchingRooms };
            return null;
          })
          .filter((f): f is FloorWithRooms => f !== null);

        if (matchingFloors.length === 0) return null;
        return { ...b, floors: matchingFloors };
      })
      .filter((b): b is BuildingWithTree => b !== null);
  }, [tree, selectedCode, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="President University · Jababeka Education Park"
        title="Campus buildings, classrooms & facilities"
        description="Complete directory of President University academic buildings, laboratories, libraries, auditoriums, and PUSH student housing. Select any room to report an issue or request a setup."
      />

      {/* Campus Summary KPI Strip */}
      <StaggerContainer className="grid grid-cols-3 gap-3.5">
        <StaggerItem>
          <SpotlightCard hoverLift={false} className="w-full p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                Campus Buildings
              </span>
              <span className="w-7 h-7 rounded-lg bg-[var(--ff-accent-soft)] text-[var(--ff-accent)] flex items-center justify-center">
                <Building2 className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="mt-2 font-display text-2xl sm:text-[28px] font-semibold text-[var(--ff-ink)]">
              <AnimatedNumber value={stats.totalBuildings} />
            </p>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard hoverLift={false} className="w-full p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                Active Floors
              </span>
              <span className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-800 flex items-center justify-center">
                <Layers className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="mt-2 font-display text-2xl sm:text-[28px] font-semibold text-[var(--ff-ink)]">
              <AnimatedNumber value={stats.totalFloors} />
            </p>
          </SpotlightCard>
        </StaggerItem>

        <StaggerItem>
          <SpotlightCard hoverLift={false} spotlightColor="rgba(198, 147, 44, 0.09)" className="w-full p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-muted)]">
                Classes &amp; Rooms
              </span>
              <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center">
                <DoorOpen className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="mt-2 font-display text-2xl sm:text-[28px] font-semibold text-[var(--ff-ink)]">
              <AnimatedNumber value={stats.totalRooms} />
            </p>
          </SpotlightCard>
        </StaggerItem>
      </StaggerContainer>

      {/* Interactive 3D Jababeka Campus Model */}
      <LazyCampus3DMap
        selectedCode={selectedCode}
        onSelectBuilding={(code) => setSelectedCode((prev) => (prev === code ? 'ALL' : code))}
        heightClassName="h-[290px] sm:h-[340px]"
      />

      {/* Search + Building Pill Filter */}
      <div className="rounded-2xl border border-[var(--ff-border)] bg-white p-4 shadow-[var(--ff-shadow-card)] space-y-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--ff-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search President University buildings, classrooms, or labs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search classroom, lab, or facility (e.g. Charles Himawan, FabLab, B202, BI Corner, PUCC, SBH)..."
            className="ff-input h-10.5 pl-10 pr-4 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by campus building">
          <button
            type="button"
            onClick={() => setSelectedCode('ALL')}
            className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${selectedCode === 'ALL'
              ? 'text-white'
              : 'text-[var(--ff-ink-secondary)] bg-[var(--ff-surface)] hover:bg-[var(--ff-surface-muted)] border border-[var(--ff-border)]'
              }`}
          >
            {selectedCode === 'ALL' && (
              <motion.span
                layoutId="campus-building-filter"
                transition={FF_SPRING}
                className="absolute inset-0 rounded-lg bg-[var(--ff-obsidian)]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">All Campus ({tree.length})</span>
          </button>

          {tree.map((b) => {
            const codeKey = b.code || b.id;
            const active = selectedCode === codeKey;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedCode(codeKey)}
                className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${active
                  ? 'text-white'
                  : 'text-[var(--ff-ink-secondary)] bg-[var(--ff-surface)] hover:bg-[var(--ff-surface-muted)] border border-[var(--ff-border)]'
                  }`}
              >
                {active && (
                  <motion.span
                    layoutId="campus-building-filter"
                    transition={FF_SPRING}
                    className="absolute inset-0 rounded-lg bg-[var(--ff-accent)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 font-mono-code">{b.code || b.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Building Directory List */}
      {loading ? (
        <LoadingState label="Loading President University campus directory..." />
      ) : error ? (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900">{error}</div>
      ) : filteredTree.length === 0 ? (
        <EmptyState
          title="No matching rooms or buildings"
          description="Try another search keyword such as A501, FabLab, Library, PUCC, or clear the building filter."
        />
      ) : (
        <div className="space-y-6">
          {filteredTree.map((b, bIdx) => {
            const roomTotal = b.floors.reduce((acc, f) => acc + f.rooms.length, 0);
            return (
              <section
                key={b.id}
                style={{ '--stagger-i': bIdx } as React.CSSProperties}
                className="ff-stagger-item rounded-2xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] overflow-hidden"
              >
                <div className="h-[2.5px] w-full ff-presidential-rule" aria-hidden="true" />
                {/* Building Header */}
                <div className="p-5 sm:p-6 border-b border-[var(--ff-border)] bg-gradient-to-r from-[var(--ff-surface)] to-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {b.code && (
                        <span className="px-2.5 py-0.5 rounded-md bg-[var(--ff-obsidian)] text-[#e2b44f] font-mono-code text-xs font-semibold">
                          {b.code}
                        </span>
                      )}
                      <span className="text-[11px] font-mono-code text-[var(--ff-muted)]">
                        {b.floors.length} Floor(s) · {roomTotal} Room(s)
                      </span>
                    </div>
                    <h2 className="font-display text-lg sm:text-xl font-semibold text-[var(--ff-ink)]">
                      {b.name}
                    </h2>
                    {b.description && (
                      <p className="text-xs sm:text-[13px] text-[var(--ff-ink-secondary)] max-w-3xl leading-relaxed">
                        {b.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Floors & Classrooms */}
                <div className="divide-y divide-[var(--ff-border)]">
                  {b.floors.map((floor) => (
                    <div key={floor.id} className="p-5 sm:p-6 space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-mono-code font-semibold uppercase tracking-wider text-[var(--ff-accent)] flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[var(--ff-gold)]" />
                          {floor.name}
                        </h3>
                        <span className="text-[11px] font-mono-code text-[var(--ff-muted)]">
                          {floor.rooms.length} room(s)
                        </span>
                      </div>

                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {floor.rooms.map((room) => {
                          const cat = classifyRoom(room.room_name, room.room_number);
                          const CatIcon = cat.icon;
                          const queryBase = `buildingId=${encodeURIComponent(b.id)}&floorId=${encodeURIComponent(floor.id)}&roomId=${encodeURIComponent(room.id)}`;
                          return (
                            <motion.div
                              key={room.id}
                              whileHover={{ y: -2 }}
                              transition={{ duration: 0.16, ease: FF_EASE }}
                              className="group rounded-xl border border-[var(--ff-border)] bg-[var(--ff-surface)]/55 hover:bg-white hover:border-[var(--ff-accent)]/40 hover:shadow-[var(--ff-shadow-card)] transition-colors p-3.5 flex flex-col justify-between gap-3"
                            >
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono-code text-xs font-semibold px-2 py-0.5 rounded bg-white border border-[var(--ff-border-strong)] text-[var(--ff-ink)]">
                                    {room.room_number}
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold ${cat.tone}`}
                                  >
                                    <CatIcon className="w-3 h-3" />
                                    {cat.label}
                                  </span>
                                </div>
                                <p className="text-[13px] font-semibold text-[var(--ff-ink)] leading-snug">
                                  {room.room_name || `Room ${room.room_number}`}
                                </p>
                              </div>

                              {canSubmit && (
                                <div className="flex items-center gap-2 pt-2 border-t border-[var(--ff-border)]">
                                  <Link
                                    to={`/submit?type=complaint&${queryBase}`}
                                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--ff-accent-soft)] hover:bg-[var(--ff-accent)] text-[var(--ff-accent)] hover:text-white text-[11px] font-semibold transition-colors"
                                  >
                                    <Plus className="w-3 h-3" />
                                    Report issue
                                  </Link>
                                  <Link
                                    to={`/submit?type=service_request&${queryBase}`}
                                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[var(--ff-surface-muted)] border border-[var(--ff-border)] text-[var(--ff-ink-secondary)] text-[11px] font-semibold transition-colors"
                                  >
                                    <Wrench className="w-3 h-3" />
                                    Setup req
                                  </Link>
                                </div>
                              )}
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
