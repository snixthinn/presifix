import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  GraduationCap,
  MapPin,
  Pause,
  Play,
  Shield,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../services/api';
import { Button } from '../components/ui/Button';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';
import {
  FF_EASE,
  FF_SPRING,
  SignalConnector,
  SpotlightCard,
  StaggerContainer,
  StaggerItem,
} from '../components/ui/MotionPrimitives';
import { PresUnivCrest } from '../components/ui/PresUnivCrest';
import { LazyCampus3DMap } from '../components/campus/LazyCampus3DMap';

type AuthTab = 'login' | 'register' | 'verify';
type PreviewMode = 'reporter' | 'admin' | 'staff';

const DEMO_ACCOUNTS = [
  {
    label: 'Student',
    email: 'rafi.pratama@student.president.ac.id',
    password: 'Student123!',
    icon: GraduationCap,
  },
  {
    label: 'Lecturer',
    email: 'maya.hartono@president.ac.id',
    password: 'Lecturer123!',
    icon: ClipboardCheck,
  },
  {
    label: 'Maintenance',
    email: 'budi.santoso@president.ac.id',
    password: 'Staff123!',
    icon: Wrench,
  },
  {
    label: 'Facilities Admin',
    email: 'facilities.admin@president.ac.id',
    password: 'Admin123!',
    icon: Shield,
  },
];

const CAMPUS_DIRECTORY_PREVIEW = [
  {
    code: 'PU-A',
    name: 'Building A — Main Campus & Rectorate',
    floors: '5 Floors · 19 Rooms',
    summary: 'Rectorate, Faculty of Business & Humanities, Admissions, Clinic & Charles Himawan Auditorium (Floor 5).',
    highlights: ['A101 Main Lobby', 'A201–A208 Classrooms', 'A303 Accounting Lab', 'A401 Rectorate', 'A501 Charles Himawan Auditorium'],
  },
  {
    code: 'ENG',
    name: 'Building B — Engineering & Computing',
    floors: '3 Floors · 14 Rooms',
    summary: 'School of Computer Science, Engineering & Design, FabLab Jababeka, Robotics, AI & VCD Studios.',
    highlights: ['B101 Lecture Theater', '102 FabLab Jababeka', '201 Embedded & Robotics Lab', 'B202 Software Eng Lab', 'B301 VCD Studio'],
  },
  {
    code: 'LIB',
    name: 'Adam Kurniawan Library',
    floors: '3 Floors · 7 Zones',
    summary: 'Central library, Bank Indonesia (BI) Corner, silent study wings, discussion pods & thesis archive.',
    highlights: ['L101 Main Reading Hall', 'L102 BI Corner', 'L104 Quiet Study Hall', 'L202–L203 Discussion Pods', 'L302 Research Suite'],
  },
  {
    code: 'SCI',
    name: 'Science & Innovation Wing',
    floors: '1 Floor · 3 Labs',
    summary: 'Science auditorium, analytical chemistry, water quality, and environmental engineering labs.',
    highlights: ['S105 Science Auditorium', 'S110 Analytical Chemistry Lab', 'S112 Environmental Eng Lab'],
  },
  {
    code: 'PUCC',
    name: 'President University Convention Center',
    floors: '2 Floors · 5 Halls',
    summary: 'Two-story Jababeka convention venue for graduations, career expos, and international conferences.',
    highlights: ['PUCC-MAIN Plenary Hall', 'PUCC-EXPO Concourse', 'PUCC-AV Broadcast Control', 'PUCC-MEZZ Mezzanine', 'PUCC-VIP Lounge'],
  },
  {
    code: 'SBH',
    name: 'PUSH — Student Boarding House (SBH)',
    floors: '2 Floors · 5 Zones',
    summary: 'Primary residential student dormitory with 24/7 security post, study halls, and wing pantries.',
    highlights: ['SBH-LOBBY Front Desk', 'SBH-STUDY Co-working Hall', 'SBH-108 Wing A Pantry', 'SBH-201 Wing B Corridor'],
  },
  {
    code: 'NBH',
    name: 'PUSH — New Beverly Hills Dormitory',
    floors: '2 Floors · 3 Zones',
    summary: 'International & upper-year residential housing with parcel lockers, lounge, and quiet study pods.',
    highlights: ['NBH-LOBBY Parcel Center', 'NBH-102 Social Lounge', 'NBH-201 Quiet Study Pod'],
  },
  {
    code: 'SPT',
    name: 'Sports, Student Life & Canteen Hub',
    floors: '1 Floor · 5 Facilities',
    summary: 'Indoor basketball/badminton arena, fitness center, swimming pool, main canteen, and Musholla.',
    highlights: ['SPT-COURT Indoor Arena', 'SPT-GYM Fitness Center', 'SPT-POOL Swimming Pool', 'SPT-CANTEEN Canteen', 'SPT-MOSQUE Musholla'],
  },
];

interface PreviewTicket {
  id: string;
  title: string;
  location: string;
  priority: 'Critical' | 'High' | 'Medium';
  priorityColor: string;
  priorityBg: string;
  status: string;
  dotColor: string;
  pulse?: boolean;
  assignee: string;
  stage: number; // 1..5
  note: string;
}

const PREVIEW_DATA: Record<PreviewMode, PreviewTicket[]> = {
  reporter: [
    {
      id: 'FAC-2026-000004',
      title: 'Flickering ceiling ballast near reading wing',
      location: 'Adam Kurniawan Library · F1 · L101',
      priority: 'Critical',
      priorityColor: 'bg-red-600',
      priorityBg: 'bg-red-50 text-red-700 border-red-200',
      status: 'Assigned',
      dotColor: 'bg-sky-600',
      assignee: 'Budi Santoso',
      stage: 3,
      note: 'Escalated for electrical safety check; technician dispatched.',
    },
    {
      id: 'FAC-2026-000001',
      title: 'AC unit leaking condensation over lab bench 4',
      location: 'Building B · Computing & Eng · F2 · B203',
      priority: 'High',
      priorityColor: 'bg-amber-500',
      priorityBg: 'bg-amber-50 text-amber-800 border-amber-200',
      status: 'In Progress',
      dotColor: 'bg-amber-500 text-amber-500',
      pulse: true,
      assignee: 'Budi Santoso',
      stage: 4,
      note: 'Clearing blocked condensate drain line in Software Eng. Lab.',
    },
    {
      id: 'FAC-2026-000003',
      title: 'Lectern HDMI port not transmitting to projector',
      location: 'Building A · Main Campus · F1 · A101',
      priority: 'Medium',
      priorityColor: 'bg-[var(--ff-accent)]',
      priorityBg: 'bg-blue-50 text-blue-800 border-blue-200',
      status: 'Resolved',
      dotColor: 'bg-emerald-600',
      assignee: 'Siti Rahmawati',
      stage: 5,
      note: 'Replaced HDMI keystone coupler in Charles Himawan Auditorium.',
    },
  ],
  admin: [
    {
      id: 'FAC-2026-000002',
      title: 'Arrange 24 seminar chairs & wireless podium mic',
      location: 'PUCC Convention Center · F1 · PUCC-MAIN',
      priority: 'Medium',
      priorityColor: 'bg-[var(--ff-accent)]',
      priorityBg: 'bg-blue-50 text-blue-800 border-blue-200',
      status: 'Submitted',
      dotColor: 'bg-slate-400',
      assignee: 'Awaiting review',
      stage: 1,
      note: 'New service request from Prof. Maya Hartono; ready to dispatch.',
    },
    {
      id: 'FAC-2026-000004',
      title: 'Flickering ceiling ballast near reading wing',
      location: 'Adam Kurniawan Library · F1 · L101',
      priority: 'Critical',
      priorityColor: 'bg-red-600',
      priorityBg: 'bg-red-50 text-red-700 border-red-200',
      status: 'Assigned',
      dotColor: 'bg-sky-600',
      assignee: 'Budi Santoso',
      stage: 3,
      note: 'Assigned by Dr. Nadia Kusuma · Active technician workload: 2.',
    },
    {
      id: 'FAC-2026-000001',
      title: 'AC unit leaking condensation over lab bench 4',
      location: 'Building B · Computing & Eng · F2 · B203',
      priority: 'High',
      priorityColor: 'bg-amber-500',
      priorityBg: 'bg-amber-50 text-amber-800 border-amber-200',
      status: 'In Progress',
      dotColor: 'bg-amber-500 text-amber-500',
      pulse: true,
      assignee: 'Budi Santoso',
      stage: 4,
      note: 'Internal note: 3m PVC drain hose requested from campus store.',
    },
  ],
  staff: [
    {
      id: 'FAC-2026-000004',
      title: 'Flickering ceiling ballast near reading wing',
      location: 'Adam Kurniawan Library · F1 · L101',
      priority: 'Critical',
      priorityColor: 'bg-red-600',
      priorityBg: 'bg-red-50 text-red-700 border-red-200',
      status: 'Assigned',
      dotColor: 'bg-sky-600',
      assignee: 'Ready to start',
      stage: 3,
      note: 'Bring ladder & LED driver replacement kit to Main Reading Hall.',
    },
    {
      id: 'FAC-2026-000001',
      title: 'AC unit leaking condensation over lab bench 4',
      location: 'Building B · Computing & Eng · F2 · B203',
      priority: 'High',
      priorityColor: 'bg-amber-500',
      priorityBg: 'bg-amber-50 text-amber-800 border-amber-200',
      status: 'In Progress',
      dotColor: 'bg-amber-500 text-amber-500',
      pulse: true,
      assignee: 'On site',
      stage: 4,
      note: 'Mark resolved once drain line pressure test passes.',
    },
    {
      id: 'FAC-2026-000005',
      title: 'Water dispenser hot-tap seal replacement',
      location: 'Student Boarding House (SBH) · F1 · SBH-108',
      priority: 'Medium',
      priorityColor: 'bg-[var(--ff-accent)]',
      priorityBg: 'bg-blue-50 text-blue-800 border-blue-200',
      status: 'Resolved',
      dotColor: 'bg-emerald-600',
      assignee: 'Completed',
      stage: 5,
      note: 'Replaced silicone valve gasket in Wing A Common Pantry.',
    },
  ],
};

const PIPELINE_STEPS = ['Submitted', 'Review', 'Assigned', 'In Progress', 'Resolved'];

export function LandingAuthPage() {
  const { login, register, verifyEmail } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AuthTab>('login');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Interactive preview state
  const [previewMode, setPreviewMode] = useState<PreviewMode>('reporter');
  const [selectedIdx, setSelectedIdx] = useState(1);
  const [autoCycle, setAutoCycle] = useState(true);
  const [selectedBuildingCode, setSelectedBuildingCode] = useState('PU-A');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<'student' | 'lecturer'>('student');

  const [verifyToken, setVerifyToken] = useState('');
  const [pendingMessage, setPendingMessage] = useState('');

  const activeRows = PREVIEW_DATA[previewMode];
  const activeTicket = activeRows[selectedIdx] || activeRows[0];
  const activeBuilding =
    CAMPUS_DIRECTORY_PREVIEW.find((b) => b.code === selectedBuildingCode) || CAMPUS_DIRECTORY_PREVIEW[0];

  useEffect(() => {
    if (!autoCycle) return;
    const timer = setInterval(() => {
      setSelectedIdx((prev) => (prev + 1) % activeRows.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [autoCycle, activeRows.length]);

  const routeForRole = (role: string) => {
    if (role === 'admin') return '/admin';
    if (role === 'maintenance_staff') return '/maintenance';
    return '/reporter';
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(loginEmail, loginPassword);
      addToast(`Welcome back, ${loggedUser.full_name}`, 'success');
      navigate(routeForRole(loggedUser.role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await register({
        full_name: fullName,
        email: regEmail,
        password: regPassword,
        role: regRole,
      });
      setVerifyToken(res.verification_token);
      setPendingMessage(res.message);
      setTab('verify');
      addToast('Account created. Verify your President University email to activate access.', 'info');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await verifyEmail(verifyToken);
      addToast(res.message, 'success');
      setLoginEmail(regEmail);
      setLoginPassword(regPassword);
      setTab('login');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen ff-grid-bg text-[var(--ff-ink)] flex flex-col">
      <div className="h-[2.5px] w-full ff-presidential-rule shrink-0" aria-hidden="true" />

      {/* Institutional Header */}
      <header className="border-b border-[var(--ff-border)] bg-white/85 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-[1280px] mx-auto h-15 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <motion.div whileHover={{ scale: 1.05 }} transition={FF_SPRING}>
              <PresUnivCrest className="w-8.5 h-8.5 shrink-0" />
            </motion.div>
            <div className="flex items-center gap-2.5">
              <span className="font-display font-semibold text-[16px] text-[var(--ff-ink)]">PresiFix</span>
              <span className="hidden sm:inline text-slate-300">|</span>
              <span className="hidden sm:inline text-xs font-medium text-[var(--ff-muted)]">
                President University Facilities Operations
              </span>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--ff-surface)] border border-[var(--ff-border)] text-xs text-[var(--ff-ink-secondary)] font-mono-code">
            <span className="w-2 h-2 rounded-full bg-emerald-500 ff-pulse-dot text-emerald-500" aria-hidden="true" />
            <span>Jababeka Campus</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-8 lg:py-11 grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left: Choreographed Hero + Live Animated Telemetry Console */}
        <section className="lg:col-span-7 space-y-6">
          <StaggerContainer className="space-y-3.5">
            <StaggerItem>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[var(--ff-border)] shadow-2xs text-[11px] font-mono-code font-semibold uppercase tracking-[0.1em] text-[var(--ff-accent)]">
                <Activity className="w-3.5 h-3.5 text-[var(--ff-gold)]" />
                Building &amp; Facilities Management · Jababeka
              </div>
            </StaggerItem>

            <StaggerItem>
              <h1 className="font-display text-[30px] sm:text-[42px] font-semibold tracking-[-0.028em] leading-[1.1] text-[var(--ff-ink)] max-w-[19ch]">
                Campus facility requests, tracked from report to{' '}
                <span className="text-[var(--ff-accent)]">verified resolution.</span>
              </h1>
            </StaggerItem>

            <StaggerItem>
              <p className="text-[14.5px] text-[var(--ff-ink-secondary)] leading-relaxed max-w-[56ch]">
                Official service portal for President University students, lecturers, and maintenance
                staff. Report classroom issues or request event setups tied to exact building, floor,
                and room records.
              </p>
            </StaggerItem>

            <StaggerItem>
              <div className="grid grid-cols-3 gap-3 max-w-lg pt-1">
                <SpotlightCard hoverLift={false} className="px-4 py-3">
                  <span className="block font-display text-xl font-semibold text-[var(--ff-ink)]">
                    <AnimatedNumber value={8} />
                  </span>
                  <span className="block text-[11px] text-[var(--ff-muted)] font-medium">Campus Buildings</span>
                </SpotlightCard>
                <SpotlightCard hoverLift={false} className="px-4 py-3">
                  <span className="block font-display text-xl font-semibold text-[var(--ff-ink)]">
                    <AnimatedNumber value={19} />
                  </span>
                  <span className="block text-[11px] text-[var(--ff-muted)] font-medium">Tracked Floors</span>
                </SpotlightCard>
                <SpotlightCard hoverLift={false} spotlightColor="rgba(194, 142, 39, 0.1)" className="px-4 py-3">
                  <span className="block font-display text-xl font-semibold text-[var(--ff-accent)]">
                    <AnimatedNumber value={61} />
                  </span>
                  <span className="block text-[11px] text-[var(--ff-muted)] font-medium">Classes &amp; Labs</span>
                </SpotlightCard>
              </div>
            </StaggerItem>
          </StaggerContainer>

          {/* Interactive Live Campus Console Frame */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.16, ease: FF_EASE }}
            className="rounded-xl border border-[var(--ff-border-strong)] bg-white shadow-[var(--ff-shadow-elevated)] overflow-hidden"
          >
            <div className="px-4 py-2.5 ff-obsidian-panel border-b border-slate-900 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.08]">
                {(
                  [
                    { id: 'reporter', label: 'Reporter' },
                    { id: 'admin', label: 'Admin' },
                    { id: 'staff', label: 'Technician' },
                  ] as Array<{ id: PreviewMode; label: string }>
                ).map((mode) => {
                  const active = previewMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        setPreviewMode(mode.id);
                        setSelectedIdx(0);
                        setAutoCycle(false);
                      }}
                      className={`relative px-3 py-1 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                        active ? 'text-white' : 'text-slate-300/80 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="landing-preview-role"
                          transition={FF_SPRING}
                          className="absolute inset-0 rounded-md bg-[var(--ff-accent)]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setAutoCycle((v) => !v)}
                aria-label={autoCycle ? 'Pause live demo cycle' : 'Play live demo cycle'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.07] hover:bg-white/[0.12] text-[11px] font-mono-code text-slate-300 transition-colors cursor-pointer"
              >
                {autoCycle ? <Pause className="w-3 h-3 text-[#e4b653]" /> : <Play className="w-3 h-3 text-emerald-400" />}
                {autoCycle ? 'Live trace' : 'Paused'}
              </button>
            </div>

            {/* Interactive Ticket List */}
            <AnimatePresence mode="wait">
              <motion.div
                key={previewMode}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: FF_EASE }}
                className="divide-y divide-[var(--ff-border)]"
              >
                {activeRows.map((row, idx) => {
                  const selected = idx === selectedIdx;
                  return (
                    <button
                      key={`${previewMode}-${row.id}`}
                      type="button"
                      onClick={() => {
                        setSelectedIdx(idx);
                        setAutoCycle(false);
                      }}
                      className={`w-full text-left px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs transition-colors relative cursor-pointer ${
                        selected ? 'bg-[var(--ff-accent-soft)]' : 'bg-white hover:bg-[var(--ff-surface)]'
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="landing-selected-row"
                          transition={FF_SPRING}
                          className="absolute left-0 top-0 bottom-0 w-[3px] bg-[var(--ff-accent)]"
                          aria-hidden="true"
                        />
                      )}

                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-code font-semibold text-[var(--ff-accent)]">
                            {row.id}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10.5px] font-medium ${row.priorityBg}`}
                          >
                            <span className={`w-1 h-2.5 rounded-full ${row.priorityColor}`} aria-hidden="true" />
                            {row.priority}
                          </span>
                        </div>
                        <p className="font-semibold text-[13px] text-[var(--ff-ink)] truncate">
                          {row.title}
                        </p>
                        <p className="text-[11px] text-[var(--ff-muted)] font-mono-code flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {row.location}
                        </p>
                      </div>

                      <div className="flex sm:flex-col sm:items-end justify-between gap-1 shrink-0">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-[var(--ff-border)] bg-white text-[11px] font-medium">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${row.dotColor} ${row.pulse ? 'ff-pulse-dot' : ''
                              }`}
                            aria-hidden="true"
                          />
                          {row.status}
                        </span>
                        <span className="text-[11px] text-[var(--ff-muted)] inline-flex items-center gap-1">
                          <UserCheck className="w-3 h-3" />
                          {row.assignee}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </motion.div>
            </AnimatePresence>

            {/* Live Animated SVG Signal Pipeline Footer */}
            <div className="px-4 py-3.5 border-t border-[var(--ff-border)] bg-[var(--ff-surface)] space-y-2.5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTicket.id + activeTicket.stage}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
                >
                  <span className="font-mono-code font-semibold text-[var(--ff-ink)] flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-[var(--ff-obsidian)] text-[#e4b653] text-[10px]">
                      TRACE
                    </span>
                    {activeTicket.id}
                  </span>
                  <span className="text-[var(--ff-ink-secondary)] font-medium">{activeTicket.note}</span>
                </motion.div>
              </AnimatePresence>

              <div className="flex items-center gap-1.5">
                {PIPELINE_STEPS.map((label, i) => {
                  const stepNum = i + 1;
                  const completed = stepNum < activeTicket.stage;
                  const isCurrent = stepNum === activeTicket.stage;
                  const reached = stepNum <= activeTicket.stage;
                  return (
                    <React.Fragment key={label}>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <motion.span
                          animate={{ scale: isCurrent ? 1.12 : 1 }}
                          transition={FF_SPRING}
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono-code font-semibold transition-colors duration-200 ${
                            completed
                              ? 'bg-[var(--ff-accent)] text-white'
                              : isCurrent
                                ? 'bg-[var(--ff-accent)] text-white ring-4 ring-[var(--ff-accent-soft)] ff-pulse-dot'
                                : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {completed ? <Check className="w-3 h-3" /> : stepNum}
                        </motion.span>
                        <span
                          className={`text-[10.5px] font-medium hidden sm:inline transition-colors ${
                            reached ? 'text-[var(--ff-ink)] font-semibold' : 'text-[var(--ff-muted)]'
                          }`}
                        >
                          {label}
                        </span>
                      </div>
                      {i < PIPELINE_STEPS.length - 1 && (
                        <SignalConnector
                          active={stepNum < activeTicket.stage}
                          flowing={stepNum === activeTicket.stage - 1}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </section>

        {/* Right: Presidential Auth Card */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: FF_EASE }}
          className="lg:col-span-5"
        >
          <div className="rounded-xl border border-[var(--ff-border-strong)] bg-white shadow-[var(--ff-shadow-elevated)] overflow-hidden">
            <div className="h-[2.5px] w-full ff-presidential-rule" aria-hidden="true" />

            <div className="grid grid-cols-2 border-b border-[var(--ff-border)] bg-[var(--ff-surface)] relative" role="tablist">
              {(
                [
                  { id: 'login', label: 'Sign in' },
                  { id: 'register', label: 'Reporter sign up' },
                ] as const
              ).map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setTab(item.id);
                      setError('');
                    }}
                    className={`relative py-3 text-xs font-semibold uppercase tracking-wider transition-colors min-h-[44px] cursor-pointer ${
                      active ? 'bg-white text-[var(--ff-ink)]' : 'text-[var(--ff-muted)] hover:text-[var(--ff-ink)]'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <motion.span
                        layoutId="auth-tab-underline"
                        transition={FF_SPRING}
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--ff-accent)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-6">
              <AnimatePresence mode="wait">
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    role="alert"
                    className="mb-4 rounded-lg border-l-2 border-l-red-600 border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900 font-medium"
                  >
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence mode="wait">
                {tab === 'login' && (
                  <motion.form
                    key="login-form"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 8 }}
                    transition={{ duration: 0.2, ease: FF_EASE }}
                    onSubmit={handleLogin}
                    className="space-y-4"
                  >
                    <div>
                      <label htmlFor="login-email" className="block text-xs font-semibold text-[var(--ff-ink)] mb-1.5">
                        President University email
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="name@student.president.ac.id"
                        className="ff-input h-10 px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="login-password" className="block text-xs font-semibold text-[var(--ff-ink)] mb-1.5">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="Enter your password"
                          className="ff-input h-10 pl-3 pr-10 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-[var(--ff-muted)] hover:text-[var(--ff-ink)] cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <Button type="submit" size="lg" className="w-full" loading={submitting}>
                      Sign in to PresiFix
                      <ArrowRight className="w-4 h-4 ff-btn-arrow" />
                    </Button>

                    <div className="pt-4 mt-4 border-t border-[var(--ff-border)]">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-[11px] font-semibold text-[var(--ff-muted)] uppercase tracking-wider">
                          Demo Personas
                        </p>
                        <span className="text-[11px] text-[var(--ff-muted)]">Click to autofill</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {DEMO_ACCOUNTS.map((acc) => {
                          const selectedDemo = loginEmail === acc.email;
                          const Icon = acc.icon;
                          return (
                            <motion.button
                              key={acc.label}
                              type="button"
                              whileTap={{ scale: 0.98 }}
                              onClick={() => {
                                setLoginEmail(acc.email);
                                setLoginPassword(acc.password);
                                setError('');
                              }}
                              className={`ff-btn text-left px-3 py-2 rounded-lg border text-xs min-h-[48px] cursor-pointer ${
                                selectedDemo
                                  ? 'border-[var(--ff-accent)] bg-[var(--ff-accent-soft)] ring-2 ring-[var(--ff-accent)]/12'
                                  : 'border-[var(--ff-border)] bg-[var(--ff-surface)] hover:bg-white hover:border-[var(--ff-border-strong)]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-semibold text-[var(--ff-ink)] inline-flex items-center gap-1.5 truncate">
                                  <Icon
                                    className={`w-3.5 h-3.5 shrink-0 ${selectedDemo ? 'text-[var(--ff-accent)]' : 'text-[var(--ff-muted)]'
                                      }`}
                                  />
                                  <span className="truncate">{acc.label}</span>
                                </span>
                                {selectedDemo && <Check className="w-3 h-3 text-[var(--ff-accent)] shrink-0" />}
                              </div>
                              <span className="text-[10.5px] text-[var(--ff-muted)] truncate block font-mono-code mt-0.5">
                                {acc.email}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  </motion.form>
                )}

                {tab === 'register' && (
                  <motion.form
                    key="register-form"
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.2, ease: FF_EASE }}
                    onSubmit={handleRegister}
                    className="space-y-4"
                  >
                    <div>
                      <label htmlFor="reg-role" className="block text-xs font-semibold mb-1.5">
                        Campus role
                      </label>
                      <select
                        id="reg-role"
                        value={regRole}
                        onChange={(e) => setRegRole(e.target.value as 'student' | 'lecturer')}
                        className="ff-input h-10 px-3 text-sm"
                      >
                        <option value="student">Student (@student.president.ac.id)</option>
                        <option value="lecturer">Lecturer (@president.ac.id)</option>
                      </select>
                      <p className="mt-1 text-[11px] text-[var(--ff-muted)]">
                        Facilities staff and admin accounts are provisioned internally.
                      </p>
                    </div>

                    <div>
                      <label htmlFor="reg-name" className="block text-xs font-semibold mb-1.5">
                        Full name
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        required
                        minLength={2}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Alya Putri"
                        className="ff-input h-10 px-3 text-sm"
                      />
                    </div>

                    <div>
                      <label htmlFor="reg-email" className="block text-xs font-semibold mb-1.5">
                        President University email
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder={
                          regRole === 'student'
                            ? 'name@student.president.ac.id'
                            : 'name@president.ac.id'
                        }
                        className="ff-input h-10 px-3 text-sm"
                      />
                    </div>

                    <div>
                      <label htmlFor="reg-password" className="block text-xs font-semibold mb-1.5">
                        Password (minimum 8 characters)
                      </label>
                      <input
                        id="reg-password"
                        type="password"
                        required
                        minLength={8}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Create a secure password"
                        className="ff-input h-10 px-3 text-sm"
                      />
                    </div>

                    <Button type="submit" size="lg" className="w-full" loading={submitting}>
                      Create reporter account
                      <ArrowRight className="w-4 h-4 ff-btn-arrow" />
                    </Button>
                  </motion.form>
                )}

                {tab === 'verify' && (
                  <motion.form
                    key="verify-form"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: FF_EASE }}
                    onSubmit={handleVerify}
                    className="space-y-4"
                  >
                    <div className="rounded-lg border-l-2 border-l-[var(--ff-accent)] border border-[var(--ff-border)] bg-[var(--ff-surface)] p-3.5 text-xs flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[var(--ff-accent)] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-[var(--ff-ink)]">Email verification required</p>
                        <p className="text-[var(--ff-muted)] mt-0.5 leading-relaxed">
                          {pendingMessage || 'Enter the verification token sent to your President University email.'}
                        </p>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="verify-token" className="block text-xs font-semibold mb-1.5">
                        Verification token
                      </label>
                      <input
                        id="verify-token"
                        type="text"
                        required
                        value={verifyToken}
                        onChange={(e) => setVerifyToken(e.target.value)}
                        className="ff-input h-10 px-3 text-xs font-mono-code"
                      />
                    </div>

                    <Button type="submit" size="lg" className="w-full" loading={submitting}>
                      Verify university email
                      <ArrowRight className="w-4 h-4 ff-btn-arrow" />
                    </Button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.section>
      </main>

      {/* President University Campus Coverage Directory */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: 0.22, ease: FF_EASE }}
        className="max-w-[1280px] w-full mx-auto px-4 sm:px-8 pb-12"
      >
        <div className="rounded-xl border border-[var(--ff-border)] bg-white shadow-[var(--ff-shadow-card)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--ff-border)] bg-[var(--ff-surface)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono-code font-semibold uppercase tracking-[0.09em] text-[var(--ff-accent)]">
                President University · Campus Scope
              </p>
              <h2 className="font-display text-base font-semibold text-[var(--ff-ink)]">
                8 Buildings &amp; 61 Classrooms, Laboratories, Libraries &amp; Housing Units
              </h2>
            </div>
            <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-[var(--ff-surface-muted)] border border-[var(--ff-border)]">
              {CAMPUS_DIRECTORY_PREVIEW.map((b) => {
                const active = selectedBuildingCode === b.code;
                return (
                  <button
                    key={b.code}
                    type="button"
                    onClick={() => setSelectedBuildingCode(b.code)}
                    className={`relative px-2.5 py-1 rounded-md text-[11px] font-mono-code font-semibold transition-colors cursor-pointer ${
                      active ? 'text-white' : 'text-[var(--ff-ink-secondary)] hover:text-[var(--ff-ink)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="landing-campus-tab"
                        transition={FF_SPRING}
                        className="absolute inset-0 rounded-md bg-[var(--ff-obsidian)]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{b.code}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-5 space-y-5">
            <LazyCampus3DMap
              selectedCode={selectedBuildingCode}
              onSelectBuilding={setSelectedBuildingCode}
              heightClassName="h-[260px] sm:h-[310px]"
            />

            <AnimatePresence mode="wait">
              <motion.div
                key={activeBuilding.code}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: FF_EASE }}
                className="grid lg:grid-cols-12 gap-5 items-center"
              >
                <div className="lg:col-span-6 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[var(--ff-obsidian)] text-[#e4b653] font-mono-code text-[11px] font-semibold">
                      {activeBuilding.code}
                    </span>
                    <span className="text-xs font-mono-code text-[var(--ff-muted)]">{activeBuilding.floors}</span>
                  </div>
                  <h3 className="font-display text-[15.5px] font-semibold text-[var(--ff-ink)]">
                    {activeBuilding.name}
                  </h3>
                  <p className="text-xs text-[var(--ff-ink-secondary)] leading-relaxed">
                    {activeBuilding.summary}
                  </p>
                </div>

                <div className="lg:col-span-6 flex flex-wrap gap-1.5">
                  {activeBuilding.highlights.map((room, rIdx) => (
                    <motion.span
                      key={room}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.16, delay: rIdx * 0.03 }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--ff-surface)] border border-[var(--ff-border)] text-xs text-[var(--ff-ink-secondary)]"
                    >
                      <MapPin className="w-3 h-3 text-[var(--ff-accent)] shrink-0" />
                      {room}
                    </motion.span>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
