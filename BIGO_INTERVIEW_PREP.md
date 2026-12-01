# BigO (`oa-prep`) — Technical & Architectural Interview Defense Guide

**Repository**: `MayankV004/OA-prep` (`BigO` platform)  
**Verified Scale**: `70,404` lines of TypeScript / TSX across `452` files (`82` `/api/*` handlers, `25` Mongoose models, `117` UI components, `63` pages, `10` Vitest files / `40` tests)  
**Last Audited Against Codebase**: `2026-12-01`

---

## Top 5 Codebase Facts to State Accurately in Interviews

1. **Rate Limiting Algorithm (`INCR` + `PEXPIRE` Fixed Window, NOT Sliding Window)**:
   * *Code Fact*: [`lib/rate-limit.ts`](./lib/rate-limit.ts) and [`proxy.ts`](./proxy.ts) run `redis.incr(redisKey)` and `redis.pexpire(redisKey, windowMs)` when `count === 1` (failing open when Redis is absent).
   * *How to Explain*: *"My rate limiter uses a Redis Fixed-Window Counter (`INCR` + `PEXPIRE`). It's fast and stateless, with the known trade-off of permitting up to 2x boundary bursts across window edges and failing open if Redis is unavailable. Upgrading to a Redis Sorted Set (`ZADD`/`ZREMRANGEBYSCORE`) or Upstash's Sliding Window SDK is a straightforward next step."*

2. **TensorFlow.js Memory Management (`returnTensors: false`, NO `tf.tidy()`)**:
   * *Code Fact*: [`lib/proctor/vision/neural-face-detector.ts`](./lib/proctor/vision/neural-face-detector.ts) and [`neural-device-detector.ts`](./lib/proctor/vision/neural-device-detector.ts) invoke high-level task wrappers (`estimateFaces(input, false)` with `returnTensors: false`, and `cocoModel.detect(input, 10, 0.20)`). Neither `tf.tidy()` nor `.dispose()` is called manually in any file.
   * *How to Explain*: *"We pass `returnTensors: false` to BlazeFace and rely on the high-level task APIs rather than managing custom WebGL tensors manually. If we added custom preprocessing ops on raw `tf.Tensor`s, wrapping them in `tf.tidy()` would be mandatory."*

3. **Cashfree Webhooks & Durable Idempotency (`ProcessedWebhookEvent`)**:
   * *Code Fact*: BigO migrated completely from Stripe to **Cashfree** (`lib/payments/cashfree.ts`, [`app/api/webhooks/cashfree/route.ts`](./app/api/webhooks/cashfree/route.ts)). The webhook handler verifies `x-webhook-signature` over `x-webhook-timestamp + rawBody` (`await req.text()`) via `CASHFREE_CLIENT_SECRET`, rejects timestamps older than `10` minutes, and inserts `sha256(rawBody)` into [`ProcessedWebhookEvent`](./models/processedWebhookEvent.ts) (unique index + 90-day TTL) — deleting the idempotency record only if processing throws so retries still succeed.
   * *Bonus Fact*: Plus [`tests/unit/cashfree.test.ts`](./tests/unit/cashfree.test.ts) has `4` unit tests verifying signature verification, tamper rejection, session creation, and replay timestamp freshness.

4. **Session Cache Invalidation Window (`60s` TTL) & `/api/oa/**` Auth Checks**:
   * *Code Fact*: [`lib/auth.ts`](./lib/auth.ts) caches sessions in `sessionCache` (`Map`, capped at `5,000` entries) for `60s`. If an admin sets `disabled: true`, `withAuth()` may serve cached sessions for up to `60s`. Separately, `/api/oa/execute` and `/api/oa/assessments/[slug]/{start,submit}` call `auth.api.getSession()` directly rather than `withAuth()`, so they don't re-check `disabled`/`emailVerified`.
   * *How to Explain*: *"The 60-second in-memory session cache trades instant revocation for lower MongoDB read load; adding a Redis-backed revocation set (`disabled_users`) inside `withAuth()` and wrapping the OA routes in `withAuth()` closes both gaps cleanly."*

5. **Exact OA Cheating Risk Formula & Thresholds (`submit/route.ts`)**:
   * *Code Fact*: Computed server-side in [`app/api/oa/assessments/[slug]/submit/route.ts`](./app/api/oa/assessments/[slug]/submit/route.ts):
     - `tabSwitch * 12` + `Math.round(timeAway * 0.4)` + `pasteAttemptsBlocked * 10` + `(largePasteDetected ? 35 : Math.max(0, pasteCount - 2) * 8)` + `faceAbsence * 15` + `multipleFaces * 25` + `gazeDiverted * 8` + `voiceInterruption * 8` + `(!cameraEnabled ? 25 : 0)` clamped `0–100`.
     - Verdicts: `< 15` = `clean`, `15–44` = `suspicious`, `>= 45` = `flagged`.
     - `lib/proctor/deterministic-fallback.ts` formats the markdown integrity narrative around this already-computed score; note also that phone detections are recorded in `telemetryTimeline` rather than summed in the numerical penalty formula.

---

## TASK 1: Code-Verified Capabilities Matrix

| Area | Status | Code Evidence | Strengths & Honest Trade-Offs |
| --- | --- | --- | --- |
| **OA Simulator, Harness & Execution** | **VERIFIED** | [`app/(app)/oa/[slug]/test/page.tsx`](./app/%28app%29/oa/%5Bslug%5D/test/page.tsx), [`lib/runner/judge0.ts`](./lib/runner/judge0.ts), [`lib/runner/harness.ts`](./lib/runner/harness.ts), [`docker-compose.runner.yml`](./docker-compose.runner.yml) | Monaco IDE (`C++`/`Py`/`Java`), visible/hidden suites, Piston (`3s`) → Judge0 (`2s`/`256MB`) → deterministic mock.<br>**Trade-off**: `docker-compose.runner.yml` uses `privileged: true` for Piston locally without compose CPU/RAM caps. |
| **Client-Side Neural Proctoring** | **VERIFIED** | [`components/oa/ProctorCameraPip.tsx`](./components/oa/ProctorCameraPip.tsx), [`lib/proctor/vision/`](./lib/proctor/vision), [`lib/proctor/audio/acoustic-analyzer.ts`](./lib/proctor/audio/acoustic-analyzer.ts) | `180ms` BlazeFace gaze/face loop (`0.46` yaw, `0.88`/`0.12` pitch), `450ms` COCO-SSD device loop (`faceStatus === 'verified'` gated), optical fallback (`1.25–3.1`, `>=0.20`), `250ms` RMS audio (`>28` x 5).<br>**Caveat**: `storage.ts` SigV4 R2 uploader isn't invoked by `test/page.tsx`; telemetry stays text/event-based in live exam UI. |
| **Post-OA Forensic Summaries** | **VERIFIED** | [`lib/proctor/activity-analyzer.ts`](./lib/proctor/activity-analyzer.ts), [`lib/proctor/llm-client.ts`](./lib/proctor/llm-client.ts), [`lib/proctor/deterministic-fallback.ts`](./lib/proctor/deterministic-fallback.ts) | Calls Groq (`else if` Hugging Face when Groq key absent) with deterministic Markdown fallback on error/offline. |
| **Pattern DSA, SRS & AI Revision Notes** | **VERIFIED** | [`models/progress.ts`](./models/progress.ts), [`app/api/problems/revision/route.ts`](./app/api/problems/revision/route.ts), [`app/api/problems/ai-notes/route.ts`](./app/api/problems/ai-notes/route.ts), [`lib/ai/revision-notes.ts`](./lib/ai/revision-notes.ts) | `19` patterns (`878` problems), `100` non-standard problems, SRS (`2d`/`7d`/`30d`), Pro-gated AI notes (`NVIDIA NIM` → `Groq` → `HF` → deterministic). |
| **Cashfree Billing & Promos** | **VERIFIED** | [`lib/payments/cashfree.ts`](./lib/payments/cashfree.ts), [`app/api/checkout/route.ts`](./app/api/checkout/route.ts), [`app/api/webhooks/cashfree/route.ts`](./app/api/webhooks/cashfree/route.ts), [`app/api/subscription/cancel/route.ts`](./app/api/subscription/cancel/route.ts), [`models/processedWebhookEvent.ts`](./models/processedWebhookEvent.ts) | INR/USD orders & recurring subscriptions, HMAC webhook signature + 10m anti-replay + `ProcessedWebhookEvent` unique deduplication, promo redemption increments on real activation, `4` unit tests. |
| **Auth, RBAC, Queues & Crons** | **VERIFIED** | [`lib/auth.ts`](./lib/auth.ts), [`proxy.ts`](./proxy.ts), [`lib/qstash.ts`](./lib/qstash.ts), [`app/api/workers/email/route.ts`](./app/api/workers/email/route.ts), [`app/api/cron/contest-alerts/route.ts`](./app/api/cron/contest-alerts/route.ts) | BetterAuth + OTP + OAuth + loading states (`AuthButtons.tsx`), QStash fail-closed signature check, unique `ContestAlertLog` dedupe.<br>**Trade-off**: Some older admin routes use `withAuth` + manual `role !== 'admin'` instead of `withRole('admin')`; `oa/*` uses `getSession()` directly. |
| **Automated Test Suite & Scripts** | **VERIFIED** | [`tests/`](./tests), [`scripts/benchmark-email-capacity.ts`](./scripts/benchmark-email-capacity.ts) | **10 test files / 40 tests passing** (unit, auth RBAC integration, Cashfree unit, Auth/UI React Testing Library).<br>**Gap**: Zero CI tests for TFJS CV loops, live Docker Piston HTTP calls, or `/api/oa/.../submit`. |

---

## TASK 2: End-to-End Walkthroughs (Interview Narratives)

### Flow 1: User Clicks "Run Code" in OA Simulator
1. `handleRunTests` in [`app/(app)/oa/[slug]/test/page.tsx`](./app/%28app%29/oa/%5Bslug%5D/test/page.tsx) checks client cooldown and `POST`s to `/api/oa/execute`.
2. [`app/api/oa/execute/route.ts`](./app/api/oa/execute/route.ts) checks `auth.api.getSession()`, enforces fixed-window `12 req/min` per `userId` via `lib/rate-limit.ts`, validates payload, and calls `executeTestCases` (`lib/runner/judge0.ts`).
3. `lib/runner/harness.ts` wraps function-style solutions (preserving full stdin/main programs) using bracket-aware `parseInputAssignments`.
4. Execution cascades Piston (`3,000ms` timeout) → Judge0 (`2.0s` CPU, `5.0s` wall, `256MB`) → `mock-fallback.ts`, returning stdout/pass/fail diagnostics to Monaco Console.

### Flow 2: User Submits Assessment & Receives Integrity Report
1. `test/page.tsx` sends solutions and accumulated client telemetry (`tabSwitchCount`, `timeAwaySeconds`, `pasteAttemptsBlocked`, `faceAbsenceCount`, `multipleFacesCount`, `gazeDivertedCount`, `voiceInterruptionCount`, `telemetryTimeline`) to `POST /api/oa/assessments/[slug]/submit`.
2. Handler verifies session and `in_progress` submission, runs visible + hidden suites across all problems, computes pattern diagnostics (`mastered`/`needs_practice`/`failed`) and percentile, calculates deterministic `cheatingRiskPercentage` + `integrityVerdict` (`<15` clean, `15–44` suspicious, `>=45` flagged), calls `generateActivityAnalysis()` (`Groq` `else if` `HF` → deterministic), persists `AssessmentSubmission`, and redirects to `/oa/[slug]/report/[submissionId]`.

### Flow 3: Sign-Up, Loading UX & OTP Verification
1. Self-serve signup at `/sign-up` (plus `/sign-in` and `/invite/[token]`) uses `AuthSubmitButton` & `GoogleAuthButton` (`components/auth/AuthButtons.tsx`) backed by `Button` `loading` / `loadingText` props to lock buttons mutually while pending and recover on error.
2. Unverified users redirect to `/verify-email`, which triggers `/api/auth/otp/send` (`5/10m` limit + `60s` cooldown; `crypto.randomInt(100000, 999999)` stored SHA-256 hashed with 10m TTL) and verifies via `/api/auth/otp/verify` (`10/10m`, constant-time `crypto.timingSafeEqual`, max `5` attempts).

### Flow 4: Cashfree Checkout, Session Verification & Webhook Idempotency
1. Candidate chooses Monthly/Annual Pro or 75-day OA Pass (INR or USD) on `/pricing` and posts `{ plan, currency, promoCode }` to `POST /api/checkout`.
2. Server validates promo rules, builds Cashfree PG Order (`/orders` for `oa_pass`) or Subscription (`/subscriptions` with upfront `authorization_amount` for recurring plans) in `lib/payments/cashfree.ts`, and returns session ID to Cashfree JS SDK v3.
3. On return redirect, `/api/checkout/verify-session` queries Cashfree server APIs (`getOrder` / `getSubscription`), verifies `tags.userId === userId`, and invokes `activateSubscription()`.
4. Independently, `POST /api/webhooks/cashfree` verifies `x-webhook-signature` over `x-webhook-timestamp + rawBody`, rejects timestamps `> 10` minutes old, deduplicates `sha256(rawBody)` in `ProcessedWebhookEvent`, and processes `PAYMENT_SUCCESS_WEBHOOK` and `SUBSCRIPTION_*` events idempotently (with atomic `PromoCode.redemptionCount` increments).
5. Cancellation (`POST /api/subscription/cancel`) notifies Cashfree's manage-subscription endpoint and sets `cancelAtPeriodEnd: true`, preserving Pro entitlements through `currentPeriodEnd`.

### Flow 5: Client Proctoring Violation Handling
1. `ProctorCameraPip.tsx` polls BlazeFace (`180ms`), COCO-SSD (`450ms`, only when `faceStatus === 'verified'`), and Web Audio RMS (`250ms`).
2. Gaze deviation (`>0.46` yaw or `>0.88`/`<0.12` pitch for `3` cycles) and sustained voice (`normalizedVolume > 28` for `5` cycles) obey cooldown timers (`10s` gaze, `15s` voice, `12s` multi-face, `3.5s` default) and push timestamped events into `telemetryTimeline` with a 6s UI warning banner.

### Flow 6: Contest Alert Cron → QStash → Resend
1. GitHub Actions (`*/15 * * * *`) triggers `/api/cron/contest-alerts` with `Bearer $CRON_SECRET`.
2. Queries upcoming contests in `24h`, `2h`, and `30m` windows; atomically inserts `{ userId, contestId, leadTime }` into `ContestAlertLog` (unique index absorbs `E11000` duplicates).
3. Publishes email jobs via `enqueueEmail()` (`lib/qstash.ts`), delivered by `/api/workers/email` after `upstash-signature` verification (`@upstash/qstash` `Receiver`) to Resend React Email templates.

---

## TASK 3: High-Probability Interview Q&A Highlights

- **Why Next.js 16 + App Router + `after()`?**: Co-locates typed React Server Components (`app/(app)/layout.tsx`), route handlers, `proxy.ts`, and zero-latency post-response background tasks (`recordActivity`) cleanly in one deployment unit.
- **Why client-side TFJS vs WebRTC server proctoring?**: Eliminates continuous video streaming ingress/transcoding costs and keeps webcam footage private inside the browser.
- **How does `lib/cache.ts` work & what's its trade-off?**: L1 process `Map` (`<1ms`) → L2 Upstash Redis HTTP REST → MongoDB `$aggregate`. Trade-off: per-Lambda L1 isn't globally coherent until TTL expiry, and `memoryCache` lacks `sessionCache`'s 5,000-key LRU eviction cap.
- **Why direct Cashfree REST over an SDK?**: Full control over pinned API version (`2026-01-01`), sanitized plan/order strings (`planInfo.planName` constraints), explicit INR/USD handling without flaky FX inference, and exact raw-body HMAC verification.
- **How is database connection pooling managed on serverless?**: Global `(global as any).mongoose` cache (`lib/db.ts`) with `maxPoolSize: 10`, `minPoolSize: 2`, `serverSelectionTimeoutMS: 5000`, `bufferCommands: false` (note BetterAuth also initializes its native `MongoClient`).
- **What are the top remaining production improvements?**:
  1. Replace fixed-window Redis counters (`INCR`+`PEXPIRE`) with sliding-window / Redis Sorted Set rate limits.
  2. Cap `memoryCache` size in `lib/cache.ts` (matching `sessionCache`'s 5,000 cap).
  3. Wrap `/api/oa/*` in `withAuth()` + Redis instant-revocation check for disabled accounts.
  4. Remove `privileged: true` from Piston runner compose and add strict cgroup CPU/RAM flags in production.
  5. Wire `CookieConsentBanner` preferences (`BIGO_COOKIE_CONSENT_V1`) to conditionally gate `AnalyticsProvider` and wire `storage.ts` if server snapshot persistence is desired.
  6. Expand automated integration/E2E coverage (TFJS mocks, Docker Piston smoke tests, `/api/oa/.../submit` grading, cron dedupe).

---

## Ground-Truth Quick Numbers Sheet

### Safely Verified Facts
- **70,404 LOC** across **452** TS/TSX files (`82` `/api/*` handlers, `25` models, `117` components, `63` pages)
- **10 test files / 40 passing tests** via Vitest (`npm test`: unit, RBAC auth-gate, Cashfree HMAC/sessions, Auth button loading states)
- **19 DSA patterns / 172 variations / 878 problems**; **100 non-standard problems** (`9` categories); **6 OA packs**; **18 seeded flashcards**
- **180ms** BlazeFace loop / **450ms** COCO-SSD loop / **250ms** Web Audio RMS loop (`normalizedVolume > 28` x 5)
- **12 runs/min** fixed-window `/api/oa/execute` limit; **15 req/min** `/api/promo/validate`; **100 req/min** global `/api/*` proxy
- **`maxPoolSize: 10`, `minPoolSize: 2`** in `lib/db.ts`; **60s TTL / 5,000 max** in `sessionCache`
- **3s** Piston run timeout; **2.0s CPU / 5.0s wall / 256MB** Judge0 limits; **10-min** OTP TTL (`5` max tries) and **10-min** Cashfree webhook timestamp tolerance

### Explicitly Label as Architectural Targets / Estimates (Not Measured Benchmarks)
- *"2,000 DAU (~120–200 concurrent)"* → Modeled Atlas M0/M10 capacity target (`docs/scalability.md`), not live traffic.
- *"94.6% faster / ~80% query reduction / ~65% CPU savings / ~25KB snapshots"* → Theoretical architectural calculations / frame sizing estimates (`scripts/benchmark-email-capacity.ts` is the only latency benchmark utility in the repo).
