# ApplyTrack Design System

## 1. Visual Direction

Minimal, calm, and **Notion-inspired**: a quiet document-like workspace where content comes first. Generous whitespace, muted secondary labels, thin 1px dividers used sparingly, subtle gray hover backgrounds, and zero heavy gradients or drop shadows on resting surfaces.

---

## 2. Design Tokens (`client/src/styles/tokens.css`)

### Colors

| Token                    | Value                    | Usage                                              |
| ------------------------ | ------------------------ | -------------------------------------------------- |
| `--color-text-primary`   | `#37352f`                | Headings, body text, table primary cells           |
| `--color-text-secondary` | `#787774`                | Subtitles, labels, muted dates, secondary metadata |
| `--color-text-tertiary`  | `#9b9a97`                | Placeholders, disabled text, minor captions        |
| `--color-bg-page`        | `#ffffff`                | Main canvas and cards                              |
| `--color-bg-subtle`      | `#f7f7f5`                | Sidebar background, table headers, subtle blocks   |
| `--color-bg-hover`       | `rgba(55, 53, 47, 0.06)` | Nav item hover, table row hover, ghost buttons     |
| `--color-border`         | `#e9e9e7`                | 1px dividers and subtle input borders              |
| `--color-accent`         | `#2383e2`                | Primary actions, links, keyboard focus rings       |
| `--color-danger`         | `#eb5757`                | Destructive buttons, validation errors             |

### Status Tag Tokens

Soft background + darker text (`4px` radius, `12–13px`, `padding: 2px 6px`, always paired with text):

| Status         | Background | Text      |
| -------------- | ---------- | --------- |
| `wishlist`     | `#e3e2e0`  | `#32302c` |
| `applied`      | `#d3e5ef`  | `#183347` |
| `interviewing` | `#fdecc8`  | `#402c1b` |
| `offer`        | `#dbeddb`  | `#1c3829` |
| `rejected`     | `#ffe2dd`  | `#5d1715` |
| `withdrawn`    | `#eee0da`  | `#442a1e` |

### Typography, Spacing, Radii, Shadows

- **Font family**: `Inter, system-ui, -apple-system, "Segoe UI", sans-serif`
- **Base size**: `15px–16px`, `line-height: 1.5`; page titles `32px–40px`, `font-weight: 700`
- **Spacing scale**: `4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`, `64px`
- **Radii**: `4px` (inputs, tags), `6px–8px` (cards, menus, modals)
- **Shadow (floating layers only — menus, modals, toasts)**:
  `0 0 0 1px rgba(15, 15, 15, 0.05), 0 3px 6px rgba(15, 15, 15, 0.1), 0 9px 24px rgba(15, 15, 15, 0.2)`

---

## 3. Layout Rules

- **App Shell (`AppLayout`)**:
  - Fixed left sidebar (`240px`, `#f7f7f5`) with brand icon/title, primary navigation (`Dashboard`, `Applications`, `Board`), `+ New application` action, and user menu at the bottom (user name + logout).
  - Nav items: `28–32px` height, `6px` radius, hover `rgba(55, 53, 47, 0.06)`, active item slightly darker background + `font-weight: 500`.
  - Main content centered with generous padding (`top ~64px`, sides `48–96px` on desktop), `max-width: 900px` for document/form pages and `max-width: 1200px` for list table and Kanban board.
- **Auth Shell (`AuthLayout`)**: Centered narrow document-style page without heavy card chrome.
- **Responsive (`< 768px`)**: Sidebar collapses into a top bar with slide-over drawer; applications table switches to stacked cards.

---

## 4. Components & UX Standards

- **Every async view** must implement:
  1. **Loading state**: Skeleton placeholders matching the final geometry.
  2. **Empty state**: Friendly prompt with a primary CTA (plus a "Clear filters" action when filters match zero rows).
  3. **Error state**: Clear error message with a **Try again** retry button.
- **Applications Table**: No vertical borders, thin horizontal dividers, clickable rows, status badge column, muted dates, top toolbar (`search`, `status`, `followUp`, `sort`).
- **Kanban Board**: One column per pipeline status with muted header + count, compact cards (`company` bold, `role` muted, follow-up date if present), and a card dropdown menu for quick status transitions.
- **Detail Page**: Document header (`company` title, `role` subtitle), Notion-style 2-column properties block, Notes section, Status timeline (dots + timestamps), Edit/Delete buttons (Delete always opens `ConfirmDialog`), and external job URL (`rel="noopener noreferrer"`).
- **Forms**: Labels stacked above controls, inline validation error in `--color-danger` below field, primary submit bottom-right, ghost cancel button.
- **Feedback**: Auto-dismissing bottom-right toasts for mutations and global session errors.
- **Accessibility**: Semantic HTML (`<main>`, `<nav>`, `<table>`, `<button>`), explicit `<label htmlFor>` associations, visible `:focus-visible` ring, modal focus trapping + `Escape` to close, WCAG AA contrast, never rely on color alone.

---

## 5. Implemented Primitives & Design Decisions (Phase 4)

- **Shared Primitives (`client/src/components/ui/`)**: `Button`, `Input`, `Textarea`, `Select`, `FormField`, `Badge`, `StatusTag`, `Modal` (focus trap + `Escape` + focus restoration), `ConfirmDialog`, `ToastProvider`/`useToast`, `Skeleton`, `EmptyState`, `ErrorState`, `Spinner`, `Menu` (arrow-key + `Escape` navigation).
- **Separate `ToastContext.ts` / `useToast.ts`**: Hook and context live outside `ToastProvider.tsx` so Vite Fast Refresh (`react-refresh/only-export-components`) stays clean without suppressing lint rules.
- **Showcase Route (`/dev/ui`)**: Temporary review route rendering all primitives and async states inside `AppLayout`.
