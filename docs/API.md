# ApplyTrack REST API Contract

> **Single source of truth** between `server` and `client`. Do not alter endpoints, payloads, or error formats without updating this document.

## Conventions

- **Base Path**: `/api` (routers are designed to be mountable under `/api/v1` later).
- **Content Type**: `application/json` (body size limit: `100kb`).
- **Authentication**: `Authorization: Bearer <jwt>` header for protected endpoints.
- **Resource Isolation**: Every application query is scoped to `req.userId`. Accessing a non-existent or non-owned application returns `404` (never `403`, so IDs cannot be enumerated).

### Standard Error Envelope

All error responses (`4xx` and `5xx`) share this structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "company": "Company is required"
    }
  }
}
```

### Status Codes

| Code  | Meaning                                                           |
| ----- | ----------------------------------------------------------------- |
| `200` | Success (read / update / login)                                   |
| `201` | Resource created (register / create application)                  |
| `204` | Deleted with empty response body                                  |
| `400` | Validation failed, invalid ObjectId, or malformed JSON            |
| `401` | Missing, invalid, or expired JWT, or bad login credentials        |
| `404` | Resource not found or not owned by the authenticated user         |
| `409` | Conflict (e.g., duplicate email on registration)                  |
| `413` | Request payload exceeds `100kb`                                   |
| `429` | Too many requests (auth rate limit)                               |
| `500` | Unexpected internal server error                                  |
| `503` | Service unavailable (e.g., `/api/health` when DB is disconnected) |

---

## Endpoints Overview

### Health

- `GET /api/health` (Public)
  - `200`: `{ "status": "ok", "db": true }`
  - `503`: `{ "status": "error", "db": false }`

### Auth

All auth endpoints enforce strict Zod request validation (unknown fields rejected). `POST /api/auth/register` and `POST /api/auth/login` are rate-limited (`20` requests per `15` minutes per IP outside `NODE_ENV=test`), returning `429 RATE_LIMIT_EXCEEDED` when exceeded.

#### `POST /api/auth/register` (Public)

- **Request body** (strict):
  ```json
  {
    "name": "Alice Johnson",
    "email": "alice@example.com",
    "password": "Password123"
  }
  ```
  - `name`: trimmed, 1–100 chars
  - `email`: trimmed, lowercased, valid email, max 254 chars
  - `password`: 8–72 chars, at least one letter and one number
- **`201 Created`**:
  ```json
  {
    "user": {
      "id": "674f1234567890abcdef1234",
      "name": "Alice Johnson",
      "email": "alice@example.com",
      "createdAt": "2026-12-11T14:00:00.000Z",
      "updatedAt": "2026-12-11T14:00:00.000Z"
    },
    "token": "<jwt>"
  }
  ```
- **`400 VALIDATION_ERROR`**: Invalid/missing fields or unrecognized keys with `{ details: { field: message } }`.
- **`409 CONFLICT`**: Email already registered (`{ error: { code: "CONFLICT", message: "An account with this email already exists", details: { email: "An account with this email already exists" } } }`).

#### `POST /api/auth/login` (Public)

- **Request body** (strict):
  ```json
  {
    "email": "alice@example.com",
    "password": "Password123"
  }
  ```
- **`200 OK`**:
  ```json
  {
    "user": {
      "id": "674f1234567890abcdef1234",
      "name": "Alice Johnson",
      "email": "alice@example.com",
      "createdAt": "2026-12-11T14:00:00.000Z",
      "updatedAt": "2026-12-11T14:00:00.000Z"
    },
    "token": "<jwt>"
  }
  ```
- **`401 INVALID_CREDENTIALS`**: Identical response whether the email does not exist or the password is wrong:
  ```json
  {
    "error": {
      "code": "INVALID_CREDENTIALS",
      "message": "Invalid email or password"
    }
  }
  ```

#### `GET /api/auth/me` (Protected — `Authorization: Bearer <token>`)

- **`200 OK`**:
  ```json
  {
    "user": {
      "id": "674f1234567890abcdef1234",
      "name": "Alice Johnson",
      "email": "alice@example.com",
      "createdAt": "2026-12-11T14:00:00.000Z",
      "updatedAt": "2026-12-11T14:00:00.000Z"
    }
  }
  ```
- **`401 UNAUTHORIZED`**: Missing Bearer header or deleted user account.
- **`401 TOKEN_EXPIRED`**: Expired JWT (`"Authentication token has expired"`).
- **`401 INVALID_TOKEN`**: Forged or malformed JWT (`"Invalid authentication token"`).

### Applications

All application endpoints require `Authorization: Bearer <token>`. Queries are scoped to `req.userId`, and accessing a missing or non-owned application returns `404 NOT_FOUND`.

#### `GET /api/applications`

- **Query parameters** (strict; empty strings treated as omitted):
  - `status`: `wishlist` | `applied` | `interviewing` | `offer` | `rejected` | `withdrawn`
  - `q`: search string (max 100 chars; regex-escaped, case-insensitive match across `company`, `role`, `location`)
  - `followUp`: `overdue` (`followUpDate < today UTC`) | `upcoming` (`today UTC <= followUpDate <= today + 7 days UTC`). Only matches active statuses (`applied`, `interviewing`).
  - `sort`: `updatedAt` | `-updatedAt` (default) | `appliedDate` | `-appliedDate` | `followUpDate` | `-followUpDate` | `company` | `-company` | `createdAt` | `-createdAt` (always paired with `_id` tiebreaker)
  - `page`: positive integer (default `1`)
  - `limit`: integer `1..100` (default `20`)
- **`200 OK`** (`statusHistory` is omitted from list items; `totalPages` is `0` when `total === 0`):
  ```json
  {
    "items": [
      {
        "id": "674f9876543210fedcba9876",
        "user": "674f1234567890abcdef1234",
        "company": "Linear",
        "role": "Senior Frontend Engineer",
        "location": "Remote",
        "jobUrl": "https://linear.app/careers",
        "source": "Company site",
        "salary": "$180k",
        "status": "applied",
        "appliedDate": "2026-12-10T00:00:00.000Z",
        "followUpDate": "2026-12-17T00:00:00.000Z",
        "notes": "Great engineering culture",
        "createdAt": "2026-12-10T10:00:00.000Z",
        "updatedAt": "2026-12-10T10:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 1,
      "totalPages": 1
    }
  }
  ```

#### `POST /api/applications`

- **Request body** (strict):
  - Required: `company` (1–150), `role` (1–150)
  - Optional: `location` (≤150), `jobUrl` (`http://` or `https://`, ≤2000), `source` (≤100), `salary` (≤100), `status` (default `wishlist`), `appliedDate` (ISO date), `followUpDate` (ISO date, must not precede `appliedDate` by UTC calendar day), `notes` (≤2000)
  - Setting `status: "applied"` without `appliedDate` auto-fills today's date server-side.
- **`201 Created`**:
  ```json
  {
    "application": {
      "id": "674f9876543210fedcba9876",
      "user": "674f1234567890abcdef1234",
      "company": "Linear",
      "role": "Senior Frontend Engineer",
      "status": "applied",
      "appliedDate": "2026-12-11T16:40:00.000Z",
      "statusHistory": [
        {
          "status": "applied",
          "changedAt": "2026-12-11T16:40:00.000Z"
        }
      ],
      "createdAt": "2026-12-11T16:40:00.000Z",
      "updatedAt": "2026-12-11T16:40:00.000Z"
    }
  }
  ```
- **`400 VALIDATION_ERROR`**: Unknown fields, invalid URL protocol (e.g., `javascript:`), or `followUpDate` before `appliedDate`.

#### `GET /api/applications/stats` _(registered before `/:id`)_

- **`200 OK`**:
  - `responseRate`: percentage (`0`–`100`, rounded to 1 decimal) calculated as `(interviewing + offer + rejected) / (total - wishlist)`. Returns `0` when non-wishlist total is `0`.
  - `overdueFollowUps`: count of `applied`/`interviewing` applications with `followUpDate < start of today UTC`.
  - `upcomingFollowUps`: next 5 `applied`/`interviewing` applications with `followUpDate >= start of today UTC`, sorted ascending by `followUpDate`.
  - `weeklyApplications`: 8 Monday-start UTC week buckets (`YYYY-MM-DD`) ordered oldest to newest using `appliedDate ?? createdAt`.
  ```json
  {
    "stats": {
      "total": 4,
      "byStatus": {
        "wishlist": 1,
        "applied": 1,
        "interviewing": 1,
        "offer": 1,
        "rejected": 0,
        "withdrawn": 0
      },
      "responseRate": 66.7,
      "overdueFollowUps": 1,
      "upcomingFollowUps": [
        {
          "id": "674f9876543210fedcba9876",
          "company": "Linear",
          "role": "Senior Frontend Engineer",
          "status": "interviewing",
          "followUpDate": "2026-12-15T00:00:00.000Z"
        }
      ],
      "weeklyApplications": [
        { "weekStart": "2026-10-19", "count": 0 },
        { "weekStart": "2026-10-26", "count": 0 },
        { "weekStart": "2026-11-02", "count": 1 },
        { "weekStart": "2026-11-09", "count": 0 },
        { "weekStart": "2026-11-16", "count": 1 },
        { "weekStart": "2026-11-23", "count": 0 },
        { "weekStart": "2026-11-30", "count": 1 },
        { "weekStart": "2026-12-07", "count": 1 }
      ]
    }
  }
  ```

#### `GET /api/applications/:id`

- **`200 OK`**: `{ "application": { ... } }` (includes full `statusHistory`).
- **`400 VALIDATION_ERROR`**: Malformed `:id` (must be 24-hex ObjectId).
- **`404 NOT_FOUND`**: Missing or owned by another user.

#### `PATCH /api/applications/:id`

- **Request body** (strict, partial, at least 1 field): Supports `null` or `""` to clear optional fields (`location`, `jobUrl`, `source`, `salary`, `appliedDate`, `followUpDate`, `notes`). Cross-checks `followUpDate >= appliedDate` against stored values. Appends to `statusHistory` only when `status` changes.
- **`200 OK`**: `{ "application": { ... } }` (includes updated `statusHistory`).
- **`400 VALIDATION_ERROR`** / **`404 NOT_FOUND`**.

#### `DELETE /api/applications/:id`

- **`204 No Content`**: Empty body.
- **`400 VALIDATION_ERROR`** / **`404 NOT_FOUND`**.
