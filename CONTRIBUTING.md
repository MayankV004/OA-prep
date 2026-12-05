# Contributing & Maintainability Guide

Welcome to `oa-prep` (Next.js 16 / React 19 / TypeScript / MongoDB). These guardrails keep security boundaries consistent, client bundles clean, and components small enough to test and modify safely.

---

## 1. API Route Conventions (`app/api/**`)

Every Route Handler **must** wrap execution in one of the three explicit wrappers exported by [`lib/auth.ts`](lib/auth.ts):

| Wrapper | Use when | Guarantees |
| --- | --- | --- |
| `withAuth(req, fn)` | Authenticated user endpoints | Enforces valid session, rejects `disabled` and unverified (`!emailVerified`) accounts with `403`, adds OTel span + `Cache-Control: private, no-store`, and returns sanitized `500` errors with a `requestId`. |
| `withRole(req, 'admin', fn)` | Admin-only endpoints | Same guarantees as `withAuth`, plus enforces `role === 'admin'`. |
| `withPublic(req, purpose, fn)` | Intentionally public or custom-verified routes (webhooks, cron secrets, public catalogs) | Makes public exposure explicit and searchable while providing uniform telemetry and sanitized `500` responses. |

### Rules for API Routes
- Never call `auth.api.getSession()` manually as a substitute for `withAuth`/`withRole` on protected routes.
- When an admin mutation changes a user's `role` or `disabled` flag, call `invalidateUserSessionCache(userId)` from [`lib/auth.ts`](lib/auth.ts).
- Never return raw `err.message` or stack traces in `500` responses — let `withAuth`/`withRole`/`withPublic` build the error response and log via [`lib/telemetry/logger.ts`](lib/telemetry/logger.ts).
- Never use raw `console.*` (`no-console` is an ESLint error). Use `logger.{debug,info,warn,error}`.

---

## 2. Data-Fetching Conventions (`app/`, `components/`, `hooks/`)

All internal HTTP calls from UI code **must** go through typed wrappers in `lib/api/*.ts` backed by [`apiFetch`](lib/api/client.ts) and TanStack Query options in `lib/queries/*.ts`:

- **Reads:** Define reusable `queryOptions` helpers in `lib/queries/<feature>.ts` with keys from [`queryKeys`](lib/query-keys.ts).
- **Mutations:** Wrap calls in `lib/api/<feature>.ts` and invalidate the corresponding `queryKeys.*` (or update query cache cleanly) in `onSuccess`/`onSettled`.
- **No raw `fetch()`:** ESLint (`no-restricted-globals`) blocks raw `fetch()` inside `app/` (excluding `app/api/**`), `components/`, and `hooks/`. Server Components should query Mongoose models directly rather than calling internal API endpoints.

---

## 3. Code Organization & File-Size Guidelines

- **Pages (`app/**/page.tsx`):** Keep route entrypoints as thin composition layers (**target <= 200 lines**).
- **Feature Components & Hooks:** Aim for a **soft limit of 300 lines** per file in `app/`, `components/`, `hooks/`, and `lib/`. When a feature grows beyond that:
  - Extract stateful logic, timers, and queries into colocated `_hooks/use*.ts` hooks.
  - Split cohesive UI sections into colocated `_components/*.tsx` modules.
  - Use `useReducer` or small pure reducer helpers when multiple state variables transition together.
- **Type & Logging Hygiene:**
  - `@typescript-eslint/no-explicit-any`, `@typescript-eslint/no-unused-vars`, `react-hooks/exhaustive-deps`, and `no-console` are enforced as ESLint **errors**.
  - Share domain DTOs in `types/` or infer types from Mongoose/Zod schemas (`unknown` + narrowing at boundaries).
  - Note on Next.js 16: check [`AGENTS.md`](AGENTS.md) and `node_modules/next/dist/docs/` before relying on Next APIs that changed in v16.

---

## 4. Testing Expectations

- **Characterization First:** Before refactoring untested UI components or critical backend logic, write characterization tests first to lock in current behavior.
- **Critical Paths:** Money/checkout, webhook idempotency, OA grading/submission, environment parsing (`lib/config.ts`), and auth gates (`withAuth`/`withRole`) must have Vitest unit/integration tests under `tests/`.
- **Commands:**
  - `npx tsc --noEmit` — typecheck
  - `npm run lint` — ESLint across `app lib components models hooks types`
  - `npm run test` / `npm run test:coverage` — Vitest suite

---

## 5. Automated Guardrails (Pre-Commit & CI)

- **Pre-Commit Hook ([`.githooks/pre-commit`](.githooks/pre-commit)):** Installed automatically via `npm install` (`prepare` script sets `git config core.hooksPath .githooks`). Before a commit finishes, it runs:
  1. ESLint on staged files in scoped source directories.
  2. `npx tsc --noEmit` when TypeScript files are staged.
  3. An advisory warning if any staged UI/hook file exceeds 300 lines.
- **CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)):** Runs typecheck, ESLint (must pass with 0 errors), Vitest with coverage, production `next build`, and flags changed `.ts`/`.tsx` files over 300 lines with GitHub warning annotations.
