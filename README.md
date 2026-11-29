# Civic Connect — Smart Municipal Grievance & Automatic Escalation System

**Tagline:** *Report. Track. Resolve. Escalate.*

---

## 1. Project Overview

Civic Connect is a full-stack smart municipal grievance management prototype designed to help citizens report civic infrastructure issues transparently and enable municipal authorities to triage, assign, resolve, and automatically escalate delayed complaints before public service SLAs lapse.

The platform serves three role-based user experiences:
- **Citizen Portal** — Report issues with GPS coordinates and photo evidence, run Gemini AI triage, track complaint timelines, and receive status/escalation notifications.
- **Municipal Official Dashboard** — Filter departmental queues, inspect evidence photos and ward GIS pins, review Gemini AI recommendations, update statuses, add official remarks, and monitor SLA countdowns.
- **Admin Commissioner Dashboard** — Monitor citywide analytics, department SLA compliance, automatic escalation feeds, configurable SLA thresholds, and municipal user provisioning.

---

## 2. Problem Statement

Traditional municipal complaint helplines suffer from:
1. Unstructured text submissions routed manually to the wrong department.
2. Absence of verifiable GPS coordinates and street-level photographic evidence.
3. No citizen visibility into resolution deadlines or responsible officers.
4. Chronic delays with zero automated escalation when field teams miss turnaround deadlines.

---

## 3. Solution & Key Features

Civic Connect solves these gaps through a unified **Report → Track → Resolve → Escalate** pipeline:
- **Five Supported Municipal Categories:** Garbage Accumulation, Damaged Roads, Blocked Drains, Streetlight Failures, and Water Supply Problems.
- **GPS & Interactive Ward Pin Mapping:** Captures live browser geolocation or interactive municipal ward coordinates (`WardMapPicker`).
- **Photographic Evidence Management:** Uploads complaint photos to Cloudinary CDN (`f_auto,q_auto` optimized URLs) with automatic local demonstration media fallback.
- **Gemini AI Triage & Citizen Assistant:** Server-side `@google/genai` (`gemini-4-hydrogen`) classifies category, recommends responsible department, assigns priority with rationale, and powers a grounded citizen support chatbot.
- **SLA Deadline & Automatic Escalation Engine:** Computes resolution deadlines upon submission, monitors active complaints every 30 seconds, and automatically escalates overdue tickets to Level 1 (Department Head) and Level 2 (Municipal Commissioner).

---

## 4. Technology Stack

### Current Prototype Stack
- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Backend:** Express.js (`server.ts`) with Vite dev middleware and static production serving
- **Authentication & Security:** `crypto.scryptSync` password hashing, HMAC-SHA256 Bearer session tokens (held in client memory), role-based authorization middleware
- **AI Engine:** `@google/genai` (`gemini-4-hydrogen`) via server-side API routes (`/api/ai/analyze`, `/api/ai/chat`)
- **Media Storage:** Cloudinary REST API signed uploads with safe local filesystem fallback (`data/uploads/`)
- **Persistence:** Atomic JSON datastore (`data/civic_connect_db.json`) backed by a MySQL/PostgreSQL-compatible relational DDL (`database/schema.sql`)

### Intended Production Architecture (Post-Hackathon Roadmap)
- **Citizen Mobile App:** Native Android (Java + Android Studio)
- **Core Backend:** Java + Spring Boot microservices
- **Relational Database:** MySQL / PostgreSQL (using `database/schema.sql`)
- **Computer Vision & AI:** Gemini API + YOLOv8, TensorFlow Lite, and OpenCV for automated pothole/garbage visual detection
- **Cloud Media & Notifications:** Cloudinary CDN + Firebase Cloud Messaging (FCM) push notifications

---

## 5. Project Folder Structure

```text
.
├── .env.example                  # Environment variable template (no secrets)
├── index.html                    # HTML entry point & font imports
├── metadata.json                 # Application metadata & geolocation permissions
├── package.json                  # Dependencies and npm scripts
├── README.md                     # Project documentation
├── server.ts                     # Express server, API routes, SLA sweep & Vite integration
├── database/
│   └── schema.sql                # Production MySQL/PostgreSQL relational DDL
├── data/                         # Runtime persistent datastore & demo uploads (auto-created)
├── server/
│   ├── auth.ts                   # scrypt password hashing, HMAC tokens & RBAC middleware
│   ├── cloudinaryService.ts      # Cloudinary signed upload & confined local fallback
│   ├── db.ts                     # Persistent datastore, realistic seed records & analytics
│   ├── geminiService.ts          # Server-side Gemini AI triage & grounded chatbot
│   └── slaEngine.ts              # Automatic SLA monitoring & multi-level escalation engine
└── src/
    ├── App.tsx                   # Page routing, role state & AuthModal coordination
    ├── index.css                 # Tailwind CSS v4 theme & typography
    ├── main.tsx                  # React root mount
    ├── assets/images/            # Generated documentary civic & hero assets
    ├── components/
    │   ├── AuthModal.tsx         # Sign-in, Citizen registration & 1-click demo role selector
    │   ├── EvidenceImage.tsx     # Resilient image component with fallback state
    │   ├── TopNav.tsx            # 3-zone top navigation bar
    │   ├── WardMapPicker.tsx     # Interactive GIS ward map & browser GPS capture
    │   └── WorkspaceShell.tsx    # Role-aware sidebar workspace shell
    ├── lib/
    │   ├── api.ts                # Typed REST client (in-memory Bearer token)
    │   └── format.ts             # SLA countdown, date & status formatting helpers
    ├── pages/
    │   ├── AdminDashboard.tsx    # Commissioner analytics, SLA rules, escalations & users
    │   ├── AIAssistantPage.tsx   # Gemini citizen support chatbot
    │   ├── CitizenDashboard.tsx  # Citizen metrics, complaint history & notifications
    │   ├── LandingPage.tsx       # Public portal, workflow overview & live ledger
    │   ├── OfficialDashboard.tsx # Municipal queue filters, AI review & status actions
    │   ├── ReportComplaintPage.tsx # Issue form, photo upload, GPS map & AI triage
    │   └── TrackComplaintPage.tsx  # Tracking ID lookup, timeline, SLA & escalation log
    └── types/
        └── civic.ts              # Shared TypeScript interfaces
```

---

## 6. Installation Instructions

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` (or configure secrets in your hosting environment):
   ```bash
   cp .env.example .env
   ```
3. Start the full-stack development server on port `3000`:
   ```bash
   npm run dev
   ```

---

## 7. Development Commands

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Starts Express + Vite middleware server on `http://localhost:3000` |
| `npm run build` | Compiles production client bundle into `dist/` |
| `npm run start` | Runs Express server in `NODE_ENV=production` serving `dist/` |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |

---

## 8. Environment Variables

Defined in `.env.example`:

- `GEMINI_API_KEY` — Server-side Google Gemini API key (optional; demo triage/chat fallback engages transparently if absent).
- `APP_URL` — Public application base URL.
- `CLOUDINARY_CLOUD_NAME` — Cloudinary cloud name (optional).
- `CLOUDINARY_API_KEY` — Cloudinary API key (optional).
- `CLOUDINARY_API_SECRET` — Cloudinary API secret used for server-side SHA-1 upload signatures (optional).
- `CLOUDINARY_UPLOAD_PRESET` — Optional Cloudinary preset reference.
- `DATABASE_URL` — Optional production MySQL/PostgreSQL connection string (prototype persists to `data/civic_connect_db.json`).
- `SESSION_SECRET` — Optional HMAC signing secret (an ephemeral cryptographic fallback is generated in memory if unset).

---

## 9. Gemini API Configuration

All `@google/genai` calls execute strictly on the server inside `server/geminiService.ts` using model `gemini-4-hydrogen`:
1. **`analyzeComplaintWithGemini`** uses structured JSON output (`responseSchema` with `Type.OBJECT`) and optional inline image data to classify category, recommend department, determine priority with rationale, generate a 1-sentence summary, and suggest field crew actions.
2. **Official Review Guardrail:** Gemini recommendations are explicitly marked advisory (`reviewedByOfficial`) and cannot autonomously mark a complaint as `resolved`.
3. **`chatWithCivicAssistant`** grounds responses in real municipal complaint records and current SLA settings.
4. **Fallback Behavior:** If `GEMINI_API_KEY` is missing or returns an upstream error, the backend returns a clearly labeled `mode: "demo-fallback"` response with a visible UI notice so demonstrations continue uninterrupted without hiding API status.

---

## 10. Cloudinary Configuration

Handled server-side in `server/cloudinaryService.ts`:
- Validates MIME types (`image/jpeg`, `image/png`, `image/webp`) and enforces an 8 MB upload ceiling.
- When `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are set, computes a server-side SHA-1 signature, uploads via Cloudinary's REST API, and stores an optimized delivery URL (`/upload/f_auto,q_auto,w_1200/`).
- When Cloudinary credentials are absent, safely stores uploaded files inside `data/uploads/` with path confinement and serves them via `/api/uploads/:filename`.

---

## 11. Database Setup & Schema

- **Prototype Persistence:** Automatically initializes `data/civic_connect_db.json` with realistic municipal grievances across all 5 categories, departments, citizens, officials, escalation events, and notifications.
- **Production Relational DDL:** `database/schema.sql` provides full PostgreSQL/MySQL-compatible `CREATE TABLE` definitions and indexes for `departments`, `users`, `sla_config`, `complaints`, `complaint_history`, `escalations`, and `notifications`.

---

## 12. API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns server, Gemini, and Cloudinary configuration status |
| `POST` | `/api/auth/login` | Public | Authenticates user and returns Bearer session token |
| `POST` | `/api/auth/register` | Public | Registers a new Citizen account |
| `GET` | `/api/analytics` | Public | Returns citywide KPIs, department breakdown & SLA config |
| `GET` | `/api/complaints/public` | Public | Lists public municipal grievances for the landing ledger |
| `GET` | `/api/complaints/track/:code` | Public | Looks up a grievance by tracking ID (`CC-2026-XXXX`) + escalations |
| `GET` | `/api/complaints` | Auth | Citizen sees own complaints; Official/Admin see all |
| `POST` | `/api/complaints` | Auth | Creates complaint, generates ID, sets SLA deadline & notifies |
| `PATCH` | `/api/complaints/:id` | Official/Admin | Updates status, department, priority, remarks & AI review flag |
| `POST` | `/api/upload` | Auth | Uploads photo to Cloudinary or local demo storage |
| `POST` | `/api/ai/analyze` | Auth | Runs Gemini AI complaint triage |
| `POST` | `/api/ai/chat` | Public | Runs Gemini Citizen Support Assistant |
| `POST` | `/api/escalations/sweep` | Official/Admin | Executes SLA deadline check across all active complaints |
| `POST` | `/api/escalations/simulate/:id` | Official/Admin | Simulates SLA expiry on a complaint to demonstrate auto-escalation |
| `GET` | `/api/notifications` | Auth | Lists notifications for the signed-in user |
| `POST` | `/api/notifications/read-all` | Auth | Marks user notifications as read |
| `GET` | `/api/admin/overview` | Admin | Returns full users, departments, escalations & analytics |
| `PUT` | `/api/admin/sla` | Admin | Updates SLA resolution hours & grace period |
| `POST` | `/api/admin/users` | Admin | Provisions new Official, Citizen, or Admin accounts |

---

## 13. System Architecture

```text
Citizen / Official / Admin Browser (React + TypeScript + Tailwind)
        │  Authorization: Bearer <HMAC Token> (in-memory)
        ▼
Express API Server (server.ts)
  ├── Auth & RBAC Middleware (server/auth.ts)
  ├── Gemini AI Service (server/geminiService.ts) ──► Google Gemini API
  ├── Media Service (server/cloudinaryService.ts) ──► Cloudinary CDN / data/uploads
  ├── SLA Escalation Engine (server/slaEngine.ts) ──► 30s Background Sweep
  └── Persistent Store (server/db.ts) ──────────────► data/civic_connect_db.json
```

---

## 14. Complaint Workflow

1. Citizen submits problem description, category, GPS coordinates, and photograph.
2. Gemini AI analyzes description/image and recommends category, department, priority, and action plan.
3. Server generates unique tracking ID (`CC-2026-XXXX`), assigns responsible department, and sets `deadlineAt = submittedAt + slaHours`.
4. Municipal Official reviews AI advisory, inspects evidence/GIS pin, dispatches crew, updates status (`assigned` → `in_progress` → `resolved`), and posts official remarks.
5. Citizen tracks live timeline, remaining SLA countdown, and notifications.

---

## 15. Automatic Escalation Logic

Implemented in `server/slaEngine.ts` (runs on boot, every 30 seconds, on analytics/track reads, and manually via Admin/Official sweeps):
- **Default SLA Thresholds (Admin-configurable):** Critical `12h`, High `24h`, Medium `48h`, Low `72h`, Escalation Grace Period `12h`.
- **Level 0 → Level 1 (Department Head):** Triggered automatically if `now > deadlineAt` and `status !== 'resolved'`. Sets `status = 'escalated'`, logs an `EscalationRecord`, updates complaint timeline, and notifies both the Citizen and Admin Commissioner.
- **Level 1 → Level 2 (Municipal Commissioner):** Triggered automatically if `now > deadlineAt + escalationGraceHours` and still unresolved. Escalates to the Municipal Commissioner for executive intervention.
- **Live Demo Trigger:** Authorized Officials and Admins can click **Simulate SLA Expiry** to test Level 0 → Level 1 → Level 2 escalation live during demonstrations.

---

## 16. Demo Credentials

Password for all pre-seeded demo accounts: **`CivicDemo@2026`** (also available via 1-click portal buttons in the Sign In modal):
- **Citizen:** `ananya.sharma@civic.demo`
- **Municipal Official:** `rajesh.kumar@municipal.gov`
- **Admin Commissioner:** `commissioner@municipal.gov`

---

## 17. Current Implementation Status

- **Implemented:** Full-stack React + Express prototype, 3 role-based portals, 7 interactive pages, persistent JSON datastore (`data/civic_connect_db.json`), SQL schema (`database/schema.sql`), Gemini AI triage & grounded chatbot with transparent fallback, Cloudinary signed upload + local fallback, interactive GIS ward map + browser GPS capture, live SLA countdowns, automatic multi-tier escalation engine, and live expiry simulation.

---

## 18. Known Limitations

- Prototype uses a local JSON file store (`data/civic_connect_db.json`) instead of a live MySQL/PostgreSQL pool unless extended with a SQL driver against `database/schema.sql`.
- Push notifications are delivered in-app rather than via live Firebase Cloud Messaging (FCM) device tokens.
- Interactive GIS map uses custom municipal ward coordinate mapping rather than a paid Google Maps tile key.

---

## 19. Future Improvements

- Connect `database/schema.sql` to managed PostgreSQL/MySQL with Prisma or Drizzle ORM.
- Build the companion native Android citizen & field-officer client (Java + Android Studio) and Spring Boot backend.
- Integrate YOLOv8 / TensorFlow Lite / OpenCV vision pipelines for automated pothole severity and garbage volume estimation.
- Enable Firebase Cloud Messaging (FCM) and SMS alerts for real-time escalation notifications.
