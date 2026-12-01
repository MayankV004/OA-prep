# BigO (`oa-prep`) — Master Engineering, Architecture & Operations Specification

> **Single Source of Truth Technical Reference**: Ground-truth architecture, stack versions, data topology, OA simulator, client-side neural proctoring, security controls, Cashfree billing, automated testing, and architectural decisions (ADRs) aligned directly with the active repository.

---

## Table of Contents

1. [Executive Summary & Codebase Scale](#1-executive-summary--codebase-scale)
2. [Technology Stack Matrix](#2-technology-stack-matrix)
3. [System Architecture & Request Lifecycle](#3-system-architecture--request-lifecycle)
4. [Storage Architecture & 25 Collections](#4-storage-architecture--25-collections)
5. [Core Product & Engineering Subsystems](#5-core-product--engineering-subsystems)
6. [Authentication, Authorization & Session Caching](#6-authentication-authorization--session-caching)
7. [Security Controls & Known Boundaries](#7-security-controls--known-boundaries)
8. [Scalability, Caching & Pooling](#8-scalability-caching--pooling)
9. [Monitoring, Observability & Telemetry](#9-monitoring-observability--telemetry)
10. [Verified Scale & Testing Breakdown](#10-verified-scale--testing-breakdown)
11. [Deployment & Seeding Reference](#11-deployment--seeding-reference)
12. [Key Architectural Decisions (ADRs)](#12-key-architectural-decisions-adrs)

---

## 1. Executive Summary & Codebase Scale

**BigO** (`oa-prep`) is a full-stack computer science interview preparation platform and proctored Online Assessment (OA) simulator built on **Next.js 16.3.0**, **React 19.2.8**, **TypeScript 5**, **MongoDB + Mongoose 9.9.1**, **Upstash Redis / QStash**, **Cashfree Payments**, and client-side **TensorFlow.js**.

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                 OBSERVED CODEBASE METRICS                                        │
├──────────────────────────────┬──────────────────────────────┬────────────────────────────────────┤
│  Source: 70,404 LOC          │  Files: 452 TS/TSX Files     │  Handlers: 82 API (84 Total Routes)│
│  Models: 25 Mongoose Schemas │  UI Units: 117 Components    │  App Pages: 63 Next.js Routes      │
│  Tests: 40 Specs (10 Files)  │  DSA: 19 Patterns (878 Q)    │  OAs: 6 Seeded Company Packs       │
└──────────────────────────────┴──────────────────────────────┴────────────────────────────────────┘
```

### Core Capabilities
1. **Curated Prep Curricula**: `19` core DSA patterns (`172` variations, `878` problems in [`data/pattern-dsa/`](../data/pattern-dsa)), `100` non-standard problems across `9` categories ([`data/non-standard-dsa/non-standard-problems.json`](../data/non-standard-dsa/non-standard-problems.json)), Core CS subject notes + `6` advanced system-design topics, and `18` seeded interview flashcards with 4-tier Leitner spaced repetition.
2. **Proctored Company OA Simulator**: `6` seeded corporate-style timed OAs (`free-universal-diagnostic-oa`, Amazon, Google, Uber, Microsoft, Atlassian) featuring Monaco Editor (`C++`, `Python`, `Java`), fullscreen/tab/paste containment, isolated container code execution (`Piston` → `Judge0` → mock fallback), and hidden test grading.
3. **Client-Side Biometric & Audio Proctoring**: TensorFlow.js (`@tensorflow-models/blazeface` + `@tensorflow-models/coco-ssd`) + optical fallback (`device-analyzer.ts`) + Web Audio RMS analysis running in the browser, paired with server-side weighted cheating risk calculation and Groq / Hugging Face / deterministic forensic summaries.
4. **Multi-Platform CP Radar & Cashfree Monetization**: Codeforces/LeetCode/CodeChef/AtCoder handle sync, 15-minute GitHub Actions contest alerts, dynamic INR/USD Cashfree orders/subscriptions (`ProcessedWebhookEvent` replay protection), Pro-gated AI revision notes, and SuperAdmin consoles.

---

## 2. Technology Stack Matrix

| Layer / Domain | Technology | Verified Version (`package.json`) | Primary Modules |
| --- | --- | --- | --- |
| **Core Framework** | Next.js App Router | `16.3.0` | `app/**`, [`next.config.mjs`](../next.config.mjs), [`proxy.ts`](../proxy.ts) |
| **UI Library** | React / React DOM | `19.2.8` | Server & Client Components, Suspense |
| **Language** | TypeScript | `^5` | Strict mode across frontend & backend |
| **Styling & UI** | Tailwind CSS + Base UI + shadcn | `tailwindcss ^4`, `@base-ui/react ^1.7.0`, `shadcn ^4.21.0` | [`components/ui/*`](../components/ui) |
| **Motion** | Framer Motion / Motion / Lenis | `^13.1.0`, `^13.4.6`, `^1.3.26` | Landing UI, [`components/auth/AuthParallaxShowcase.tsx`](../components/auth/AuthParallaxShowcase.tsx) |
| **Client Data Cache** | TanStack Query + Sync Persister | `^5.101.4` | [`lib/queries/*`](../lib/queries), [`lib/query-keys.ts`](../lib/query-keys.ts), [`lib/api/*`](../lib/api) |
| **IDE & Markdown** | Monaco, `@uiw/react-md-editor`, `react-markdown`, `rehype-sanitize`, `shiki`, `mermaid` | `4.7.0`, `4.1.1`, `10.1.0`, `6.0.0`, `4.4.2`, `11.17.0` | [`components/markdown/*`](../components/markdown), [`components/reader/ReaderLayout.tsx`](../components/reader/ReaderLayout.tsx) |
| **Charts** | Recharts | `^3.10.1` | [`components/dashboard/*`](../components/dashboard), [`components/admin/*`](../components/admin) |
| **Authentication** | BetterAuth | `^1.6.26` | [`lib/auth.ts`](../lib/auth.ts), [`lib/auth-client.ts`](../lib/auth-client.ts) |
| **Database & ODM** | MongoDB Driver + Mongoose | `mongodb ^7.5.0`, `mongoose ^9.9.1` | [`lib/db.ts`](../lib/db.ts) (`maxPoolSize: 10`, `minPoolSize: 2`), `models/*.ts` |
| **Cache & Queue** | Upstash Redis + Upstash QStash | `^1.38.2`, `^2.11.3` | [`lib/cache.ts`](../lib/cache.ts), [`lib/rate-limit.ts`](../lib/rate-limit.ts), [`lib/qstash.ts`](../lib/qstash.ts) |
| **Client CV / Audio** | TensorFlow.js (BlazeFace + COCO-SSD) + Web Audio | `tfjs ^4.22.0`, `blazeface ^0.1.0`, `coco-ssd ^2.2.3` | [`components/oa/ProctorCameraPip.tsx`](../components/oa/ProctorCameraPip.tsx), [`lib/proctor/*`](../lib/proctor) |
| **Payments** | Cashfree PG & Subscriptions | Native REST + Web Checkout JS v3 | [`lib/payments/*`](../lib/payments), [`app/api/webhooks/cashfree/route.ts`](../app/api/webhooks/cashfree/route.ts) |
| **Email** | Resend + React Email | `resend ^6.18.1`, `@react-email/components ^1.0.12` | [`lib/email.ts`](../lib/email.ts), [`emails/*`](../emails) |
| **Validation** | Zod | `^4.4.3` | [`lib/config.ts`](../lib/config.ts), [`lib/zod/index.ts`](../lib/zod/index.ts) |
| **Observability** | OpenTelemetry + Prometheus | `@opentelemetry/sdk-node ^0.221.0` | [`instrumentation.ts`](../instrumentation.ts), [`lib/telemetry/*`](../lib/telemetry) |
| **Testing** | Vitest + Testing Library + JSDOM | `vitest ^4.1.11`, `@testing-library/react ^16.3.3` | [`tests/*`](../tests) (`10` test files, `40` specs) |

---

## 3. System Architecture & Request Lifecycle

```mermaid
flowchart TD
    subgraph Browser ["Client Browser (React 19 + Next.js App Router)"]
        UI["UI Primitives, AuthButtons & Monaco IDE"]
        TF["TensorFlow.js (BlazeFace 180ms + COCO-SSD 450ms)"]
        Audio["Web Audio API (256-pt FFT RMS)"]
        TQ["TanStack Query v5 + SyncStoragePersister"]
    end

    subgraph Edge ["Request Proxy (proxy.ts)"]
        Proxy["proxy.ts (/api/* & PROTECTED_PREFIXES)"]
        RedisRL["Upstash Redis Fixed-Window Limits"]
    end

    subgraph Server ["Next.js Node Runtime"]
        AppLayout["app/(app)/layout.tsx Server Auth Check"]
        RH["82 API Route Handlers (app/api/*)"]
        AuthGate["withAuth() / withRole('admin') + 60s Session Cache"]
        AfterHook["Next.js after() Post-Response Logging"]
    end

    subgraph Data ["Persistence, Caching & Payments"]
        Cache["lib/cache.ts (L1 Map + L2 Upstash Redis)"]
        Mongo["MongoDB Atlas (25 Mongoose Models)"]
        Cashfree["Cashfree API + HMAC Webhooks"]
    end

    subgraph Async ["Workers, Crons & Execution"]
        QStash["Upstash QStash -> /api/workers/email -> Resend"]
        Piston["Docker Piston -> Judge0 -> Mock Fallback"]
        LLMs["NVIDIA NIM / Groq / Hugging Face"]
        GHA["GitHub Actions (*/15m alerts) & Vercel Cron"]
    end

    UI -->|HTTP Requests| Proxy
    Proxy --> RedisRL
    Proxy --> AppLayout
    Proxy --> RH
    RH --> AuthGate
    RH --> Cache
    Cache --> Mongo
    RH --> Piston
    RH --> LLMs
    RH --> Cashfree
    RH -.->|after()| AfterHook
    RH -->|Enqueue Email| QStash
    GHA --> RH
```

1. **Request Proxy ([`proxy.ts`](../proxy.ts))**: Enforces a `100` req/min fixed-window Redis limit on `/api/*` and checks BetterAuth cookie existence on `PROTECTED_PREFIXES` (`/dashboard`, `/subjects`, `/dsa`, `/interview`, `/cheatsheets`, `/non-standard`, `/cp`, `/advanced`, `/search`, `/admin`).
2. **Server App Layout ([`app/(app)/layout.tsx`](../app/%28app%29/layout.tsx))**: Verifies BetterAuth session, `emailVerified`, and `!disabled` on the server before rendering protected workspace pages.
3. **API Gate ([`lib/auth.ts`](../lib/auth.ts))**: `withAuth()` / `withRole('admin')` resolve sessions from the 60s in-memory SHA-256 session cache (capped at 5,000 entries), enforce verification/disabled guards, and apply `Cache-Control: private, no-store, ...`. *(Note: `/api/oa/**` routes invoke `auth.api.getSession()` directly).*
4. **Rate Limits ([`lib/rate-limit.ts`](../lib/rate-limit.ts))**: Fixed-window `INCR` + `PEXPIRE` Redis counters (`fail-open` without Redis) protect `/api/oa/execute` (`12/min`), `/api/promo/validate` (`15/min`), `/api/auth/otp/send` (`5/10m`), `/api/auth/otp/verify` (`10/10m`), `/api/invites/:token/accept` (`5/min`), `/api/upload` (`10/min`), `/api/feedback` (`5/24h` + Mongo fallback), and test contest alerts (`3/hr`).
5. **Non-Blocking Activity ([`lib/activity.ts`](../lib/activity.ts))**: `recordActivity()` defers `Activity.create()` via Next.js `after()` so response latency isn't blocked.

---

## 4. Storage Architecture & 25 Collections

- **`user` (`models/user.ts`, singular `'user'` collection)**: Standard BetterAuth user fields plus `phone`, `bio`, `college`, `github`, `linkedin`, `portfolio`, `role`, `disabled`, `lastSeenAt`, `invitedBy`.
- **`otpverifications` & `invites`**: 6-digit SHA-256 hashed OTP codes (`10`-minute TTL, max `5` attempts) and admin invite tokens (`tokenHash` unique).
- **`patterns`, `problems` (discriminators: `PatternProblem`, `NonStandardProblem`, `CpProblem`), `userprogresses`**: Curated patterns, user-trackable challenges, completion flags, bookmarks, Markdown notes, and revision intervals (`2d`/`7d`/`30d`).
- **`groups` (`subject`/`advanced`), `topics`, `cheatsheets`, `questions`, `userquestionprogresses`, `taxonomies`**: CS study materials and interactive interview flashcards with 4-tier Leitner SRS (`1d`/`3d`/`7d`/`21d`).
- **`assessments` & `assessment_submissions`**: OA templates and candidate attempts (`status`: `'in_progress' | 'completed' | 'abandoned'`, `problemResults`, `patternDiagnostic`, telemetry counters, `cheatingRiskPercentage`, `integrityVerdict`, `activityAnalysisNarrative`).
- **`subscription`, `processed_webhook_events` (90-day TTL), `pricing_plans`, `promo_codes`**: Cashfree/mock/manual billing state, replay protection hashes, INR/USD dynamic pricing, and promo discounts.
- **`user_cp_profiles`, `user_contest_histories`, `contests`, `contest_subscriptions`, `contest_alert_logs` (30-day TTL)**: Multi-platform CP tracking and deduped contest notifications.
- **`activities` & `feedbacks`**: Append-only audit trail and feedback/bug moderation tickets.

Full field and index definitions live in [`docs/schema.md`](./schema.md).

---

## 5. Core Product & Engineering Subsystems

### 5.1 OA Simulator & Code Runner
- **IDE (`app/(app)/oa/[slug]/test/page.tsx`)**: Monaco Editor (`C++`, `Python`, `Java`), `localStorage` draft persistence, fullscreen prompts, `visibilitychange` tab-blur counters, and paste blocking (bypassable via `NEXT_PUBLIC_ALLOW_COPY_PASTE=true`).
- **Execution Failover ([`lib/runner/judge0.ts`](../lib/runner/judge0.ts))**: Local Docker Piston (`CODE_RUNNER_URL`) → Judge0 (`JUDGE0_API_URL` or RapidAPI) → deterministic heuristic fallback (`mock-fallback.ts`), wrapped by [`lib/runner/harness.ts`](../lib/runner/harness.ts) and parsed by [`lib/cp/testcaseParser.ts`](../lib/cp/testcaseParser.ts).

### 5.2 Client-Side Proctoring & Cheating Risk Scoring
- **Biometrics Loop (`180ms`)**: BlazeFace (`estimateFaces(input, false)` — `returnTensors: false`, no `tf.tidy()`) extracts 6 landmarks, yaw (`|YawRatio| > 0.46`) / pitch (`> 0.88` or `< 0.12`), face count, skin-occlusion heuristic, and `70%` framing check.
- **Device Loop (`450ms`)**: COCO-SSD `lite_mobilenet_v2` detects `cell phone` ($\ge 0.32$), `remote` ($\ge 0.42$), `book` ($\ge 0.40$), `person` ($\ge 0.50$, count $\ge 2$) — suppressed unless `faceStatus === 'verified'`.
- **Optical Fallback (`160x120`, [`device-analyzer.ts`](../lib/proctor/vision/device-analyzer.ts))**: Masks head/collar (`max(18, boxWidth*0.75)`, `-0.95/+0.85 * boxHeight`) and evaluates peripheral clusters for aspect ratio `1.25–3.1` and density `>= 0.20`.
- **Acoustic Monitor ([`acoustic-analyzer.ts`](../lib/proctor/audio/acoustic-analyzer.ts))**: 256-point FFT polled every `250ms`; triggers `voice_detected` when `normalizedVolume > 28` persists across `5` cycles (`15s` cooldown).
- **Cloudflare R2 Helper ([`lib/proctor/storage.ts`](../lib/proctor/storage.ts))**: Native `node:crypto` AWS SigV4 `PUT` signer using `CLOUDFLARE_R2_*`. *(Note: the live exam UI currently processes telemetry in-browser without calling `uploadProctorSnapshot`, while `POST /api/upload` is an admin-only local image uploader writing to `public/uploads/`).*
- **Exact Cheating Risk Formula ([`app/api/oa/assessments/[slug]/submit/route.ts`](../app/api/oa/assessments/[slug]/submit/route.ts))**:
  $$\text{Risk} = \min(100, \max(0, \text{round}(12 T_{\text{tab}} + \text{round}(0.4 T_{\text{away}}) + 10 P_{\text{blocked}} + P_{\text{paste}} + 15 F_{\text{absent}} + 25 F_{\text{multi}} + 8 G_{\text{diverted}} + 8 V_{\text{voice}} + 25 I_{\text{noCam}})))$$
  Verdicts: `clean` (`< 15`), `suspicious` (`15–44`), `flagged` (`>= 45`). Post-exam narrative via Groq `else if` Hugging Face (`activity-analyzer.ts`) with deterministic fallback (`deterministic-fallback.ts`).

### 5.3 AI Revision Notes & Spaced Repetition
- [`POST /api/problems/ai-notes`](../app/api/problems/ai-notes/route.ts) checks Pro/admin entitlement via [`getUserEntitlement()`](../lib/entitlements.ts) and fails over across NVIDIA NIM → Groq → Hugging Face → deterministic structure, rendering consecutive C++/Java/Python code blocks as interactive language tabs.
- Problem SRS (`struggled`: 2d, `good`: 7d, `mastered`: 30d) pairs with Sunday weekly digest crons (`/api/cron/revision-alerts`).

### 5.4 Cashfree Billing & Dynamic Pricing
- Supports `pro_monthly` (`₹1,199` / `$14`), `pro_annual` (`₹7,499` / `$89`), and one-time `oa_pass` (`₹3,299` / `$39`), dynamically editable at `/admin/billing/pricing`.
- Checkout (`POST /api/checkout`), server verification (`POST /api/checkout/verify-session`), cancellation (`POST /api/subscription/cancel`), local dev mock confirmation (`GET /api/checkout/mock-confirm`), and HMAC webhook verification (`POST /api/webhooks/cashfree` handling `PAYMENT_SUCCESS_WEBHOOK`, `SUBSCRIPTION_AUTH_STATUS`, `SUBSCRIPTION_STATUS_CHANGED`, `SUBSCRIPTION_PAYMENT_SUCCESS`, `SUBSCRIPTION_PAYMENT_FAILED`, `SUBSCRIPTION_PAYMENT_CANCELLED`).

### 5.5 Auth UX & GEO
- Self-serve `/sign-up`, `/sign-in`, `/verify-email`, and `/invite/[token]` flows use [`components/auth/AuthButtons.tsx`](../components/auth/AuthButtons.tsx) (`GoogleAuthButton`, `AuthSubmitButton`) and [`components/ui/button.tsx`](../components/ui/button.tsx) (`loading` + `loadingText`) for mutex button locking and clean error recovery.
- Public GEO endpoints expose `/llms.txt`, `/llms-full.txt`, `/sitemap.xml`, and `/robots.txt`.

---

## 6. Authentication, Authorization & Session Caching

- BetterAuth (`lib/auth.ts`) supports email/password, Google/GitHub OAuth, database rate limits (`100/60s` global, `5/60s` email auth), and mandatory 6-digit OTP verification (`/verify-email`).
- `getCachedSession()` caches resolved BetterAuth sessions for `60s` by SHA-256 cookie/auth hash (max `5,000` entries).
- `withAuth()` rejects missing sessions, disabled users, and unverified emails; `withRole('admin')` enforces admin-only access on administrative endpoints.

---

## 7. Security Controls & Known Boundaries

- **Headers (`next.config.mjs`)**: CSP, `Permissions-Policy`, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`.
- **Markdown XSS**: Sanitized via `rehype-sanitize` + `remark-gfm` (`components/markdown/View.tsx`).
- **Analytics & Cookie Notice**: [`CookieConsentBanner`](../components/legal/CookieConsentBanner.tsx) persists consent in `localStorage` (`BIGO_COOKIE_CONSENT_V1`), while [`AnalyticsProvider`](../components/analytics/AnalyticsProvider.tsx) mounts GA4 (`NEXT_PUBLIC_GA_ID`) / PostHog (`NEXT_PUBLIC_POSTHOG_KEY`) whenever those env vars are set. No OA biometric telemetry is sent to analytics.
- **Known Boundaries to Keep in Mind**:
  - `/admin/settings` (`app/(admin)/admin/settings/page.tsx`) is currently a local UI-state preview with no backend settings persistence.
  - `/api/oa/*` handlers check `auth.api.getSession()` directly instead of `withAuth()`.

---

## 8. Scalability, Caching & Pooling

- **Mongoose Connection Pool (`lib/db.ts`)**: `maxPoolSize: 10`, `minPoolSize: 2`, `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 45000`, `bufferCommands: false`.
- **Two-Tier Cache (`lib/cache.ts`)**: L1 in-process `Map` + L2 Upstash Redis (`global:stats` 600s, `global:problemDifficultyMap` 300s).
- **Modeled 2,000 DAU Sizing**: See [`docs/scalability.md`](./scalability.md) for Atlas M0/M10 sizing assumptions and remaining hardening backlog (sliding-window rate limits, bounded L1 cache map, M0 pool tuning).

---

## 9. Monitoring, Observability & Telemetry

- **OpenTelemetry (`instrumentation.ts` + `lib/telemetry/`)**: Collects HTTP spans, DB metrics, auth attempt counters, and rate-limit rejections.
- **Metrics Endpoint (`GET /api/metrics`)**: Admin-gated (`withRole('admin')`) endpoint serving JSON or Prometheus text (`?format=prometheus` or `Accept: text/plain`): `http_requests_total`, `http_requests_by_status`, `http_request_duration_ms_avg`, `auth_attempts_total`, `auth_attempts_by_action`, `rate_limit_exceeded_total`, `db_queries_total`, `db_query_duration_ms_avg`, `app_uptime_seconds`.
- **Local Telemetry Stack**: [`docker-compose.telemetry.yml`](../docker-compose.telemetry.yml) + Prometheus/Grafana configs.

---

## 10. Verified Scale & Testing Breakdown

Executed via **Vitest v4.1.11** (`npm test`): **10 test files, 40 passed tests (100%)**:
- `tests/unit/testcaseParser.test.ts` (`3`), `tests/unit/runner.test.ts` (`5`), `tests/unit/cache.test.ts` (`3`), `tests/unit/cashfree.test.ts` (`4`), `tests/unit/interview-flashcards.test.ts` (`6`), `tests/unit/revision-notes.test.ts` (`4`)
- `tests/integration/auth-gate.test.ts` (`5`)
- `tests/components/Badge.test.tsx` (`4`), `tests/components/ThemeToggle.test.tsx` (`2`), `tests/components/AuthPages.test.tsx` (`4`)

---

## 11. Deployment & Seeding Reference

- **Crons (`vercel.json` + `.github/workflows/contest-alerts-cron.yml`)**: Daily `/api/cron/contests-sync` (`00:00` UTC), daily `/api/cron/user-contests-sync` (`02:00` UTC), weekly `/api/cron/revision-alerts` (Sundays `18:00` UTC), and 15-minute GitHub Actions trigger to `/api/cron/contest-alerts`.
- **Cloudflare R2 vars (`lib/proctor/storage.ts`)**: `CLOUDFLARE_R2_ACCOUNT_ID`, `CLOUDFLARE_R2_ACCESS_KEY_ID`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY`, `CLOUDFLARE_R2_BUCKET_NAME`, `CLOUDFLARE_R2_PUBLIC_URL`.
- **Seeding & Admin Promotion**:
  ```bash
  npm run seed:patterns
  npm run seed:assessments
  npm run seed:interview
  npm run seed:nonstandard
  npx tsx scripts/seed-advanced-topics.ts
  npx tsx scripts/promote-admin.ts --email admin@example.com
  ```

---

## 12. Key Architectural Decisions (ADRs)

| # | Decision | Rationale | Trade-off / Caveat |
| --- | --- | --- | --- |
| **ADR-01** | Client-side TensorFlow.js vs server video streaming | Keeps webcam media private and avoids video ingress/transcoding costs | Dependent on client WebGL/CPU; mitigated via optical `160x120` fallback |
| **ADR-02** | Dual-loop vision cadence (`180ms` BlazeFace / `450ms` COCO-SSD) | Prevents object detection from starving Monaco editor responsiveness | Slight delay before device capture; compensated by face-presence gating & debounce |
| **ADR-03** | Zero-dependency AWS SigV4 signer (`lib/proctor/storage.ts`) | Uses native `node:crypto` without `@aws-sdk/client-s3` bundle overhead | Currently unused in live exam page (`test/page.tsx`) |
| **ADR-04** | Next.js 16 `after()` (`lib/activity.ts`) | Decouples activity writes cleanly without risking dropped unawaited promises | Requires Node runtime support in route handlers |
| **ADR-05** | Upstash Redis + QStash HTTP clients | Serverless-safe shared rate limits, caching, and async email retries | Fail-open / `after()` fallback when env vars are omitted in local dev |
| **ADR-06** | Direct Cashfree REST integration (`lib/payments/cashfree.ts`) | Full control over `CASHFREE_API_VERSION` (`2026-01-01`), HMAC verification, INR/USD orders & subscriptions | Requires profile phone number capture and merchant dashboard webhook config |
| **ADR-07** | Multi-tier AI failover (`lib/ai/revision-notes.ts`) | Guarantees non-failing structured Markdown across NVIDIA NIM, Groq, Hugging Face, and deterministic templates | Upstream LLM style variance |
| **ADR-08** | Hybrid GitHub Actions (`*/15m`) + Vercel Cron | Avoids Vercel Hobby daily cron limit for contest reminders | Requires `APP_URL` and `CRON_SECRET` GitHub repository secrets |
| **ADR-09** | Mongoose discriminators (`Problem` & `Group`) | Eliminates duplicate boilerplate across `pattern`/`nonstandard`/`cp` and `subject`/`advanced` | Shared collection indexing discipline |
