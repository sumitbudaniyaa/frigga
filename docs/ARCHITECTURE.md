# ApplyTrack Architecture

## 1. System Overview

```mermaid
flowchart LR
  Browser["Browser (React + Vite SPA)"]
  Query["TanStack Query + Axios"]
  API["Express 5 REST API (/api)"]
  AuthMW["Auth & Zod Validation Middleware"]
  Service["Services Layer (Business Logic)"]
  DB[("MongoDB (Mongoose)")]

  Browser --> Query
  Query -->|"HTTPS / JSON + Bearer JWT"| API
  API --> AuthMW
  AuthMW --> Service
  Service --> DB
```

---

## 2. Backend Layered Architecture

Dependencies flow strictly in one direction:

`routes → middleware (auth, validate) → controllers → services → models`

| Layer          | Responsibility                                                                              | Forbidden                                        |
| -------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `routes/`      | Map HTTP method + path to middleware and controller                                         | Business logic, DB queries, response formatting  |
| `middleware/`  | Authenticate JWT (`requireAuth`), validate `req` with Zod (`validate`), handle 404 & errors | Business calculations                            |
| `controllers/` | Read `req.validated` and `req.userId`, call services, send HTTP status + JSON               | Direct Mongoose calls, `req`/`res` leak downward |
| `services/`    | Enforce ownership, business rules, date checks, aggregations, Mongoose operations           | Express `req`/`res` objects                      |
| `models/`      | Mongoose schema definitions, indexes, `pre('save')` hooks, `toJSON` transforms              | HTTP status codes                                |

`server/src/app.ts` constructs and exports the Express application without calling `app.listen()`. `server/src/server.ts` connects to MongoDB, starts the HTTP server, and registers `SIGINT`/`SIGTERM` graceful shutdown handlers.

---

## 3. Request Lifecycle

1. **Global Security & Parsing (`server/src/app.ts`)**:
   - `helmet()` sets security headers.
   - `cors({ origin: env.CLIENT_ORIGIN, credentials: true })` restricts browser origins.
   - `express.json({ limit: '100kb' })` parses JSON bodies; malformed JSON raises a `SyntaxError` (`entity.parse.failed`) and oversized bodies raise `entity.too.large` (`413`).
   - `pinoHttp` attaches request-scoped structured logging (`req.log`) with sensitive fields redacted.
2. **Health & Feature Routers**:
   - `GET /api/health` checks `isDatabaseConnected()` (`mongoose.connection.readyState === 1`), returning `200 { status: 'ok', db: true }` or `503 { status: 'error', db: false }`.
   - Feature routers (`/api/auth`, `/api/applications`) mount after `/api/health`.
3. **Auth & Validation Middleware**:
   - Protected routes run `requireAuth` (`req.userId`).
   - `validate({ params, query, body })` runs Zod `.safeParse()` on each configured target, stores typed outputs on `req.validated` (never mutating Express 5's read-only `req.query`), and forwards `ApiError.badRequest` with `{ field: firstMessage }` on failure.
4. **Controller → Service → Model Execution & Error Propagation**:
   - Controllers extract validated inputs and call services.
   - Because Express 5 automatically forwards both synchronous throws and rejected promises from async handlers, any `ApiError` thrown in a service (or Mongoose `ValidationError`, `CastError`, duplicate key `11000`, etc.) skips remaining route handlers without manual `try/catch` boilerplate and enters `errorHandler`.
5. **404 & Central Error Mapping (`server/src/middleware/errorHandler.ts`)**:
   - Unmatched routes reach `notFound`, which passes `ApiError.notFound(..., 'ROUTE_NOT_FOUND')` to `next(err)`.
   - `errorHandler` maps `ApiError`, `ZodError`, malformed JSON (`400`), oversized payload (`413`), Mongoose `ValidationError` (`400`), Mongoose `CastError` (`400`), Mongo `11000` (`409`), JWT errors (`401`), and unexpected errors (`500`, hiding internal messages when `NODE_ENV === 'production'`) into the single standard envelope `{ error: { code, message, details? } }`.

---

## 4. Folder Map

```text
applytrack/
├── server/
│   └── src/
│       ├── config/         # Zod-validated env vars & Mongoose connection
│       ├── constants.ts    # Shared statuses, sort fields, pipeline groups
│       ├── models/         # Mongoose User & Application models
│       ├── schemas/        # Zod schemas (strict validation)
│       ├── middleware/     # auth, validate, notFound, errorHandler
│       ├── routes/         # Express routers
│       ├── controllers/    # Thin HTTP adapters
│       ├── services/       # Business logic & Mongo queries
│       ├── utils/          # ApiError, logger, zodError helper
│       ├── types/          # Express augmentation & shared server types
│       ├── app.ts          # Express app factory (no listen)
│       └── server.ts       # Bootstraps DB + HTTP server + graceful shutdown
└── client/
    └── src/
        ├── api/            # Axios instance + typed endpoint calls
        ├── hooks/          # TanStack Query hooks
        ├── context/        # AuthProvider, ToastProvider
        ├── features/
        │   ├── auth/       # components/ & pages/
        │   ├── applications/
        │   └── dashboard/
        ├── components/ui/  # Reusable design-system primitives
        ├── layouts/        # AppLayout (sidebar) & AuthLayout
        ├── lib/            # constants, date formatting
        ├── styles/         # tokens.css & globals.css
        └── routes.tsx      # React Router route configuration
```

---

## 5. Data Model

```mermaid
erDiagram
  USER ||--o{ APPLICATION : owns
  APPLICATION ||--|{ STATUS_HISTORY_ENTRY : tracks

  USER {
    ObjectId _id PK
    string name
    string email UK "lowercase, trimmed"
    string password "bcrypt hash, select: false"
    datetime createdAt
    datetime updatedAt
  }

  APPLICATION {
    ObjectId _id PK
    ObjectId user FK "indexed"
    string company "max 150"
    string role "max 150"
    string location "optional, max 150"
    string jobUrl "http/https only, max 2000"
    string source "optional, max 100"
    string salary "optional, max 100"
    string status "enum, default: wishlist"
    datetime appliedDate "auto-filled on applied"
    datetime followUpDate "optional, >= appliedDate"
    string notes "optional, max 2000 chars"
    datetime createdAt
    datetime updatedAt
  }

  STATUS_HISTORY_ENTRY {
    string status "enum"
    datetime changedAt "default: Date.now"
  }
```

- **Compound index on `Application`**: `{ user: 1, status: 1, updatedAt: -1 }` optimizes user-scoped filtered list queries and status aggregations.
- **Updates via `load → assign → save()`**: Ensures Mongoose validators and the `pre('save')` hook run consistently (recording `statusHistory` on new docs or status changes, and auto-filling `appliedDate` when transitioning to `applied` without a date).
- **Dashboard aggregations**: `getApplicationStats` runs four parallel MongoDB operations scoped to `ObjectId(userId)`: status `$group` counts, overdue count for active statuses (`applied`, `interviewing`), next 5 upcoming follow-ups sorted ascending, and an 8-week Monday-start UTC `$dateTrunc` trend over `appliedDate ?? createdAt`.

---

## 6. Authentication Flow

```mermaid
sequenceDiagram
  actor User
  participant SPA as React Client
  participant API as Express API
  participant AuthMW as requireAuth
  participant DB as MongoDB

  User->>SPA: Submit login form
  SPA->>API: POST /api/auth/login { email, password }
  API->>DB: Find user by lowercase email (+password)
  DB-->>API: User document
  API->>API: bcrypt.compare(password, hash)
  API-->>SPA: 200 { user, token (JWT) }
  SPA->>SPA: Save token in localStorage & AuthContext

  Note over SPA,API: Subsequent protected request
  SPA->>API: GET /api/applications (Authorization: Bearer token)
  API->>AuthMW: Verify JWT signature & expiry
  AuthMW-->>API: Attach req.userId
  API->>DB: Query applications scoped by { user: req.userId }
  DB-->>API: Owned applications
  API-->>SPA: 200 { items, pagination }

  Note over SPA,API: Expired or invalid token
  SPA->>API: GET /api/... (expired Bearer token)
  API-->>SPA: 401 { error: { code: "TOKEN_EXPIRED" | "UNAUTHORIZED" } }
  SPA->>SPA: Clear session & redirect to /login
```
