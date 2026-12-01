# BigO Codebase Memory

> Living engineering memory for the BigO placement-preparation platform. Read this before making a cross-cutting change. Update the relevant section in the same change whenever code changes the architecture, data model, route contract, integration, workflow, or operational behavior.

## Memory contract

- **Last reviewed:** 2026-12-01
- **Repository:** `oa-prep` / product name `BigO`
- **Primary source of truth:** implementation under `app/`, `components/`, `lib/`, `models/`, `types/`, and `scripts/`. Treat older prose in `README.md` and `docs/` as supporting documentation and verify it against code.
- **Update rule:** every code change must also update this file when it changes a recorded fact. At minimum, refresh `Last reviewed` and add a short entry to the change log. Do not record credentials, tokens, personal data, or production dumps.
- **Useful companion docs:** [`README.md`](./README.md), [`docs/architecture.md`](./docs/architecture.md), [`docs/api.md`](./docs/api.md), [`docs/schema.md`](./docs/schema.md), [`docs/security.md`](./docs/security.md), and [`docs/setup.md`](./docs/setup.md).

## 1. Product and runtime shape

BigO is a technical interview and placement preparation platform with self-serve registration (email/password + mandatory 6-digit OTP verification, Google/GitHub OAuth) as well as admin-issued invites, combining:

1. DSA pattern and variation tracking (`19` patterns, `172` variations, `878` problems in `data/pattern-dsa/`), including `100` non-standard problems across `9` categories (`data/non-standard-dsa/non-standard-problems.json`) and revision scheduling.
2. Core CS subject notes and `6` seeded advanced/system-design tracks (`scripts/seed-advanced-topics.ts`).
3. Interview flashcards (`18` seeded curated cards in `scripts/seed-interview-questions.ts` + user-authored cards) with Leitner-style spaced repetition.
4. Online assessment simulations (`6` seeded packs in `data/assessments/company-oa-seeds.ts`) with Monaco, multi-language execution, hidden grading, and proctoring telemetry.
5. Competitive-programming profile synchronization and contest alerts.
6. Subscriptions, dynamic INR/USD pricing, promo codes, Cashfree checkout/subscriptions, and a development payment adapter.
7. Admin content, user, billing, feedback, taxonomy, runner, and proctoring operations (`/admin/settings` is currently a local UI state stub without backend persistence).

The application is a Next.js 16 (`16.3.0`) App Router project using React 19 (`19.2.8`) and strict TypeScript. Route handlers live in `app/api/**` (`82` API handlers + `app/llms.txt/route.ts` and `app/llms-full.txt/route.ts`); pages span `63` `page.tsx` routes; Mongoose models live in `models/**` (`25` models); UI lives across `117` components in `components/**` and `app/**`.

## 2. Request and authentication flow

### Browser page request

1. `proxy.ts` matches `/api/:path*` and `PROTECTED_PREFIXES` (`/dashboard`, `/subjects`, `/dsa`, `/interview`, `/cheatsheets`, `/non-standard`, `/cp`, `/advanced`, `/search`, `/admin`). On protected page prefixes, it checks cookie presence (`better-auth.session_token` or `__Secure-better-auth.session_token`) rather than validating token signatures or roles at the proxy layer.
2. For API requests, `proxy.ts` applies a fixed-window Upstash Redis IP limit of 100 requests/minute when Redis is configured (`fail-open` when Redis is absent).
3. The `(app)` server layout (`app/(app)/layout.tsx`) calls Better Auth and redirects unauthenticated, unverified, or disabled users before rendering protected app pages.
4. The admin layout (`app/(admin)/admin/layout.tsx`) uses `authClient.useSession()` and redirects non-admin users to `/dashboard`. The admin API remains protected independently.
5. The root layout (`app/layout.tsx`) installs `next-themes`, TanStack Query providers, toast UI, `CookieConsentBanner` (`components/legal/CookieConsentBanner.tsx`), and `AnalyticsProvider` (`components/analytics/AnalyticsProvider.tsx`). Note: `CookieConsentBanner` persists consent in `localStorage` (`BIGO_COOKIE_CONSENT_V1`) as a notice, while `AnalyticsProvider` currently loads GA4/PostHog scripts whenever `NEXT_PUBLIC_GA_ID` / `NEXT_PUBLIC_POSTHOG_KEY` are configured.
6. Auth screens (`app/(auth)/{sign-in,sign-up,verify-email,invite/[token]}`) use `GoogleAuthButton` and `AuthSubmitButton` (`components/auth/AuthButtons.tsx`) backed by `Button` (`components/ui/button.tsx` `loading` + `loadingText`) with `try/catch` submission locking and `aria-busy` state so buttons disable mutually while pending and recover cleanly on error.

### API request

1. A route handler parses the request and normally enters `withAuth()` or `withRole(req, 'admin', ...)` from `lib/auth.ts`.
2. `withAuth()` obtains a cached Better Auth session, rejects missing sessions, disabled accounts, and unverified email, then supplies `{ userId, role }`.
3. `withRole()` rejects non-admin roles with 403.
4. Sensitive routes call `checkRateLimit()` from `lib/rate-limit.ts`; it uses an Upstash Redis fixed-window counter (`INCR` + `PEXPIRE` on first hit) and allows all requests when Redis is not configured.
5. The handler connects through `lib/db.ts`, validates input with local Zod schemas or route checks, performs the domain operation, and returns JSON.
6. Mutations commonly call `recordActivity()` from `lib/activity.ts`; it schedules a non-blocking write with Next.js `after()` and swallows logging failures.
7. `withAuth()` applies private no-cache headers unless a handler already supplied cache headers.

### Auth boundaries to remember

- Better Auth is configured in `lib/auth.ts` with a MongoDB adapter, email/password auth (requiring `emailVerified`), optional GitHub/Google providers, database rate limiting (`100` req/60s global; `5` req/60s on `/sign-in/email` and `/sign-up/email`), and user fields for `role`, `disabled`, `lastSeenAt`, `invitedBy`, and profile/contact fields (`phone`, `bio`, `college`, `github`, `linkedin`, `portfolio`).
- Public auth/invite/OTP routes are under `app/api/auth/**` and `app/api/invites/**` (rate limits: `/api/auth/otp/send` = `5/10min` + 60s email cooldown; `/api/auth/otp/verify` = `10/10min`, 5 wrong tries revokes).
- Route boundary caveat: `app/api/oa/execute/route.ts` and `app/api/oa/assessments/[slug]/{start,submit}/route.ts` call `auth.api.getSession()` directly rather than `withAuth()`, so they do not enforce `withAuth()`'s `disabled`/`emailVerified` checks independently of session presence.
- API ownership checks must use the authenticated actor and role; admin access is not a substitute for validating the target resource exists.
- `proxy.ts` protects selected URL prefixes (`PROTECTED_PREFIXES` only check session cookie presence), while `(app)/layout.tsx` enforces full session, verification, and disabled checks on server render. Note: `/oa/*`, `/pricing`, and `/profile` rely on `(app)/layout.tsx` since they are not in `proxy.ts`'s `PROTECTED_PREFIXES`. Keep both in mind when adding a new route.

## 3. Repository map

| Path | Responsibility |
| --- | --- |
| `app/` | Next.js App Router pages, layouts, metadata, route handlers, SEO endpoints |
| `app/(app)/` | Authenticated student experience: dashboard, DSA, subjects, interview, OA, CP, profile, pricing, search, feedback |
| `app/(admin)/admin/` | Client admin shell and operations console |
| `app/(auth)/` | Sign-in, sign-up, invite acceptance, and email verification screens |
| `app/api/` | JSON route handlers for product, admin, cron, worker, webhook, and integration APIs |
| `components/` | Feature UI, shell/navigation, markdown, reader, OA/proctoring, admin, and UI primitives |
| `lib/api/` | Typed client-side API helpers |
| `lib/queries/` | TanStack Query factories and query configuration |
| `lib/runner/` | Code harness generation, Piston/Judge0 execution, fallback evaluation, runner types |
| `lib/proctor/` | Client/server proctoring analysis, evidence storage, LLM and deterministic reports |
| `lib/contests/` | Contest aggregation, calendars, and user profile fetchers |
| `lib/payments/` | Cashfree/mock adapters, fulfillment, pricing service, payment types |
| `lib/ai/` | AI revision-note generation and provider fallback logic |
| `lib/telemetry/` | OpenTelemetry tracing, metrics, Prometheus, and structured logging |
| `models/` | Mongoose schemas and model exports |
| `types/` | Shared domain and API TypeScript types |
| `data/` | Seed content, assessment fixtures, backups, and static pattern JSON |
| `scripts/` | Database seeding, maintenance, admin, email, restore, and contrast utilities |
| `emails/` | React Email templates dispatched through Resend/QStash |
| `docs/` | Detailed product, architecture, API, schema, security, setup, deployment, and operations docs |
| `public/` | Static assets and published standalone diagrams |

## 4. Main feature flows

### DSA, notes, and revision

- Curated pattern content is stored in `Pattern` documents with nested variations and problems; seed files are in `data/pattern-dsa/` and `scripts/seed-mongo-patterns.ts`.
- User-trackable problems use the `Problem` collection and `kind` discriminator (`pattern`, `nonstandard`, or `cp`).
- User completion, notes, revision bookmarks, confidence, and next-review dates are stored in `UserProgress`.
- `/api/problems/revision` schedules confidence intervals: `struggled` = 2 days, `good` = 7 days, `mastered` = 30 days.
- `/api/problems/ai-notes` uses `lib/ai/revision-notes.ts`; it requires an active Pro entitlement or admin access in the route flow and has provider fallbacks.
- Dashboard/profile reads aggregate progress, activity, difficulty, trends, and heatmap data through query/service modules.

### Subjects, advanced topics, cheatsheets, and flashcards

- `Group` represents either a subject or an advanced topic group, differentiated by `kind`.
- `Topic` and `Cheatsheet` store Markdown content and belong to the current user; `ReaderLayout` provides the long-form reading experience.
- `Question` contains interview flashcards. `UserQuestionProgress` overlays per-user status, confidence, bookmarks, notes, and next-review dates.
- `/api/questions/[id]/progress` applies Leitner intervals: confidence 1/2/3/4 maps to 1/3/7/21 days.
- Markdown rendering is centralized in `components/markdown/` and uses sanitization; preserve that boundary for user-authored content.

### Online assessments and code execution

- Assessment templates and test suites are modeled by `Assessment`; candidate attempts and forensic results are in `AssessmentSubmission`.
- The student flow is `/oa` → `/oa/[slug]` → `/oa/[slug]/test` → `/oa/[slug]/report/[id]`.
- `/api/oa/execute` handles practice execution and rate-limits to `12` requests/minute per `userId`.
- `lib/runner/harness.ts` wraps function-style Python/C++/Java solutions, parses nested named arguments, and preserves programs that already provide standard input/main entry points.
- `lib/runner/judge0.ts` execution order is: local Docker Piston (`CODE_RUNNER_URL`) → Judge0 (`JUDGE0_API_URL` or RapidAPI credentials) → deterministic `lib/runner/mock-fallback.ts`.
- `/api/oa/assessments/[slug]/submit` executes visible and hidden test cases, computes the deterministic cheating risk score (`tabSwitch*12`, `round(timeAway*0.4)`, `pasteAttemptsBlocked*10`, `largePasteDetected ? 35 : max(0, pasteCount-2)*8`, `faceAbsence*15`, `multipleFaces*25`, `gazeDiverted*8`, `voiceInterruption*8`, `+25` if `!cameraEnabled`; clamped `0–100`; `>=45` `flagged`, `>=15` `suspicious`, `<15` `clean`), and persists the attempt.
- The browser OA UI manages Monaco, fullscreen/focus signals, clipboard policy, telemetry, and `components/oa/ProctorCameraPip.tsx`.

### Proctoring

- Client-side vision/audio analysis is under `lib/proctor/` and `components/oa/ProctorCameraPip.tsx`; raw continuous video stays in the browser.
- Face and device analysis uses TensorFlow.js (`@tensorflow-models/blazeface` + `@tensorflow-models/coco-ssd` with `returnTensors: false`, without `tf.tidy()`), an optical heuristic (`device-analyzer.ts`: aspect `1.25–3.1`, density `>= 0.20`), and an acoustic threshold (`acoustic-analyzer.ts`: `normalizedVolume > 28` for 5 consecutive 250ms cycles). `lib/proctor/types.ts` is the shared contract.
- `lib/proctor/storage.ts` provides signed Cloudflare R2 upload helpers using `CLOUDFLARE_R2_*`, though `app/(app)/oa/[slug]/test/page.tsx` currently does not invoke `uploadProctorSnapshot` (and `/api/upload` is an admin-only local image uploader writing to `public/uploads/`).
- `lib/proctor/activity-analyzer.ts` calls Groq (`GROQ_API_KEY`) else-if Hugging Face (`HUGGINGFACE_API_KEY`) for post-exam integrity narratives, with `deterministic-fallback.ts` always available.
- Admin review is exposed at `/admin/proctoring` and `/admin/proctoring/[id]`; API routes (`/api/admin/proctoring/**`) are admin-gated via `withRole`.

### Competitive programming and contests

- Linked handles and ratings are stored in `UserCpProfile` and `UserContestHistory`.
- `lib/contests/aggregator.ts`, `calendar.ts`, and `user-fetchers.ts` normalize platform data for Codeforces, LeetCode, CodeChef, and AtCoder.
- Contest data/subscriptions are exposed under `/api/contests/**`; public unsubscribe uses a signed token flow.
- Cron handlers under `/api/cron/**` sync contests, user profiles, alerts, and revision digests. Email jobs are queued through QStash and handled by `/api/workers/email`.

### Billing and entitlements

- `lib/payments/index.ts` selects Cashfree when configured, or the mock adapter when `PAYMENT_PROVIDER=mock` or Cashfree is not configured.
- `PricingPlan` documents can override static plan defaults through `getDynamicPlans()`; static values remain the fallback.
- `Subscription` stores plan, status, period, Cashfree/mock gateway IDs, currency/amount metadata, and AI credit usage.
- `lib/entitlements.ts` is the entitlement boundary. Paid plans currently recognized as Pro are `pro_monthly`, `pro_annual`, `oa_pass`, and `campus`; admins are separately identified.
- Checkout and Cashfree verification live under `app/api/checkout/**`; recurring cancellation is `app/api/subscription/cancel`; gateway webhooks are handled by `app/api/webhooks/cashfree/**`.
- Promo validation is public/authenticated and separately rate-limited; admin promo management is under `/api/admin/promos/**`.

## 5. Data model memory

MongoDB is accessed with Mongoose 9 (`9.9.1`) through `lib/db.ts`. The connection is cached globally (`global._mongooseCache`) and configured with `maxPoolSize: 10`, `minPoolSize: 2`, `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 45000`, and `bufferCommands: false`. Better Auth also uses a MongoDB client adapter for its auth collections (`user` singular for BetterAuth/Mongoose `User`).

| Model | Scope and purpose |
| --- | --- |
| `User` | Better Auth user plus BigO role, status, and profile/contact fields (`user` collection) |
| `Group` | Shared subject or advanced-topic group |
| `Topic` | Admin/user-authored Markdown topic in a group |
| `Pattern` | Shared curated DSA pattern, variations, and problem references |
| `Problem` | User-trackable `pattern` / `nonstandard` / `cp` problem discriminator collection |
| `UserProgress` (`Progress`) | Per-user completion, notes, revision, and scheduling state |
| `Question` | Curated or user-owned interview flashcard |
| `UserQuestionProgress` | Per-user flashcard Leitner state |
| `Cheatsheet` | User-owned Markdown quick reference |
| `Taxonomy` | Admin-managed shared values for patterns, buckets, platforms, subjects, advanced groups, difficulty |
| `Activity` | Append-only actor/target audit and activity feed |
| `Invite` / `Otp` | Hashed invite tokens and expiring OTP verification state |
| `Assessment` | Shared company OA definitions, problems, starter code, and test cases |
| `AssessmentSubmission` | User attempt, grading, telemetry, and forensic report |
| `Subscription` | User plan, billing status, periods, Cashfree/mock IDs, and AI quota |
| `ProcessedWebhookEvent` | SHA-256 raw-payload deduplication store for Cashfree webhook replay protection |
| `PricingPlan` / `PromoCode` | Dynamic INR/USD pricing and discount rules |
| `UserCpProfile` / `UserContestHistory` | Linked CP handles, composite score, and contest rating history |
| `Contest` / `ContestSubscription` / `ContestAlertLog` | Global contests, user alert settings, and delivery deduplication |
| `Feedback` | User feedback and admin moderation state |

Ownership is a security invariant: user-owned reads/writes must be scoped by authenticated `userId`; cross-user operations require admin authorization. Update both `models/` and `docs/schema.md` when changing a collection, index, discriminator, or ownership rule.

## 6. Caching, async work, and observability

- `lib/cache.ts` provides L1 process memory plus optional L2 Upstash Redis caching. `invalidateCache()` must be considered after writes that affect cached reads.
- `proxy.ts` supplies an edge/API IP limit; route-specific limits use `lib/rate-limit.ts`.
- `lib/qstash.ts` publishes asynchronous jobs. `/api/workers/email` verifies QStash signatures in production and dispatches Resend/React Email templates.
- `lib/activity.ts` deliberately uses `after()`; callers must not await `recordActivity()`.
- `instrumentation.ts` initializes Node telemetry. `lib/telemetry/` owns traces, HTTP/rate-limit metrics, logs, and Prometheus support.
- `docker-compose.telemetry.yml` and Grafana/Prometheus configuration are operational support files, not application request dependencies.

## 7. Configuration and external services

Validated defaults and primary names are in `lib/config.ts`. Important groups are:

- MongoDB: `MONGODB_URI`, `MONGODB_DB`
- Auth: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, OAuth client credentials
- Email/queue: `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `QSTASH_*`
- Redis: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- Cron: `CRON_SECRET`
- Payments: `CASHFREE_CLIENT_ID`, `CASHFREE_CLIENT_SECRET`, `CASHFREE_ENVIRONMENT`, `CASHFREE_API_VERSION`, `NEXT_PUBLIC_CASHFREE_ENVIRONMENT`, and `PAYMENT_PROVIDER`
- Runner: `CODE_RUNNER_URL`, `JUDGE0_API_URL`, `JUDGE0_RAPIDAPI_KEY`, `JUDGE0_RAPIDAPI_HOST`
- OA browser policy: `NEXT_PUBLIC_ALLOW_COPY_PASTE`
- Additional integrations read directly by feature modules include:
  - AI Notes / Proctoring: `NVIDIA_API_KEY` (`NVIDIA_NIM_API_KEY`), `NVIDIA_MODEL`, `GROQ_API_KEY`, `GROQ_MODEL`, `HUGGINGFACE_API_KEY`
  - Cloudflare R2: `CLOUDFLARE_R2_ACCOUNT_ID`, `CLOUDFLARE_R2_ACCESS_KEY_ID`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY`, `CLOUDFLARE_R2_BUCKET_NAME`, `CLOUDFLARE_R2_PUBLIC_URL`
  - Analytics: `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`
  - Telemetry: OpenTelemetry (`OTEL_EXPORTER_OTLP_*`, `PROMETHEUS_*`, etc.)

Never commit `.env*`, access keys, signed URLs, real user exports, or production database snapshots. Prefer the typed `env` object for server configuration; if a feature adds an environment variable, update `lib/config.ts`, setup/deployment docs, and this section.

## 8. Cashfree payment memory

- One-time `oa_pass` uses `/orders` and `payment_session_id`; recurring Pro plans use `/subscriptions` and `subscription_session_id`.
- The browser loads Cashfree’s hosted Web Checkout SDK from `https://sdk.cashfree.com/js/v3/cashfree.js`; card data never enters BigO.
- The server verifies return parameters with Cashfree’s Get Order/Get Subscription APIs, but access activation is also driven by `/api/webhooks/cashfree`.
- Cashfree webhook signatures are HMAC-SHA256 over `x-webhook-timestamp + rawBody` using `CASHFREE_CLIENT_SECRET`; duplicate raw payload hashes are rejected through `ProcessedWebhookEvent`.
- `INR` and `USD` prices are explicit plan fields. Do not infer INR from USD using a live exchange rate; update admin-configured prices deliberately.
- Cashfree does not provide a Stripe-style customer portal in this integration. `/api/subscription/cancel` calls the Cashfree manage-subscription API.
- A valid phone number is collected in the profile because Cashfree requires customer email and phone for payment/subscription creation.
- `npm run dev:tunnel` starts ngrok before Next.js, discovers its HTTPS URL, injects it as `NEXT_PUBLIC_APP_URL`/`BETTER_AUTH_URL`, and prints the Cashfree webhook URL for dashboard registration.

## 9. Development commands and checks

```bash
npm install
npm run dev
npm run dev:tunnel
npm run build
npm run test          # Vitest: currently 10 test files, 40 specs
npx eslint .          # Note: `npm run lint` calls `next lint` (removed in Next 16)
```

Useful data/operations scripts include:

```bash
npm run seed:patterns
npm run seed:assessments
npm run seed:interview
npm run seed:nonstandard
npm run restore:progress
```

Docker Piston is optional for local OA execution:

```bash
docker compose -f docker-compose.runner.yml up -d
```

When validating a change, start with the narrowest relevant unit test, then run the broader test/build check when practical. Do not run destructive seed/flush scripts against a shared database.

## 10. Change checklist

Before finishing a code change:

1. Locate callers, route handlers, models, types, tests, and docs affected by the change.
2. Preserve auth, ownership, rate-limit, cache invalidation, and activity-log behavior where applicable.
3. Update this file’s affected section, `Last reviewed`, and the change log.
4. Update `docs/api.md`, `docs/schema.md`, or `docs/architecture.md` when their public contract changed.
5. Run the relevant test, lint, type/build, or manual flow check and report the result.

## Change log

- **2026-12-01:** Added unified pending/loading states across auth buttons (`components/auth/AuthButtons.tsx`, `Button` `loadingText` prop in `components/ui/button.tsx`, and `tests/components/AuthPages.test.tsx`); completed full codebase audit and synchronized `memory.md`, `README.md`, `DESIGN.md`, `PROJECT_OVERVIEW_FOR_RESUME.md`, `BIGO_INTERVIEW_PREP.md`, and `docs/*.md` with current counts, schemas, API contracts, Cashfree billing, proctoring math, and env names.
- **2026-11-13:** Allowed ngrok tunnel dev origins in `next.config.mjs` and sanitized `plan_name`, `order_note`, and `plan_note` in `lib/payments/cashfree.ts` to strictly strip parentheses and disallowed characters that triggered Cashfree's `planInfo.planName` validation error.
- **2026-11-12:** Verified Cashfree implementation; fixed recurring subscription upfront charge (`authorization_amount: params.amount`), preserved Pro entitlements until period end upon cancellation, automated `PromoCode.redemptionCount` incrementing upon real activation, added webhook replay protection, and purged legacy Stripe variables from `.github/workflows/ci.yml`.
- **2026-10-27:** Replaced Stripe payment code paths with Cashfree order/subscription checkout, HMAC webhooks, idempotent fulfillment, INR/USD pricing, profile phone collection, cancellation API, and migration documentation.
- **2026-10-27:** Added the `npm run dev:tunnel` ngrok workflow for local Cashfree return URLs and webhook testing; removed stale Stripe variables from `.env.example`.
- **2026-10-26:** Created the initial code-backed memory map covering runtime flow, auth boundaries, repository structure, feature pipelines, data models, integrations, operational commands, and the ongoing update contract.
