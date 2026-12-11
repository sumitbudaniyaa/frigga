# Known Issues & Limitations

This document records deliberate MVP trade-offs and known limitations.

## Architectural & Security Trade-Offs

1. **JWT stored in `localStorage` (ADR-003)**:
   - _Impact_: Simple stateless authentication for an SPA, but tokens in `localStorage` can be accessed by scripts if an XSS vulnerability is introduced.
   - _Mitigation_: React output escaping, `http(s)`-only `jobUrl` validation, Helmet headers, and short token expiry.
   - _Production upgrade_: Move access/refresh tokens to `httpOnly`, `Secure`, `SameSite` cookies.

## MVP Scope Boundaries

2. **No email verification or password reset flow**: Users register directly and log in with email + password; forgotten-password recovery is out of scope for MVP.
3. **Server timezone for date comparisons**: Overdue follow-up checks and Monday-start weekly aggregation buckets evaluate dates using UTC calendar days (`startOfUtcDay`, `getMondayUtc`, and MongoDB `$dateTrunc` with `timezone: 'UTC'`) rather than per-user timezone preferences.
4. **No real-time multi-tab synchronization**: Changes made in one browser tab reflect in another only when TanStack Query refetches (e.g., window focus or navigation).
5. **Board view column cap**: `BoardPage` requests up to `100` applications (`limit: 100`) to keep the Kanban board responsive; when a user has more than 100 applications, a status banner links them to the paginated `/applications` list view.
6. **Additional screenshot captures optional**: `docs/screenshots/dashboard.png` is included in the repository; the remaining optional views (`login`, `list`, `board`, `form`, `detail`, `mobile`) listed in `README.md` can be captured anytime while running `npm run dev` with `npm run seed --workspace=server`.
