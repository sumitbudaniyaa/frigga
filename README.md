# ApplyTrack

A calm, private job application tracker built with the MERN stack and TypeScript (strict mode). ApplyTrack gives individual job seekers one clean workspace to log every application, track status transitions, manage follow-up reminders, and visualize their hiring pipeline end-to-end.

![ApplyTrack Dashboard](assets/dashboard.png)

---

## 1. Features and Functionality

- **Private Authentication & Session Persistence**: Register, login, logout, automatic session restore via `/api/auth/me`, global `401` session expiry handling, and strict per-user data isolation.
- **Applications CRUD & Validation**: Log company, role, location, job URL (`http`/`https` validated), referral source, salary range, status, applied date, follow-up date, and notes (up to 2,000 characters), with matching Zod validation on client and server.
- **Status Pipeline & Server-Side History**: Track applications across `wishlist` → `applied` → `interviewing` → `offer` / `rejected` / `withdrawn`. Transitioning to `applied` auto-fills `appliedDate` if blank, and every status change appends to an immutable server-side `statusHistory` timeline.
- **Searchable, Shareable List View**: URL-synced debounced search across company, role, and location (`q`), status & follow-up (`overdue` / `upcoming`) filters, sortable columns, pagination, and responsive stacked mobile cards.
- **Kanban Board View**: Six status columns with counts and instant one-click optimistic status changes from card action menus (with automatic rollback on error).
- **Document-Style Detail View**: Clean properties summary, notes, status transition timeline, quick status selector, safe external job links, inline edit, and modal-confirmed delete.
- **Dashboard Analytics & Visual Pipeline Flow**:
  - Top-line metrics (`Total applications`, `Applied`, `Interviewing`, `Offers`, and `Response rate = (interviewing + offer + rejected) / (total - wishlist)`).
  - Interactive SVG **Pipeline flow** chart branching from total applications into every stage with share percentages and clickable stage filters.
  - **Needs attention** panel highlighting overdue follow-ups and the next 5 upcoming follow-ups, alongside an accessible 8-week Monday-start application bar chart.
- **Keyboard Shortcuts**: Press `N` to create a new application or `/` to focus search (automatically ignored when typing inside inputs, textareas, selects, or open modals).

---

## 2. Technologies Used

- **Monorepo & Language**: npm workspaces (`server`, `client`), Node.js `20+`, TypeScript (`strict` mode)
- **Backend (`server/`)**: Express 5, MongoDB + Mongoose, Zod, JWT (`jsonwebtoken`) + `bcrypt`, Helmet, CORS, `express-rate-limit`, Pino + `pino-http`
- **Frontend (`client/`)**: React 19, Vite, TypeScript, React Router, TanStack Query, React Hook Form + `@hookform/resolvers` + Zod, Axios interceptors, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`
- **Testing**: Vitest, Supertest, `mongodb-memory-server`, React Testing Library, Mock Service Worker (MSW)
- **Tooling & CI**: ESLint 10 flat config, Prettier, EditorConfig, Husky + `lint-staged`, GitHub Actions (`.github/workflows/ci.yml`)

---

## 3. Application Architecture

### Backend Layered Flow

The API server follows a strict one-directional dependency chain:

`routes → middleware (requireAuth, validate) → controllers → services → models`

- **`routes/`**: Endpoint wiring, route-level rate limiting, and ordering (e.g., `/api/applications/stats` mounted before `/:id`).
- **`middleware/`**: `requireAuth` (verifies `Bearer` JWTs and distinguishes `TOKEN_EXPIRED` vs `INVALID_TOKEN`), Zod `validate()` storing parsed `params`/`query`/`body` onto `req.validated` (keeping Express 5's read-only `req.query` untouched), and centralized `errorHandler` normalizing all errors to `{ error: { code, message, details? } }`.
- **`controllers/` & `services/`**: Thin HTTP handlers delegating business logic and user-scoped Mongoose queries; partial updates use **load → assign → `save()`** so pre-save hooks maintain `statusHistory` and cross-check `followUpDate >= appliedDate`.
- **`app.ts` & `server.ts`**: Express app factory exported separately from DB connection/listening so integration tests import `createApp()` cleanly without binding network ports prematurely.

### Frontend Structure

- **`api/`**: Typed Axios instance attaching stored JWTs, handling global `401` session expiry, and normalizing API/field errors.
- **`hooks/`**: TanStack Query cache hierarchy (`applicationKeys`) with optimistic updates, rollback on failure, and targeted cache invalidation.
- **`features/` & `components/ui/`**: Feature modules (`auth`, `applications`, `dashboard`, `not-found`) backed by accessible UI primitives (`Button`, `Input`, `Select`, `Modal`, `Menu`, `Toast`, `StatusTag`, `Skeleton`, `EmptyState`, `ErrorState`).

### Project Structure

```text
applytrack/
├── .github/workflows/ci.yml      # Lint, typecheck, test, and build CI
├── LICENSE                       # MIT License
├── package.json                  # npm workspaces root scripts & lint-staged config
├── assets/                       # README application screenshots
├── server/
│   ├── .env.example
│   ├── src/
│   │   ├── config/               # Zod env validation & Mongoose lifecycle
│   │   ├── controllers/          # HTTP request/response shaping
│   │   ├── middleware/           # JWT auth, Zod validate, centralized error handler
│   │   ├── models/               # User & Application schemas + pre-save hooks
│   │   ├── routes/               # /api/auth & /api/applications routers
│   │   ├── schemas/              # Strict Zod validation schemas
│   │   ├── services/             # Business logic, pure filter/stats helpers, DB queries
│   │   ├── utils/                # Pino logger, ApiError, Zod issue formatter
│   │   ├── app.ts                # Express app factory
│   │   ├── seed.ts               # Idempotent demo user + 15 sample applications
│   │   └── server.ts             # DB connect, listen, SIGINT/SIGTERM graceful shutdown
│   └── tests/                    # 51 unit & Supertest/mongodb-memory-server tests
└── client/
    ├── .env.example
    └── src/
        ├── api/                  # Axios client & typed API modules
        ├── components/ui/        # Accessible Tailwind UI primitives
        ├── context/              # AuthProvider session restore & ToastProvider
        ├── features/             # auth, applications, dashboard, not-found
        ├── hooks/                # TanStack Query hooks, keyboard shortcuts, document title
        ├── layouts/              # AppLayout (responsive sidebar) & AuthLayout
        ├── lib/                  # Status constants & UTC-safe date formatters
        ├── styles/               # globals.css (Tailwind v4 entry + @theme tokens)
        └── routes.tsx            # PublicOnlyRoute & ProtectedRoute route tree
```

---

## 4. Setup and Installation Instructions

### Prerequisites

- **Node.js** `>= 20` (`.nvmrc` specifies `20`)
- **npm** `>= 10`
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/applytrack`) or a MongoDB Atlas connection string

### Steps

1. **Clone the repository and install dependencies**

   ```bash
   git clone https://github.com/sumitbudaniyaa/frigga.git applytrack
   cd applytrack
   npm install
   ```

2. **Create environment files from examples**

   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

   Set a strong random `JWT_SECRET` (at least 32 characters, e.g., `openssl rand -hex 32`) in `server/.env`, and update `MONGODB_URI` if using MongoDB Atlas. _(On macOS, `PORT=5001` avoids conflict with AirPlay Receiver on port `5000`.)_

3. **(Optional) Seed demo data**

   ```bash
   npm run seed --workspace=server
   ```

   Creates demo user `demo@applytrack.dev` (password `DemoPassword123`, name `Alex Rivera`) with 15 applications across all 6 stages and follow-up states.

---

## 5. Instructions to Run the Application

### Development Mode

Start MongoDB (e.g., `brew services start mongodb-community`), then run both workspaces together from the repository root:

```bash
npm run dev
```

- **Frontend**: `http://localhost:5173` (Vite proxies `/api` to `http://localhost:5001`)
- **Backend health check**: `http://localhost:5001/api/health`

### Verification & Production Build

```bash
npm run lint
npm run format:check
npm run typecheck
npm test          # Runs 51 server tests + 29 client tests (80 total; no .env required)
npm run build
npm start --workspace=server
```

---

## 6. Screenshots

### Dashboard & Pipeline Flow

![ApplyTrack Dashboard](assets/dashboard.png)

### Applications Table

![Applications Table](assets/application.png)

### Kanban Board

![Kanban Board](assets/board.png)

### New Application Form

![New Application Form](assets/newapplication.png)

### Login & Sign Up

![Login Screen](assets/login.png)

![Sign Up Screen](assets/signup.png)

---

## 7. AI Development Experience — Using Code0

**Code0 (CodeZero)** is a local-first AI engineering workspace and context platform designed around **"Context first. Then code."** Rather than treating prompts in isolation or uploading raw source code externally, Code0 indexes the repository locally into a unified code graph, exposes execution-mode guardrails (**Planned** vs **Normal/Auto** modes so changes require an approved plan before touching files), maps end-to-end feature flows across boundaries, and pairs agent workflows with an integrated **Visual Git Tree** inside VS Code.

During the build of **ApplyTrack**, Code0 supported a structured, full-stack workflow across the `server/` and `client/` npm workspaces:

- Keeping backend Express routes, Zod validation schemas, Mongoose hooks, and frontend React Hook Form + TanStack Query layers synchronized without cross-layer leaks.
- Reviewing step-by-step implementation plans prior to modifying shared API contracts or database models.
- Maintaining local-first security by keeping source code, `.env` secrets, and build artifacts properly separated from versioned Git commits.

---

## 8. Five Specific Tasks Accomplished with Code0

1. **Cross-Layer Feature Mapping for Auth & User Isolation**: Mapped the complete authentication flow across [auth.service.ts](server/src/services/auth.service.ts), [auth.ts](server/src/middleware/auth.ts), [client.ts](client/src/api/client.ts), and [AuthProvider.tsx](client/src/context/AuthProvider.tsx) so timing-safe `401` login failures, token expiration redirects, and `req.userId` query scoping stayed consistent across client and server.
2. **End-to-End Flow Tracing for Zod Validation & Express 5 Error Handling**: Traced request validation from client form schemas through Express 5's read-only `req.query` (`req.validated` in [validate.ts](server/src/middleware/validate.ts)) into [errorHandler.ts](server/src/middleware/errorHandler.ts), guaranteeing every validation failure maps cleanly to `{ error: { code, message, details } }`.
3. **Planned-Mode Design of Application Updates & `statusHistory` Hooks**: Used Code0's step-by-step planning workflow before editing [Application.ts](server/src/models/Application.ts) and [application.service.ts](server/src/services/application.service.ts) to enforce `load → assign → save()`, preserve immutable `statusHistory` entries, auto-fill `appliedDate`, and cross-check `followUpDate >= appliedDate`.
4. **End-to-End Pipeline Flow Chart & Optimistic UI Cache Sync**: Connected MongoDB aggregation buckets (`$dateTrunc` weekly counts and per-status totals in `getApplicationStats`) to the custom SVG Sankey [VisualPipeline.tsx](client/src/features/dashboard/components/VisualPipeline.tsx) and optimistic rollback mutations in [useApplications.ts](client/src/hooks/useApplications.ts).
5. **Pre-Release Audit, Regression Tests & Visual Git Boundary Hygiene**: Leveraged Code0's Visual Git review and repository-wide symbol checks to catch 5 edge-case UX bugs (transient `/auth/me` 5xx recovery, background refetch form-reset guards, out-of-range pagination recovery, board truncation notices, and menu keyboard focus), pair each with a Vitest regression test (`80` total tests), and keep `.env` secrets and internal notes untracked.

---

## Known Limitations

- **JWT in `localStorage`**: Chosen for MVP simplicity; the production upgrade path is short-lived access tokens with `httpOnly`, `Secure`, `SameSite` refresh cookies.
- **No email verification or password reset**: Direct email/password registration and login only.
- **UTC calendar evaluation**: Overdue follow-ups and weekly trend buckets evaluate dates in UTC (`startOfUtcDay` / `$dateTrunc`) rather than per-user timezones.
- **No real-time multi-tab push**: Changes across open browser tabs sync when TanStack Query refetches on focus or navigation.

---

## License

[MIT](LICENSE)
