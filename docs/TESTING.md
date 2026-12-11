# ApplyTrack Testing Strategy & Verification Log

## 1. Test Pyramid & Tooling

| Layer                         | Scope                                                                                                                                               | Tooling                                          |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| **Backend Unit Tests**        | Env validation, Zod `validate` middleware, `errorHandler` mapping, pure helpers (`buildListFilter`, `parseSort`, `buildWeeklyTrend`, `escapeRegex`) | `vitest`                                         |
| **Backend Integration Tests** | Express routes + middleware + services + Mongoose models + `seedDemoData` against in-memory MongoDB                                                 | `vitest` + `supertest` + `mongodb-memory-server` |
| **Frontend Component Tests**  | UI primitives (`Button`, `FormField`, `Modal`, `StatusTag`, `Menu`), Auth/Applications/Dashboard/404 pages with mocked API                          | `vitest` + `@testing-library/react` + `msw`      |
| **Manual / Browser QA**       | End-to-end flows, responsive layout (`<768px`), keyboard accessibility                                                                              | Local dev (`npm run dev`)                        |

---

## 2. How to Run Tests

```bash
# Run all workspace tests
npm test

# Backend tests only
npm test --workspace=server

# Frontend tests only
npm test --workspace=client

# Full verification pipeline (same as CI)
npm run lint && npm run format:check && npm run typecheck && npm test && npm run build
```

---

## 3. Suite Summary (79 Tests Total)

| Workspace | File                                                        | Count | Coverage Focus                                                                                       |
| --------- | ----------------------------------------------------------- | ----- | ---------------------------------------------------------------------------------------------------- |
| `server`  | `tests/env.test.ts`                                         | 4     | Startup env schema validation & defaults                                                             |
| `server`  | `tests/validate.test.ts`                                    | 3     | Body/query/params Zod validation & `req.validated`                                                   |
| `server`  | `tests/errorHandler.test.ts`                                | 10    | Standard error shape mapping (Zod, Mongoose, E11000, JWT, 500 redaction)                             |
| `server`  | `tests/application.helpers.test.ts`                         | 9     | `escapeRegex`, `buildListFilter`, `parseSort`, `buildWeeklyTrend`                                    |
| `server`  | `tests/app.test.ts`                                         | 5     | `/api/health` (200/503), 404 JSON, malformed JSON 400, >100kb 413                                    |
| `server`  | `tests/auth.test.ts`                                        | 11    | Register, duplicate email 409, identical login 401, `/me` token/deleted user checks                  |
| `server`  | `tests/applications.test.ts`                                | 8     | CRUD, `statusHistory`, date cross-check, user isolation, filters/sort/pagination, stats              |
| `server`  | `tests/seed.test.ts`                                        | 1     | Idempotent `seedDemoData()` creating demo user + 15 apps across all 6 statuses                       |
| `client`  | `src/components/ui/__tests__/ui.test.tsx`                   | 8     | `Button`, `FormField`, `Modal` Esc/focus trap, `StatusTag`, `Menu` focus on open                     |
| `client`  | `src/features/auth/__tests__/auth.test.tsx`                 | 7     | Validation, login redirect, 401/400 mapping, session restore, 500 retry preservation                 |
| `client`  | `src/features/applications/__tests__/applications.test.tsx` | 9     | URL filters, validation, create/delete modal, error retry, dirty-form guard, empty page & board >100 |
| `client`  | `src/features/dashboard/__tests__/dashboard.test.tsx`       | 4     | Stats/upcoming/chart render, onboarding state, `N`/`/` shortcuts, 404 page                           |

---

## 4. Phase 8 QA Audit Findings & Fixes

| #   | Location                                                                      | Finding                                                                                                                          | Resolution & Regression Test                                                                                  |
| --- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1   | `client/src/context/AuthProvider.tsx` (`:73-77`)                              | Transient 5xx/network failure on `/auth/me` cleared the stored JWT and logged the user out                                       | Clear token/session only on HTTP `401`; render `ErrorState` with `"Try again"` otherwise (`auth.test.tsx`)    |
| 2   | `client/src/features/applications/pages/ApplicationFormPage.tsx` (`:133-137`) | Background query refetches re-ran `reset(...)`, discarding unsaved edits                                                         | Track hydrated application ID with `initializedIdRef` so initial data hydrates once (`applications.test.tsx`) |
| 3   | `client/src/features/applications/pages/ApplicationsPage.tsx` (`:203-227`)    | Navigating directly to an out-of-range `?page=` showed `"No matching applications"` with filter reset instead of page 1 recovery | Detect `pagination.total > 0 && items.length === 0` and offer `"Go to page 1"` (`applications.test.tsx`)      |
| 4   | `client/src/features/applications/pages/BoardPage.tsx` (`:92-95`)             | Board view fetches `limit: 100`; >100 applications truncated silently                                                            | Show a non-blocking `role="status"` notice linking to `/applications` (`applications.test.tsx`)               |
| 5   | `client/src/components/ui/Menu.tsx` (`:41-67`)                                | Opening a card status menu left keyboard focus on the trigger button rather than moving into the menu                            | Focus the first enabled `[role="menuitem"]` via `requestAnimationFrame` on open (`ui.test.tsx`)               |

---

## 5. Manual QA Checklist _(run locally via `npm run dev`)_

- [ ] Register a new account and verify redirect to dashboard
- [ ] Log out and log back in; refresh page to confirm session restore
- [ ] Wrong password and unknown email display generic authentication error
- [ ] Expired/invalid token triggers session-expired toast and redirects to `/login`
- [ ] Create, edit, and delete an application (confirm modal appears before delete)
- [ ] Client and server validation errors (e.g., `javascript:` URL, `followUpDate < appliedDate`) display cleanly under fields
- [ ] Search, status filter, follow-up filter, sort, and pagination update URL query params and survive page reload
- [ ] Changing status from List, Board, and Detail page updates status history and dashboard counts
- [ ] Dashboard counts, response rate, overdue count, next 5 follow-ups, and 8-week chart match database state
- [ ] User isolation verified using two separate accounts (Account B sees none of Account A's data or stats)
- [ ] Backend offline shows friendly error states with working "Try again" recovery
- [ ] Mobile layout (`<768px`): sidebar drawer and stacked application cards work cleanly
- [ ] Keyboard navigation: Tab focus rings visible, `Esc` closes modals, `N` / `/` shortcuts work outside inputs

---

## 6. Verification Results Log

| Phase   | Checks Run                                                                               | Result | Notes                                                                                                                           |
| ------- | ---------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Phase 0 | `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build` | Passed | Initial monorepo skeleton & tooling setup verified                                                                              |
| Phase 1 | `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build` | Passed | 22 server tests passed across 4 files (`env`, `validate`, `errorHandler`, `app`)                                                |
| Phase 2 | `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build` | Passed | 33 server tests passed across 5 files (added 11 auth integration tests with `mongodb-memory-server`)                            |
| Phase 3 | `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build` | Passed | 50 server tests passed across 7 files (added 9 pure helper unit tests + 8 Applications CRUD/isolation/stats integration tests)  |
| Phase 4 | `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build` | Passed | 50 server tests + 7 client UI component tests passed (57 total) and Vite production build succeeded                             |
| Phase 5 | `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build` | Passed | 50 server tests + 13 client tests passed (63 total; added 6 MSW auth tests)                                                     |
| Phase 6 | `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build` | Passed | 50 server tests + 19 client tests passed (69 total; added 6 MSW applications UI tests)                                          |
| Phase 7 | `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build` | Passed | 50 server tests + 23 client tests passed (73 total; added 4 MSW dashboard/shortcuts/404 tests)                                  |
| Phase 8 | `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build` | Passed | 51 server tests (8 files) + 28 client tests (4 files) passed (79 total; added 5 audit regression tests + seed integration test) |
