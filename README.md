# PresiFix — President University Campus Facility & Service Request System

**PresiFix** is a full-stack campus facility complaint and service request management platform tailored for **President University (Jababeka Education Park, Cikarang)**. Built with **React 19 + TypeScript + Tailwind CSS + Motion**, **Node.js + Express REST API**, and **PostgreSQL / PGlite**.

---

## Key Features & Recent Updates

### 1. President University Campus Coverage (`8 Buildings · 19 Floors · 61 Rooms`)
Pre-seeded idempotently in `backend/src/db/seed.ts` (`ensurePresidentUniversityData`) across authentic President University campus zones:

| Code | Building | Floors | Highlights & Key Facilities |
|---|---|---|---|
| `PU-A` | **Building A — Main Campus & Rectorate** | 5 Floors (19 rooms) | Admissions Lobby (`A101`), Student Affairs (`A102`), Campus Clinic (`A103`), Lecture Rooms (`A201`–`A308`), Accounting Lab (`A303`), Rectorate (`A401`), **Charles Himawan Auditorium (`A501`)** |
| `ENG` | **Building B — Engineering & Computing** | 3 Floors (14 rooms) | Main Lecture Theater (`101`), **FabLab Jababeka (`102`)**, Electrical & Mechanical Labs (`B104`, `B106`), Embedded & Robotics Lab (`201`), Software Eng & AI Labs (`B202`, `B203`), VCD & Architecture Studios (`B301`, `B303`) |
| `LIB` | **Adam Kurniawan Library** | 3 Floors (7 zones) | Main Reading Hall (`L101`), **Bank Indonesia (BI) Corner (`L102`)**, Quiet Study Hall (`L104`), Discussion Pods (`L202`, `L203`), Postgraduate Research Suite (`L302`) |
| `SCI` | **Science & Innovation Wing** | 1 Floor (3 rooms) | Science Auditorium (`S105`), Analytical Chemistry Lab (`S110`), Environmental Engineering Lab (`S112`) |
| `PUCC` | **President University Convention Center** | 2 Floors (5 halls) | Plenary Convention & Graduation Hall (`PUCC-MAIN`), Expo Concourse (`PUCC-EXPO`), AV Control (`PUCC-AV`), Mezzanine (`PUCC-MEZZ`), VIP Lounge (`PUCC-VIP`) |
| `SBH` | **PUSH — Student Boarding House (SBH)** | 2 Floors (5 zones) | Residence Front Desk (`SBH-LOBBY`), Communal Study Hall (`SBH-STUDY`), Wing A & B Pantries/Corridors (`SBH-108`, `SBH-201`), Mentoring Room (`SBH-205`) |
| `NBH` | **PUSH — New Beverly Hills Dormitory (NBH)** | 2 Floors (3 zones) | Reception & Parcel Center (`NBH-LOBBY`), Social Lounge (`NBH-102`), Quiet Study Pod (`NBH-201`) |
| `SPT` | **Sports, Student Life & Canteen Hub** | 1 Floor (5 facilities) | Indoor Basketball/Badminton Arena (`SPT-COURT`), Fitness Gym (`SPT-GYM`), Swimming Pool (`SPT-POOL`), Student Canteen (`SPT-CANTEEN`), Campus Musholla (`SPT-MOSQUE`) |

### 2. Redesigned Presidential UI & Modern Motion System
- **Presidential Navy & Academic Gold Aesthetic** (`frontend/src/index.css`, `frontend/index.html`): Deep Presidential Navy (`#091b36`) navigation rail, Royal Cobalt (`#16449b`) primary actions, restrained Academic Gold (`#c6932c`) crest & hairline rules, paired with `Bricolage Grotesque`, `Plus Jakarta Sans`, and `JetBrains Mono` typography.
- **Official President University Branding & Crest** (`frontend/public/presuniv-logo.jpg`, `frontend/src/components/ui/PresUnivCrest.tsx`): Official President University emblem across the landing header, sidebar navigation rail, and browser favicon.
- **Interactive 3D Jababeka Campus Model** (`frontend/src/components/campus/Campus3DMap.tsx`, lazy-loaded via `LazyCampus3DMap.tsx`): Code-split Three.js WebGL campus visualization modeling all 8 buildings (`PU-A`, `ENG`, `LIB`, `SCI`, `PUCC`, `SBH`, `NBH`, `SPT`) with orbit controls, clickable building selection, and live camera focus.
- **Physics-Driven Motion Layer** (`motion/react` + `frontend/src/components/ui/MotionPrimitives.tsx`):
  - Cursor-tracking `SpotlightCard` KPI bento cards, `AnimatedNumber` metric counters, and animated SVG ring gauges (`MiniRingGauge` on Admin Dashboard).
  - Shared-element `layoutId` spring indicators across sidebar links, auth tabs, ticket type switchers, maintenance queues, campus building pills, and directory management tabs.
  - Interactive **Live Campus Pipeline Simulator** and **Campus Coverage Explorer** on `LandingAuthPage`, plus `AnimatePresence` transitions for modals, drawers, and toasts, wrapped in `<MotionConfig reducedMotion="user">`.

### 3. Role-Based Portals & Interactive Campus Directory
- **Interactive Campus Directory (`/campus`)** (`frontend/src/pages/CampusDirectoryPage.tsx`): Searchable building/floor/classroom catalog across all 61 rooms with category tags (`Auditorium`, `Lab & Studio`, `Library & Study`, `PUSH Housing`, `Classroom`) and one-click **Report issue** / **Setup req** actions.
- **Smart Ticket Submission (`/submit`)** (`frontend/src/pages/SubmitTicketPage.tsx`): Supports `?buildingId=&floorId=&roomId=` auto-prefill from `/campus`, dynamic `Building → Floor → Room` cascades, drag-and-drop evidence uploads, and a sticky **Live Ticket Blueprint** readiness preview.
- **Reporter Portal (`/reporter`)**: Personal ticket tracking, segmented lifecycle bars, resolution confirmation, and ticket reopening.
- **Maintenance Desk (`/maintenance`) & Resolution Proof (`frontend/src/components/ui/ResolveTicketModal.tsx`)**: Priority-sorted technician work orders (`critical` first), status transitions (`assigned → in_progress → resolved`), mandatory resolution notes, and photo/PDF completion proof uploads stored persistently in PostgreSQL (`file_data BYTEA`) and displayed on ticket details.
- **Operations Command (`/admin`) & Directory Management (`/admin/manage`)**: Real-time KPIs, date-range filtering, clickable status/priority distribution bars, technician workload matrix, quick dispatch modal, user/staff provisioning, 3-pane location management, category controls, and audit logs.
- **Ticket Detail (`/tickets/:id`)**: Animated 6-stage lifecycle stepper, public/internal comments, attachment previews, chronological status timeline, and assignment history.

---

## Architecture Overview

- **Backend (`backend/`)**: Modular Express REST API (`routes/`, `controllers/`, `services/`, `validators/` with Zod, `middleware/` for JWT + live DB `account_status` RBAC, Multer file uploads, and centralized error handling).
- **Database (`backend/src/db/migrations/001_init.sql`, `002_resolution_proof.sql`)**: 13 PostgreSQL tables (`users`, `buildings`, `floors`, `rooms`, `categories`, `tickets`, `ticket_assignments`, `ticket_attachments` with `attachment_kind` and persistent `file_data`, `ticket_comments`, `ticket_status_history`, `notifications`, `service_request_details`, `audit_logs`) with UUID PKs, `CHECK` constraints, partial unique index `idx_one_active_assignment`, performance indexes, and `updated_at` triggers.
- **Database Engine Flexibility**:
  - Connects via `pg.Pool` when `DATABASE_URL` is configured (e.g. Neon Serverless PostgreSQL on Vercel or Docker Compose PostgreSQL 16).
  - Runs embedded PostgreSQL (`@electric-sql/pglite` in `backend/data/pglite`) automatically in local development when `DATABASE_URL` is omitted.

---

## Hybrid Authentication & Security Rules

1. **Public self-registration (`POST /api/auth/register`)** is restricted to `student` and `lecturer` roles with President University email domain validation (`@student.president.ac.id`, `@president.ac.id`, and configured campus domains in `backend/src/config/env.ts`) plus email verification (`pending` → `active` via `POST /api/auth/verify-email`). Attempts to self-register as `admin` or `maintenance_staff` are rejected with `403 Forbidden`.
2. **Maintenance staff accounts** are provisioned exclusively by administrators (`POST /api/admin/users/maintenance-staff`).
3. **Live RBAC & account status verification**: Every protected API request checks both the JWT signature and the user's current `account_status` in the database so suspended or deactivated accounts lose access immediately.

---

## Local Development

```bash
# Install root, backend, and frontend dependencies
npm run install:all

# Start backend (http://localhost:4000) and frontend (http://localhost:5173)
npm run dev
```

### President University Demo Credentials

| Role | Email | Password |
|---|---|---|
| Facilities Administrator | `facilities.admin@president.ac.id` | `Admin123!` |
| Maintenance Staff | `budi.santoso@president.ac.id` | `Staff123!` |
| Student | `rafi.pratama@student.president.ac.id` | `Student123!` |
| Lecturer | `maya.hartono@president.ac.id` | `Lecturer123!` |

*(Legacy test-suite accounts `@campus.edu` are also preserved in `backend/src/db/seed.ts` for automated API test compatibility.)*

---

## Docker Deployment

```bash
docker compose up --build
```

- Frontend: `http://localhost:8080`
- Backend API Health: `http://localhost:4000/api/health`
- PostgreSQL 16: `localhost:5432` (`facilityflow_db`)

---

## Verification & Testing

```bash
# Run backend API, RBAC, and business-rule tests
npm --prefix backend test

# Build backend & frontend production bundles
npm run build
```

A Postman v2.1 collection is included at `postman/FacilityFlow.postman_collection.json`.

---

## CI/CD & Production Hosting

- **GitHub Actions (`.github/workflows/ci.yml`)**: `PresiFix CI Pipeline` validates structure/assets, runs the backend API & RBAC test suite (`vitest run`), and compiles both backend (`tsc`) and frontend (`tsc -b && vite build`) on pushes and pull requests.
- **Vercel Production Deployment**: Frontend Vite app (`presifix.vercel.app`) and zero-config Express API (`presifix-api-theta.vercel.app`) backed by Neon PostgreSQL.
