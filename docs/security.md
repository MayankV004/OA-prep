# Security

BigO handles private study notes, user progress, admin management, code execution, payment webhooks, and email notifications. This document outlines the active security controls, auth boundaries, sanitization rules, and known implementation constraints.

## 1. Authentication

- **Better Auth** (`lib/auth.ts`) with the native MongoDB driver adapter (`mongodbAdapter`), supporting email/password registration & sign-in plus Google/GitHub OAuth.
- **Session cookie attributes**: Managed by BetterAuth (`HttpOnly`, `SameSite=Lax`, and `Secure` over HTTPS).
- **In-memory session cache (`lib/auth.ts`)**: `getCachedSession()` caches resolved BetterAuth sessions for 60 seconds keyed by SHA-256 of cookie/authorization headers (max 5,000 entries LRU-trimmed).
- **Mandatory OTP Email Verification**: Unverified email accounts are routed to `/verify-email` to confirm a 6-digit SHA-256 hashed OTP code stored in `OTPVerification` (`10`-minute MongoDB TTL, max `5` verification attempts, 60-second resend cooldown).
- **Disabled User Control**: Accounts marked `disabled: true` are rejected by `(app)/layout.tsx` and `withAuth()`.

## 2. Role Gates & Authorization

Implemented via helpers in `lib/auth.ts`:

- `withAuth(req, fn)`: Verifies an active session, enforces `emailVerified` and `!disabled`, and passes `{ userId, role }`. Attaches `Cache-Control: private, no-store, no-cache, must-revalidate` unless custom cache headers were set.
- `withRole(req, "admin", fn)`: Requires `role === "admin"`, returning HTTP `403` otherwise.
- **Route Boundary Nuance**: Endpoints under `app/api/oa/**` (`execute`, `assessments`, `assessments/[slug]/start`, `assessments/[slug]/submit`, `submissions/[submissionId]`) call `auth.api.getSession()` directly rather than `withAuth()`, so they verify session authentication but do not independently re-run `withAuth()`'s `disabled`/`emailVerified` checks.

Ownership checks in service/route handlers:
- Standard user reads/mutations scope queries to the authenticated `userId` (`targetUserId !== userId && role !== 'admin'` throws `403`).

## 3. Request Proxy (`proxy.ts`)

`proxy.ts` acts as the Next.js 16 request proxy matcher:
- Matches `/api/:path*` and `PROTECTED_PREFIXES`: `/dashboard`, `/subjects`, `/dsa`, `/interview`, `/cheatsheets`, `/non-standard`, `/cp`, `/advanced`, `/search`, `/admin`.
- On `PROTECTED_PREFIXES`, checks only for session cookie presence (`better-auth.session_token` or `__Secure-better-auth.session_token`) and redirects missing cookies to `/sign-in`. Full session validation, verification, disabled status, and admin role checks happen inside `(app)/layout.tsx`, `(admin)/admin/layout.tsx`, and API handlers. (Routes outside `PROTECTED_PREFIXES`, such as `/oa`, `/pricing`, and `/profile`, rely on `(app)/layout.tsx`.)
- On `/api/*`, enforces an Upstash Redis fixed-window limit of `100` requests per minute per client IP (`fail-open` when Redis is unconfigured).

## 4. Markdown XSS Mitigation

User notes, cheat sheets, AI revision notes, and subject topics are rendered via Markdown.

- `react-markdown` pairs with `rehype-sanitize` and `remark-gfm` in `components/markdown/View.tsx`.
- `@uiw/react-md-editor` handles sanitized editing/preview.
- Arbitrary HTML `<script>`, `<iframe>`, `<object>`, `<embed>`, and inline event handlers are stripped before DOM rendering.

## 5. Security Headers & CSP

Configured globally in `next.config.mjs`:
- `Content-Security-Policy`: `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: https: blob:; font-src 'self' https: data:; connect-src 'self' https:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; object-src 'none';`
- `Permissions-Policy`: `camera=(self), microphone=(self), geolocation=(), payment=(self)`
- `Cross-Origin-Opener-Policy`: `same-origin-allow-popups` (for OAuth flows)
- `Strict-Transport-Security`: `max-age=63072000; includeSubDomains; preload`
- `X-Frame-Options`: `DENY`
- `X-Content-Type-Options`: `nosniff`
- `Referrer-Policy`: `strict-origin-when-cross-origin`
- `X-XSS-Protection`: `1; mode=block`
- `X-DNS-Prefetch-Control`: `on`

## 6. Secrets Management

- Environment configuration is centralized in `lib/config.ts` and read from `.env.local` (dev) or deployment secrets (prod).
- Sensitive credentials (`MONGODB_URI`, `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `CASHFREE_CLIENT_SECRET`, `CLOUDFLARE_R2_*`, `NVIDIA_API_KEY`, `GROQ_API_KEY`, `JUDGE0_*`, `CRON_SECRET`, `QSTASH_*`) are excluded from version control via `.gitignore`.

## 7. Online Assessment & Anti-Cheat Controls

- **In-Browser Biometric Execution**: Webcam streams stay on the client; TensorFlow.js (`@tensorflow-models/blazeface` + `@tensorflow-models/coco-ssd`) and Web Audio FFT processing run inside the browser (`components/oa/ProctorCameraPip.tsx`).
- **Evidence Upload Storage**: `lib/proctor/storage.ts` provides zero-dependency AWS SigV4 `PUT` signing to private Cloudflare R2 buckets (`CLOUDFLARE_R2_*`), though the live exam page (`app/(app)/oa/[slug]/test/page.tsx`) currently logs telemetry events without calling `uploadProctorSnapshot`. Separately, `POST /api/upload` is restricted to admins (`withRole('admin')`, magic-byte verified PNG/JPEG/WebP/GIF, max `2MB`, stored in `public/uploads/`).
- **Browser Containment Signals**: HTML5 fullscreen mode, `visibilitychange` focus monitoring, and Monaco paste interception (bypassable only if `NEXT_PUBLIC_ALLOW_COPY_PASTE=true`).

## 8. Payment Security & Webhook Verification

- **Cashfree HMAC Signature Validation**: `/api/webhooks/cashfree` verifies `x-webhook-signature` and `x-webhook-timestamp` against the exact raw body using `CASHFREE_CLIENT_SECRET`, rejects webhooks older than `10` minutes, and deduplicates raw-body SHA-256 hashes in `ProcessedWebhookEvent` (90-day TTL).
- **Server-Side Checkout & Verification**: `/api/checkout` computes dynamic prices and discounts server-side; `/api/checkout/verify-session` checks Cashfree Order/Subscription status directly and confirms `tags.userId === sessionUserId`.
- **Development Bypass Guard**: `GET /api/checkout/mock-confirm` validates session ownership (`session.user.id === targetUserId`) and returns HTTP `404` in production unless `PAYMENT_PROVIDER=mock` is explicitly set.
- **PCI-DSS Scope**: Raw payment instruments never touch BigO servers; checkout runs inside Cashfree's hosted JS SDK (`https://sdk.cashfree.com/js/v3/cashfree.js`).

## 9. Sandboxed Code Execution & Fixed-Window Rate Limiting

- **Container Execution**: C++, Python, and Java code executes inside Docker Piston (`CODE_RUNNER_URL`) or Judge0 (`JUDGE0_API_URL` / RapidAPI), degrading to a deterministic mock evaluator (`lib/runner/mock-fallback.ts`) when offline. *(Note: `docker-compose.runner.yml` sets `privileged: true` on the local Piston container for isolate cgroup nesting in development).*
- **Fixed-Window Redis Rate Limits (`lib/rate-limit.ts`)**: Uses Upstash Redis `INCR` + `PEXPIRE` fixed-window counters (failing open when Redis is absent):
  - Global `/api/*` edge proxy (`proxy.ts`): `100` req/min per IP
  - BetterAuth DB rate limits (`lib/auth.ts`): `100` req/60s global, `5` req/60s on `/sign-in/email` and `/sign-up/email`
  - `POST /api/oa/execute`: `12` req/min per `userId`
  - `POST /api/promo/validate`: `15` req/min per IP
  - `POST /api/auth/otp/send`: `5` req/10min per IP (+ `60s` email cooldown)
  - `POST /api/auth/otp/verify`: `10` req/10min per IP (+ `5` max attempts per OTP)
  - `POST /api/invites/:token/accept`: `5` req/min per IP
  - `POST /api/upload`: `10` req/min per admin `userId`
  - `POST /api/feedback`: `5` req/24h enforced via both Upstash Redis and MongoDB count fallback
  - `POST /api/contests/subscription` (`action: 'test'`): `3` req/hour per `userId`
- **Admin Mutation Validation**: Admin routes (`/api/admin/assessments`, `/api/admin/billing`, `/api/admin/promos`, `/api/admin/content/patterns`, `/api/admin/content/non-standard`, `/api/admin/content/topics`, `/api/admin/proctoring`, `/api/admin/system/runner`) enforce admin role checks and input validation.

## 10. AI Revision Notes & Prompt Controls

- **Entitlement Gate**: `POST /api/problems/ai-notes` enforces an active Pro plan (`isPro`) or `admin` role via `getUserEntitlement(userId)`, returning `403 UPGRADE_REQUIRED` otherwise.
- **Prompt Framing & Sanitization**: User draft notes are length-bounded and wrapped inside strict Markdown prompt instructions; rendered output passes through `rehype-sanitize` client-side.
- **Model Failover**: Failover chain runs `NVIDIA NIM` → `Groq` → `Hugging Face` → deterministic Markdown synthesizer.

## 11. Spaced Repetition & Data Isolation

- `POST /api/problems/revision`, `GET /api/problems/revision`, and `POST /api/questions/:id/progress` derive `userId` exclusively from verified session credentials.
- Review interval shifts (`struggled`: 2d, `good`: 7d, `mastered`: 30d; flashcards: 1d, 3d, 7d, 21d) are computed server-side.
- Only admin accounts can publish system flashcards (`isSystem: true`).

## 12. Scheduled Cron & Worker Authentication

- **Bearer Cron Secret**: `/api/cron/contest-alerts`, `/api/cron/contests-sync`, `/api/cron/user-contests-sync`, and `/api/cron/revision-alerts` fail closed in production unless `Authorization: Bearer $CRON_SECRET` matches `env.CRON_SECRET`.
- **QStash Signature Verification**: `/api/workers/email` verifies incoming `upstash-signature` headers using `@upstash/qstash` `Receiver` (`QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY`), failing closed in production if missing.

## 13. Privacy, Analytics & Cookie Notice

- `CookieConsentBanner` (`components/legal/CookieConsentBanner.tsx`) records user preferences (`necessary`, `analytics`, `marketing`) under `localStorage` key `BIGO_COOKIE_CONSENT_V1`.
- `AnalyticsProvider` (`components/analytics/AnalyticsProvider.tsx`) mounts GA4 (`NEXT_PUBLIC_GA_ID`) and PostHog (`NEXT_PUBLIC_POSTHOG_KEY`) whenever those environment variables are configured (current implementation does not conditionally pause script injection based on `BIGO_COOKIE_CONSENT_V1`).
- Webcam, microphone, and proctoring telemetry never leave exam assessment pipelines to enter marketing/product analytics.

## 14. Search Engine & Crawler Controls

- `/robots.txt` (`app/robots.ts`) disallows indexing on `/admin`, `/api/`, `/dashboard`, `/profile`, `/feedback`, `/search`, `/oa/*/test`, `/oa/*/report`, `/verify-email`, and `/invite/`, while exposing educational curriculum paths and `/llms.txt` + `/llms-full.txt` + `/sitemap.xml`.
