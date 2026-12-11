# ApplyTrack

A calm, Notion-inspired personal job application tracker built with the MERN stack and TypeScript (strict mode).

> **Release**: `1.0.0` — MVP complete and verified (`51` server tests + `29` client tests = `80` automated tests passing).

---

## Problem

Job seekers apply to dozens of roles across multiple job boards and spreadsheets and quickly lose track of where they applied, which companies responded, upcoming interviews, and overdue follow-ups. **ApplyTrack** provides one private, quiet workspace to log every application, move it cleanly through a hiring pipeline, and highlight at a glance what needs attention today.

---

## Core Features (MVP)

- **Private Authentication**: Register, login, logout, persistent session restore via `/api/auth/me`, and strict per-user data isolation.
- **Applications CRUD**: Track company, role, location, job URL (`http`/`https` validated), source, salary, status, applied date, follow-up date, and markdown-free notes (max 2,000 chars).
- **Status Pipeline & Server-Side History**: `wishlist` → `applied` → `interviewing` → `offer` / `rejected` / `withdrawn`. Every status transition appends an entry to `statusHistory`, and transitioning to `applied` auto-fills `appliedDate` if omitted.
- **List View**: URL-synced debounced search (`company` / `role` / `location`), status & follow-up (`overdue` / `upcoming`) filters, sortable columns, pagination, and responsive stacked mobile cards.
- **Kanban Board View**: Columns per status with item counts and one-click optimistic status updates from each card menu.
- **Document-Style Detail Page**: Clean properties block, notes, status timeline, quick status selector, safe external job link, inline edit, and modal-confirmed delete.
- **Dashboard Analytics**: Status totals, calculated response rate `(interviewing + offer + rejected) / (total - wishlist)`, overdue follow-up link, next 5 upcoming follow-ups, pipeline breakdown bar, and an accessible 8-week Monday-start bar chart.
- **Keyboard Navigation**: `N` opens the new application form and `/` focuses the list search bar (ignored while typing in form controls).

---

## Tech Stack

- **Monorepo**: npm workspaces (`server`, `client`), Node.js `20+`, TypeScript `strict` mode
- **Backend (`server/`)**: Express 5, MongoDB + Mongoose, Zod, JWT (`jsonwebtoken`) + `bcrypt`, Helmet, CORS, `express-rate-limit`, Pino + `pino-http`, Vitest + Supertest + `mongodb-memory-server`
- **Frontend (`client/`)**: React 19 + Vite, TypeScript, React Router, TanStack Query, React Hook Form + Zod, Axios interceptors, CSS Variables + CSS Modules, `lucide-react`, Vitest + React Testing Library + MSW
- **Tooling & CI**: ESLint 10 flat config, Prettier, EditorConfig, Husky + `lint-staged`, GitHub Actions (`.github/workflows/ci.yml`)

---

## Architecture

The backend enforces a strict one-directional dependency chain:

`routes → middleware (auth, validate) → controllers → services → models`

The frontend separates typed Axios endpoint functions (`client/src/api/`), TanStack Query cache & optimistic update hooks (`client/src/hooks/`), feature views (`client/src/features/{auth,applications,dashboard}/`), and calm document-style UI primitives (`client/src/components/ui/`).

- Full Mermaid system, ER, and auth sequence diagrams: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- UI tokens, spacing, and accessibility rules: [docs/DESIGN.md](docs/DESIGN.md)

---

## Project Structure

```text
applytrack/
├── .github/workflows/ci.yml      # Lint, typecheck, test, and build CI
├── LICENSE                       # MIT License
├── package.json                  # npm workspaces root scripts & lint-staged config
├── docs/
│   ├── API.md                    # Single source of truth REST contract & examples
│   ├── ARCHITECTURE.md           # Mermaid diagrams + request lifecycle
│   ├── DESIGN.md                 # Notion-inspired tokens & UX rules
│   ├── KNOWN_ISSUES.md           # Documented MVP trade-offs & limitations
│   ├── TESTING.md                # Test pyramid, audit log, & manual QA checklist
│   └── screenshots/              # UI screenshots for README showcase
├── server/
│   ├── .env.example
│   ├── src/
│   │   ├── config/               # Zod env validation & Mongoose lifecycle
│   │   ├── controllers/          # HTTP input/response shaping
│   │   ├── middleware/           # Auth (JWT), Zod validate, centralized error handler
│   │   ├── models/               # User & Application schemas + pre-save hooks
│   │   ├── routes/               # /api/auth & /api/applications routers
│   │   ├── schemas/              # Strict Zod validation schemas
│   │   ├── services/             # Business logic, pure filter/stats helpers, DB queries
│   │   ├── utils/                # Pino logger, ApiError, Zod issue formatter
│   │   ├── app.ts                # Express app factory (imported by tests & server.ts)
│   │   ├── seed.ts               # Idempotent demo account + 15 sample applications
│   │   └── server.ts             # DB connect, listen, SIGINT/SIGTERM graceful shutdown
│   └── tests/                    # Unit + Supertest/mongodb-memory-server suites
└── client/
    ├── .env.example
    └── src/
        ├── api/                  # Axios instance, global 401 handler, typed endpoints
        ├── components/ui/        # Accessible primitives (Button, Input, Modal, Menu, etc.)
        ├── context/              # AuthProvider session restore & ToastProvider
        ├── features/             # auth, applications, dashboard, not-found, dev showcase
        ├── hooks/                # TanStack Query hooks, keyboard shortcuts, document title
        ├── layouts/              # AppLayout (responsive sidebar) & AuthLayout
        ├── lib/                  # Status constants & UTC-safe date formatters
        ├── styles/               # tokens.css & globals.css
        └── routes.tsx            # PublicOnlyRoute & ProtectedRoute route tree
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20` (`.nvmrc` specifies `20`)
- **npm** `>= 10`
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/applytrack`) or a MongoDB Atlas connection string

### 1. Clone and install dependencies

```bash
git clone <your-repo-url> applytrack
cd applytrack
npm install
```

### 2. Configure environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Update `JWT_SECRET` in `server/.env` to a random string of at least 32 characters (the server validates all environment variables at startup and exits immediately if invalid). If your MongoDB instance is remote, update `MONGODB_URI` as well.

### 3. (Optional) Seed realistic demo data

```bash
npm run seed --workspace=server
```

This idempotently creates the demo account (`Alex Rivera`, email `demo@applytrack.dev`, password `DemoPassword123`) with 15 applications spread across all 6 statuses and upcoming/overdue follow-up dates.

### 4. Run in development

```bash
npm run dev
```

- Frontend: `http://localhost:5173` (Vite proxies `/api` to `http://localhost:5001`)
- Backend health check: `http://localhost:5001/api/health`

### 5. Verify lint, format, typecheck, tests, and build

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

---

## API Overview

All endpoints live under `/api` and return the uniform error envelope `{ error: { code, message, details? } }`:

- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Applications**: `GET /api/applications`, `POST /api/applications`, `GET /api/applications/stats`, `GET /api/applications/:id`, `PATCH /api/applications/:id`, `DELETE /api/applications/:id`

Full request/response contracts and status codes are documented in [docs/API.md](docs/API.md).

---

## Testing

- **Backend**: `51` tests across `8` Vitest suites (pure unit helpers, middleware/error mapping, Auth + Applications Supertest integration tests against `mongodb-memory-server`, and seed verification).
- **Frontend**: `29` tests across `4` Vitest + React Testing Library + MSW suites (UI primitives, Auth flows, Applications CRUD/URL filters/Board, Dashboard & shortcuts).

See [docs/TESTING.md](docs/TESTING.md) for the test strategy, Phase 8 audit log, and manual browser QA checklist.

---

## Screenshots

### Dashboard

![ApplyTrack Dashboard](docs/screenshots/dashboard.png)

Additional capture targets (once running `npm run dev` with `npm run seed --workspace=server`):

- `docs/screenshots/login.png` — Calm document-style login screen
- `docs/screenshots/list.png` — URL-synced database table with status/follow-up filters
- `docs/screenshots/board.png` — Six-column Kanban board with card status menu
- `docs/screenshots/form.png` — Create/edit application form with inline validation
- `docs/screenshots/detail.png` — Properties block, notes, and status history timeline
- `docs/screenshots/mobile.png` — Responsive drawer navigation and stacked list cards

---

## AI Development Experience

This project was built incrementally across 9 scoped phases (`Phase 0` through `Phase 8`) with contract-first documentation (`docs/API.md`) and verification gates after every phase. Selected entries recorded during development:

| Date       | Task                          | Prompt summary                                                                                                                           | What the AI produced                                                                                                                                                                                                            | What I verified / changed     | Outcome        |
| ---------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | -------------- |
| 2026-12-11 | Phase 1 (T-004, T-005, T-006) | Build backend foundation (env, db, logger, ApiError, validate, errorHandler, app, server, tests)                                         | Express 5 foundation in `server/src/`, `.env.example`, Vitest unit/Supertest suite (22 tests), and Phase 1 doc updates                                                                                                          | _(To be filled after review)_ | Pending review |
| 2026-12-11 | Phase 3 (T-010, T-011, T-012) | Implement Applications model, strict schemas, pure helpers, service, controller, routes, stats aggregation, and tests                    | `constants.ts`, `Application` model, Zod schemas, `application.service.ts`, controller/routes, 17 new unit & integration tests (50 total passing), and updated API/Architecture docs                                            | _(To be filled after review)_ | Pending review |
| 2026-12-12 | Phase 6 (T-018, T-019, T-020) | Implement Applications query hooks (optimistic updates), list/board/form/detail pages, and MSW applications tests                        | `api/applications.ts`, `hooks/useApplications.ts`, `application.schema.ts`, `ApplicationsPage`, `BoardPage`, `ApplicationFormPage`, `ApplicationDetailPage`, `routes.tsx`, and 6 MSW applications tests                         | _(To be filled after review)_ | Pending review |
| 2026-12-12 | Phase 8 (T-023, T-024)        | Run QA code audit + regression tests, build idempotent seed script, finalize docs (`TESTING`, `KNOWN_ISSUES`, `README`), and tag `1.0.0` | Fixed 5 QA audit bugs with 5 regression tests, added `server/src/seed.ts` + `seed.test.ts` (79 total tests passing), updated `TESTING.md`/`KNOWN_ISSUES.md`/`TODO.md`, finalized `README.md`, and added `1.0.0` changelog entry | _(To be filled after review)_ | Pending review |

---

## Known Limitations & Future Improvements

See [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) for documented MVP trade-offs, including:

- JWT persistence in `localStorage` (production upgrade: `httpOnly`, `Secure`, `SameSite` cookies + refresh rotation)
- No email verification or password reset flow
- Server UTC calendar evaluation for overdue/weekly buckets rather than per-user timezones
- Potential future enhancements: dark mode toggle, CSV export, multi-tab sync via BroadcastChannel, and email reminder digests

---

## License

[MIT](LICENSE)
