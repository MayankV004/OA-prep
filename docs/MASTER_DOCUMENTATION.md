# BigO (`oa-prep`) — Master Engineering, Architecture, Security & Testing Documentation

> **Single Source of Truth Technical Reference**: Complete, code-verified specification covering system architecture, technology stack, all 25 MongoDB collections, the OA simulator & polyglot harness, client-side TensorFlow.js neural proctoring, Cashfree billing & webhook idempotency, authentication & security controls, API surface, caching & scalability, OpenTelemetry/Prometheus observability, automated testing, CI/CD, deployment, and architectural trade-offs.

---

## Table of Contents

1. [Executive Summary & Verified Codebase Scale](#1-executive-summary--verified-codebase-scale)
2. [Technology Stack & Dependencies Matrix](#2-technology-stack--dependencies-matrix)
3. [System Architecture & Request Lifecycle](#3-system-architecture--request-lifecycle)
4. [Storage Architecture & 25 MongoDB Collections](#4-storage-architecture--25-mongodb-collections)
5. [Core Product & Engineering Subsystems](#5-core-product--engineering-subsystems)
6. [Authentication, Authorization & Session Caching](#6-authentication-authorization--session-caching)
7. [Security Controls, Headers & Known Boundaries](#7-security-controls-headers--known-boundaries)
8. [Complete REST & Discovery API Reference](#8-complete-rest--discovery-api-reference)
9. [Scalability, Caching & Connection Pooling](#9-scalability-caching--connection-pooling)
10. [Monitoring, Observability & Telemetry](#10-monitoring-observability--telemetry)
11. [Automated Testing, CI Pipeline & Verification](#11-automated-testing-ci-pipeline--verification)
12. [Deployment, Environment Config, Crons & Seeding](#12-deployment-environment-config-crons--seeding)
13. [Architectural Decision Records (ADRs) & Honest Trade-Offs](#13-architectural-decision-records-adrs--honest-trade-offs)
14. [Technical Interview Q&A & Design Rationale Playbook](#14-technical-interview-qa--design-rationale-playbook)

> **Interactive Visual Diagrams**: In addition to the Mermaid diagrams embedded throughout this document, standalone interactive HTML diagrams exist in [`public/diagrams/system-architecture.html`](../public/diagrams/system-architecture.html), [`public/diagrams/oa-execution-sequence.html`](../public/diagrams/oa-execution-sequence.html), and [`public/diagrams/proctoring-pipeline.html`](../public/diagrams/proctoring-pipeline.html).

---

## 1. Executive Summary & Verified Codebase Scale

**BigO** (`oa-prep` / `bigoprep.tech`) is a full-stack technical interview preparation platform, CS knowledge base, and proctored Online Assessment (OA) simulator built with **Next.js 16.3.0** (App Router), **React 19.2.8**, **TypeScript 5**, **MongoDB + Mongoose 9.9.1**, **Upstash Redis & QStash**, **BetterAuth 1.6.26**, **Cashfree Payments**, **Docker Piston / Judge0**, and client-side **TensorFlow.js**.

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                 VERIFIED REPOSITORY SCALE                                        │
├──────────────────────────────┬──────────────────────────────┬────────────────────────────────────┤
│  Source: 70,404 LOC          │  Files: 452 TS/TSX Files     │  Handlers: 82 API (84 Total Routes)│
│  Models: 25 Mongoose Schemas │  UI Units: 117 Components    │  App Pages: 63 Next.js Routes      │
│  Tests: 40 Specs (10 Files)  │  DSA: 19 Patterns (878 Q)    │  Non-Standard: 100 Q (9 Buckets)   │
│  OAs: 6 Seeded Company Packs │  Flashcards: 18 Seeded Cards │  Observability: OTel + Prometheus  │
└──────────────────────────────┴──────────────────────────────┴────────────────────────────────────┘
```

### Core Platform Capabilities
1. **Curated Prep Curricula & Spaced Repetition**: `19` core DSA patterns (`172` variations, `878` problems in [`data/pattern-dsa/`](../data/pattern-dsa)), `100` non-standard problems across `9` categories ([`data/non-standard-dsa/non-standard-problems.json`](../data/non-standard-dsa/non-standard-problems.json)), Core CS subject notes + `6` advanced system-design topics, and `18` seeded interview flashcards backed by 4-tier Leitner SRS.
2. **Proctored Company OA Simulator**: `6` seeded corporate-style timed OAs (`free-universal-diagnostic-oa`, Amazon, Google, Uber, Microsoft, Atlassian in [`data/assessments/company-oa-seeds.ts`](../data/assessments/company-oa-seeds.ts)) featuring Monaco Editor (`C++`, `Python`, `Java`), `localStorage` draft recovery, fullscreen/tab/paste containment, polyglot test-driver synthesis, isolated container code execution (`Piston` → `Judge0` → mock fallback), and hidden test-suite grading.
3. **Client-Side Multimodal Proctoring**: TensorFlow.js (`@tensorflow-models/blazeface` + `@tensorflow-models/coco-ssd`) + optical fallback ([`lib/proctor/vision/device-analyzer.ts`](../lib/proctor/vision/device-analyzer.ts)) + Web Audio 256-point FFT RMS analysis running locally in the browser, paired with server-side weighted cheating risk calculation and Groq / Hugging Face / deterministic forensic narratives.
4. **Multi-Platform CP Radar & Cashfree Monetization**: Codeforces, LeetCode, CodeChef, and AtCoder handle sync, 15-minute GitHub Actions contest alerts via Upstash QStash + Resend, dynamic INR/USD Cashfree orders & subscriptions with `ProcessedWebhookEvent` replay protection, Pro-gated AI revision notes, and SuperAdmin consoles.

---

## 2. Technology Stack & Dependencies Matrix

Verified directly against [`package.json`](../package.json):

| Layer / Domain | Technology | Verified Version | Primary Codebase Modules |
| --- | --- | --- | --- |
| **Core Framework** | Next.js (App Router) | `16.3.0` | [`app/**`](../app), [`next.config.mjs`](../next.config.mjs), [`proxy.ts`](../proxy.ts) |
| **UI Runtime** | React / React DOM | `19.2.8` | Server Components (`app/(app)/layout.tsx`), Client Components |
| **Language** | TypeScript | `^5` | Strict typing across frontend, API handlers, models, tests |
| **Design & Primitives** | Tailwind CSS + Base UI + shadcn | `tailwindcss ^4`, `@base-ui/react ^1.7.0`, `shadcn ^4.21.0`, `cva ^0.7.1`, `tailwind-merge ^3.6.0` | [`app/globals.css`](../app/globals.css), [`components/ui/*`](../components/ui) |
| **Motion & 3D** | Framer Motion / Motion / Lenis / Three.js | `framer-motion ^13.1.0`, `motion ^13.4.6`, `lenis ^1.3.26`, `three ^0.186.1` | Landing UX, [`components/auth/AuthParallaxShowcase.tsx`](../components/auth/AuthParallaxShowcase.tsx) |
| **Client Data & Caching** | TanStack Query v5 + Sync Persister | `^5.101.4` | [`lib/queries/*`](../lib/queries), [`lib/query-keys.ts`](../lib/query-keys.ts), [`lib/api/*`](../lib/api) |
| **IDE & Rich Content** | Monaco Editor, `@uiw/react-md-editor`, `react-markdown`, `rehype-sanitize`, `remark-gfm`, `shiki`, `mermaid` | `4.7.0`, `4.1.1`, `10.1.0`, `6.0.0`, `4.0.1`, `4.4.2`, `11.17.0` | [`app/(app)/oa/[slug]/test/page.tsx`](../app/%28app%29/oa/%5Bslug%5D/test/page.tsx), [`components/markdown/View.tsx`](../components/markdown/View.tsx), [`components/reader/ReaderLayout.tsx`](../components/reader/ReaderLayout.tsx) |
| **Forms & Charts** | React Hook Form, Recharts, Lucide, Sonner | `^7.85.0`, `^3.10.1`, `^1.30.0`, `^2.0.8` | [`components/dashboard/*`](../components/dashboard), [`components/admin/*`](../components/admin) |
| **Authentication** | BetterAuth | `^1.6.26` | [`lib/auth.ts`](../lib/auth.ts), [`lib/auth-client.ts`](../lib/auth-client.ts) |
| **Database & ODM** | MongoDB Driver + Mongoose | `mongodb ^7.5.0`, `mongoose ^9.9.1` | [`lib/db.ts`](../lib/db.ts), [`models/*.ts`](../models) |
| **Cache & Async Queue** | Upstash Redis + Upstash QStash | `@upstash/redis ^1.38.2`, `@upstash/qstash ^2.11.3` | [`lib/cache.ts`](../lib/cache.ts), [`lib/rate-limit.ts`](../lib/rate-limit.ts), [`lib/qstash.ts`](../lib/qstash.ts) |
| **Client CV & Audio** | TensorFlow.js + BlazeFace + COCO-SSD + Web Audio | `@tensorflow/tfjs ^4.22.0`, `blazeface ^0.1.0`, `coco-ssd ^2.2.3` | [`components/oa/ProctorCameraPip.tsx`](../components/oa/ProctorCameraPip.tsx), [`lib/proctor/*`](../lib/proctor) |
| **Code Sandbox** | Docker Piston + Judge0 | `ghcr.io/engineer-man/piston:latest`, Judge0 REST | [`docker-compose.runner.yml`](../docker-compose.runner.yml), [`lib/runner/*`](../lib/runner) |
| **Payments** | Cashfree PG & Subscriptions | Direct REST (`x-api-version: 2026-01-01`) + Cashfree JS SDK v3 | [`lib/payments/*`](../lib/payments), [`app/api/webhooks/cashfree/route.ts`](../app/api/webhooks/cashfree/route.ts) |
| **Email & Templates** | Resend + React Email | `resend ^6.18.1`, `@react-email/components ^1.0.12`, `@react-email/render ^2.1.0` | [`lib/email.ts`](../lib/email.ts), [`emails/*`](../emails) |
| **Validation** | Zod | `^4.4.3` | [`lib/config.ts`](../lib/config.ts), [`lib/zod/index.ts`](../lib/zod/index.ts) |
| **Observability** | OpenTelemetry + Prometheus + Grafana | `@opentelemetry/sdk-node ^0.221.0`, `@opentelemetry/api ^1.9.1` | [`instrumentation.ts`](../instrumentation.ts), [`lib/telemetry/*`](../lib/telemetry), [`docker-compose.telemetry.yml`](../docker-compose.telemetry.yml) |
| **Testing** | Vitest + Testing Library + JSDOM | `vitest ^4.1.11`, `@testing-library/react ^16.3.3`, `jsdom ^30.0.1` | [`vitest.config.mts`](../vitest.config.mts), [`tests/*`](../tests) |

---

## 3. System Architecture & Request Lifecycle

```mermaid
flowchart TD
    subgraph Browser ["Client Browser (React 19 + Next.js App Router)"]
        UI["Base UI, AuthButtons & Monaco IDE"]
        TF["TensorFlow.js (BlazeFace 180ms + COCO-SSD 450ms)"]
        Audio["Web Audio API (256-pt FFT RMS, 250ms)"]
        TQ["TanStack Query v5 + SyncStoragePersister"]
    end

    subgraph Edge ["Request Proxy (proxy.ts)"]
        Proxy["proxy.ts (/api/* & PROTECTED_PREFIXES)"]
        RedisRL["Upstash Redis Fixed-Window Limit (100/min IP)"]
    end

    subgraph Server ["Next.js Node Runtime"]
        AppLayout["app/(app)/layout.tsx Server Auth Check"]
        RH["82 API Route Handlers (/api/*)"]
        AuthGate["withAuth / withRole / withPro + 60s Session Cache"]
        AfterHook["Next.js after() Post-Response Activity Writes"]
    end

    subgraph Data ["Persistence, Caching & Payments"]
        Cache["lib/cache.ts (L1 Map + L2 Upstash Redis)"]
        Mongo["MongoDB Atlas (25 Mongoose Models)"]
        Cashfree["Cashfree REST API & HMAC Webhooks"]
    end

    subgraph Async ["Workers, Crons & Execution"]
        QStash["Upstash QStash -> /api/workers/email -> Resend"]
        Piston["Docker Piston -> Judge0 -> Mock Fallback"]
        LLMs["NVIDIA NIM / Groq / Hugging Face"]
        Crons["GitHub Actions (*/15m) & Vercel Crons"]
    end

    UI -->|HTTP / fetch| Proxy
    Proxy --> RedisRL
    Proxy --> AppLayout
    Proxy --> RH
    RH --> AuthGate
    RH --> Cache
    Cache --> Mongo
    RH --> Piston
    RH --> LLMs
    RH --> Cashfree
    RH -.->|after| AfterHook
    RH -->|enqueueEmail| QStash
    Crons --> RH
```

### Step-by-Step Request Path
1. **Next.js 16 Proxy ([`proxy.ts`](../proxy.ts))**:
   - Runs on `/api/:path*` and `PROTECTED_PREFIXES` (`/dashboard`, `/subjects`, `/dsa`, `/interview`, `/cheatsheets`, `/non-standard`, `/cp`, `/advanced`, `/search`, `/admin`).
   - On `/api/*`: resolves IP (`cf-connecting-ip` → `x-real-ip` → `x-forwarded-for` first hop) and enforces a **100 req/min** Upstash Redis fixed-window limit (`proxy:rl:<ip>`), returning `429` with `Retry-After`. Skips when `UPSTASH_REDIS_REST_URL` is absent (dev fallback).
   - On `PROTECTED_PREFIXES`: checks for `better-auth.session_token` or `__Secure-better-auth.session_token` cookie and redirects unauthenticated requests to `/sign-in?redirectTo=<path>`.
2. **Server Component Workspace Guard ([`app/(app)/layout.tsx`](../app/%28app%29/layout.tsx))**:
   - Executes `auth.api.getSession({ headers: await headers() })` on the server before streaming HTML (no client-side spinner flash).
   - Enforces three sequential gates: valid user session → `emailVerified === true` (else redirects to `/verify-email`) → `disabled === false` (else redirects to `/sign-in?error=account_disabled`).
3. **API Route Gate ([`lib/auth.ts`](../lib/auth.ts) & [`lib/entitlements.ts`](../lib/entitlements.ts))**:
   - `withAuth()` resolves sessions via `getCachedSession()` (SHA-256 of cookie + authorization header, `60s` TTL, max `5,000` entries), verifies `!disabled` and `emailVerified`, wraps the handler in an OpenTelemetry `traceSpan`, records HTTP metrics, injects `Cache-Control: private, no-cache, no-store, must-revalidate`, and standardizes error JSON.
   - `withRole('admin')` layers strict RBAC over `withAuth()`.
   - `withPro()` layers `requirePro()` entitlement enforcement over `withAuth()`.
4. **Post-Response Deferred Logging ([`lib/activity.ts`](../lib/activity.ts))**:
   - `recordActivity()` is synchronous and wraps `Activity.create(...)` inside Next.js `after()` with an internal `try/catch` so audit logging never blocks response latency or fails the primary mutation.

---

## 4. Storage Architecture & 25 MongoDB Collections

All 25 schemas are exported through [`models/index.ts`](../models/index.ts). Detailed field schemas live in [`docs/schema.md`](./schema.md).

| Domain | Collection / Model | Key Fields, Discriminators & Indexes |
| --- | --- | --- |
| **Auth & Users** | `user` ([`models/user.ts`](../models/user.ts)) | Singular `'user'` collection shared with BetterAuth. Adds `role`, `disabled`, `phone`, `bio`, `college`, `github`, `linkedin`, `portfolio`, `lastSeenAt`, `invitedBy`. |
| **Auth Tokens** | `otpverifications` ([`models/otp.ts`](../models/otp.ts)), `invites` ([`models/invite.ts`](../models/invite.ts)) | `OTPVerification`: `email`, `otpHash` (SHA-256), `attempts`, `expiresAt` (10m TTL). `Invite`: unique `tokenHash`, `role`, `expiresAt`. |
| **DSA & Problems** | `patterns` ([`models/pattern.ts`](../models/pattern.ts)), `problems` ([`models/problem.ts`](../models/problem.ts)), `userprogresses` ([`models/progress.ts`](../models/progress.ts)) | `Problem` uses Mongoose discriminator `kind`: `PatternProblem` (`pattern`), `NonStandardProblem` (`nonstandard`), `CpProblem` (`cp`) with partial indexes and weighted text index (`title: 5, notes: 1`). `UserProgress` tracks `{ userId, problemId }` (unique), `completed`, `revision`, `timesRevised`, `nextReviewAt`, `revisionConfidence`, `userNotes`. |
| **CS Knowledge & SRS** | `groups` ([`models/group.ts`](../models/group.ts)), `topics` ([`models/topic.ts`](../models/topic.ts)), `cheatsheets` ([`models/cheatsheet.ts`](../models/cheatsheet.ts)), `questions` ([`models/question.ts`](../models/question.ts)), `userquestionprogresses` ([`models/userQuestionProgress.ts`](../models/userQuestionProgress.ts)), `taxonomies` ([`models/taxonomy.ts`](../models/taxonomy.ts)) | `Group` uses discriminator `kind` (`subject` / `advanced`). `UserQuestionProgress` stores 4-tier Leitner SRS state (`status`, `confidence` 1–4, `nextReviewAt`, `timesReviewed`, `bookmarked`). |
| **OA Simulator** | `assessments` ([`models/assessment.ts`](../models/assessment.ts)), `assessment_submissions` ([`models/assessmentSubmission.ts`](../models/assessmentSubmission.ts)) | `Assessment`: company OA packs, problems, visible/hidden testcases, `isProOnly`, `passingScore`. `AssessmentSubmission`: `status` (`in_progress` \| `completed` \| `abandoned`), `problemResults`, `patternDiagnostic`, telemetry counters, `cheatingRiskPercentage`, `integrityVerdict`, `activityAnalysisNarrative`. |
| **Billing & Promos** | `subscription` ([`models/subscription.ts`](../models/subscription.ts)), `processed_webhook_events` ([`models/processedWebhookEvent.ts`](../models/processedWebhookEvent.ts)), `pricing_plans` ([`models/pricingPlan.ts`](../models/pricingPlan.ts)), `promo_codes` ([`models/promoCode.ts`](../models/promoCode.ts)) | `ProcessedWebhookEvent`: unique `eventId` (`sha256(rawBody)`) + **90-day TTL** for replay-safe webhooks. `PricingPlan`: dynamic INR/USD amounts. `PromoCode`: `discountType`, `applicablePlans`, atomic `redemptionCount`. |
| **CP & Contest Alerts** | `user_cp_profiles` ([`models/userCpProfile.ts`](../models/userCpProfile.ts)), `user_contest_histories` ([`models/userContestHistory.ts`](../models/userContestHistory.ts)), `contests` ([`models/contest.ts`](../models/contest.ts)), `contest_subscriptions` ([`models/contestSubscription.ts`](../models/contestSubscription.ts)), `contest_alert_logs` ([`models/contestAlertLog.ts`](../models/contestAlertLog.ts)) | `ContestAlertLog`: unique compound index `{ userId, contestId, leadTime }` absorbs concurrent `E11000` duplicates + **30-day TTL**. |
| **Audit & Moderation** | `activities` ([`models/activity.ts`](../models/activity.ts)), `feedbacks` ([`models/feedback.ts`](../models/feedback.ts)) | `Activity`: append-only audit stream written via `after()`. `Feedback`: bug/feature triage queue (`5/24h` rate-limited). |

### Core Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ USER_PROGRESS : tracks
    USER ||--o{ USER_QUESTION_PROGRESS : reviews
    USER ||--o{ ASSESSMENT_SUBMISSION : attempts
    USER ||--o| SUBSCRIPTION : holds
    USER ||--o| USER_CP_PROFILE : links
    USER ||--o{ CONTEST_SUBSCRIPTION : configures
    USER ||--o{ ACTIVITY : generates

    PATTERN ||--o{ PROBLEM : organizes
    PROBLEM ||--o{ USER_PROGRESS : has
    GROUP ||--o{ TOPIC : contains
    GROUP ||--o{ QUESTION : categorizes
    QUESTION ||--o{ USER_QUESTION_PROGRESS : has

    ASSESSMENT ||--o{ ASSESSMENT_SUBMISSION : receives
    CONTEST ||--o{ CONTEST_ALERT_LOG : triggers
    USER ||--o{ CONTEST_ALERT_LOG : deduplicates
    PROCESSED_WEBHOOK_EVENT }o--|| SUBSCRIPTION : guards
```

---

## 5. Core Product & Engineering Subsystems

### 5.1 OA Simulator, Polyglot Harness & Execution Engine
- **Exam Workspace ([`app/(app)/oa/[slug]/test/page.tsx`](../app/%28app%29/oa/%5Bslug%5D/test/page.tsx))**:
  - Multi-language **Monaco Editor** (`C++`, `Python`, `Java`) with `localStorage` draft recovery, countdown timer, fullscreen enforcement, `visibilitychange` focus tracking, and clipboard paste blocking (overrideable via `NEXT_PUBLIC_ALLOW_COPY_PASTE=true`).
- **Polyglot Driver Synthesis ([`lib/runner/harness.ts`](../lib/runner/harness.ts))**:
  - `parseInputAssignments()` splits inputs like `numCourses = 2, prerequisites = [[1,0]]` using bracket-depth and quote-state tracking so nested commas aren't broken.
  - Passes full standalone programs (`if __name__ ==`, `sys.stdin`, `input(`, `int main(`, `signed main(`, `auto main(`) through untouched.
  - Otherwise extracts the candidate's function/method signature, infers typed arguments (`vector<vector<int>>`, `vector<int>`, `vector<string>`, `string`, `bool`, `double`, `int`), injects a `main` / `__main__` driver, and formats outputs (lowercase booleans, compact JSON).
- **3-Tier Execution Chain ([`lib/runner/judge0.ts`](../lib/runner/judge0.ts))**:
  1. **Local Docker Piston** (`CODE_RUNNER_URL`, default `http://localhost:2000`): Executes Python `3.10.0`, C++ `10.2.0`, Java `15.0.2` via `POST /api/v2/execute` with `run_timeout: 3000ms` and `AbortSignal.timeout(10000ms)`, running testcases concurrently with `Promise.all`.
  2. **Remote Judge0** (`JUDGE0_API_URL` or RapidAPI): `cpu_time_limit: 2.0s`, `wall_time_limit: 5.0s`, `memory_limit: 262144` KB (`256 MB`).
  3. **Deterministic Fallback ([`lib/runner/mock-fallback.ts`](../lib/runner/mock-fallback.ts))**: Synthesizes safe fallback outputs when external runners are unavailable.
- **Run vs Submit Separation**:
  - `POST /api/oa/execute` enforces `12 req/min` per `userId` and runs **visible testcases only** (or custom input).
  - `POST /api/oa/assessments/[slug]/submit` is idempotent on `status === 'completed'`, evaluates **all visible + hidden testcases**, computes pattern diagnostics (`mastered` / `needs_practice` / `failed`), computes percentile, and triggers integrity scoring.

```mermaid
sequenceDiagram
    actor Candidate
    participant IDE as "Monaco IDE (test/page.tsx)"
    participant API as "POST /api/oa/execute"
    participant RL as "Upstash Redis (12/min)"
    participant Harness as "lib/runner/harness.ts"
    participant Piston as "Docker Piston (:2000)"
    participant Judge0 as "Remote Judge0"
    participant Mock as "mock-fallback.ts"

    Candidate->>IDE: "Click Run Code (C++/Py/Java)"
    IDE->>API: "POST code + visible testCases"
    API->>API: "auth.api.getSession() + Zod validate"
    API->>RL: "INCR + PEXPIRE (oa-exec:userId)"
    alt "Rate limit exceeded"
        RL-->>API: "count > 12"
        API-->>IDE: "429 Retry-After"
    else "Allowed"
        API->>Harness: "buildExecutableSource(code, lang, input)"
        Harness-->>API: "Wrapped program or passthrough"
        API->>Piston: "POST /api/v2/execute (3s timeout)"
        alt "Piston succeeds"
            Piston-->>API: "stdout / stderr / exit code"
        else "Piston unreachable or error"
            API->>Judge0: "POST /submissions (2s CPU, 256MB)"
            alt "Judge0 succeeds"
                Judge0-->>API: "Normalized result"
            else "No Judge0 configured"
                API->>Mock: "evaluateWithFallback()"
                Mock-->>API: "Deterministic fallback result"
            end
        end
        API-->>IDE: "Pass/fail per testcase + diagnostics"
    end
```

### 5.2 Client-Side Neural Proctoring & Forensic Grading
- **Why In-Browser Inference?** Eliminates server WebRTC/transcoding egress costs (`$0` media server bill) and keeps candidate video local to the browser.
- **Decoupled Detection Cadences ([`components/oa/ProctorCameraPip.tsx`](../components/oa/ProctorCameraPip.tsx))**:
  1. **Biometric & Gaze Loop (`180ms` — [`neural-face-detector.ts`](../lib/proctor/vision/neural-face-detector.ts))**:
     - Singleton promise loader prevents React Strict Mode duplicate-mount race conditions.
     - Calls `blazeFaceModel.estimateFaces(input, false)` (`returnTensors: false`).
     - Filters `prob >= 0.45`: `> 1` face → `multiple`; `0` faces + `skinPixelCount > 45` → `partial` (hand occlusion) vs `absent`.
     - Enforces `70%` bounding-box framing containment (`inScreenPercent < 70` → `no_face`) and computes 6-landmark 3D head pose: `|headYawRatio| > 0.46`, `headPitchRatio > 0.88`, or `headPitchRatio < 0.12` flags `diverted` gaze after sustained cycles.
  2. **Neural Device Loop (`450ms` — [`neural-device-detector.ts`](../lib/proctor/vision/neural-device-detector.ts))**:
     - Uses COCO-SSD `lite_mobilenet_v2` (`detect(input, 10, 0.20)`), **strictly gated on `faceStatus === 'verified'`** so device inference doesn't waste GPU cycles while a face is absent.
     - Thresholds: `cell phone >= 0.32`, `remote >= 0.42` (angled phones often map to `remote`), `book >= 0.40`, `person >= 0.50` (`>= 2` persons → multiple people).
  3. **Optical Peripheral Phone Detector ([`device-analyzer.ts`](../lib/proctor/vision/device-analyzer.ts))**:
     - Scans `160x120` canvas frames outside a dynamic head/collar exclusion box (`halfW = max(18, boxWidth * 0.75)`, `top = -0.95 * boxHeight`, `bottom = +0.85 * boxHeight`) across 3 isolated zones (`left`, `right`, `lower`) so dark pixels on opposite sides never merge into false bounding boxes. Detects lit screens (`Y >= 155`) or dark bezels (`Y <= 82`) matching smartphone aspect ratios.
  4. **Acoustic Monitor (`250ms` — [`acoustic-analyzer.ts`](../lib/proctor/audio/acoustic-analyzer.ts))**:
     - Web Audio `AnalyserNode` (`fftSize = 256`); computes normalized `0–100` RMS volume and triggers `voice_detected` after `5` consecutive cycles `> 28` (`15s` cooldown).
- **Exact Server Cheating Risk Formula ([`app/api/oa/assessments/[slug]/submit/route.ts`](../app/api/oa/assessments/%5Bslug%5D/submit/route.ts))**:
  $$\text{Risk} = \min\Big(100,\; \max\big(0,\; \text{round}(12 T_{\text{tab}} + \text{round}(0.4 T_{\text{away}}) + 10 P_{\text{blocked}} + P_{\text{paste}} + 15 F_{\text{absent}} + 25 F_{\text{multi}} + 8 G_{\text{diverted}} + 8 V_{\text{voice}} + 25 I_{\text{noCam}})\big)\Big)$$
  where $P_{\text{paste}} = 35$ if `largePasteDetected` else $\max(0, \text{pasteCount} - 2) \times 8$.
  - **Verdicts**: `< 15` = `clean`, `15–44` = `suspicious`, `>= 45` = `flagged`.
  - **Forensic Summary ([`lib/proctor/activity-analyzer.ts`](../lib/proctor/activity-analyzer.ts))**: Calls `GROQ_API_KEY` → `else if` `HUGGINGFACE_API_KEY` → deterministic Markdown synthesizer ([`deterministic-fallback.ts`](../lib/proctor/deterministic-fallback.ts)).
  - **Cloudflare R2 Uploader ([`lib/proctor/storage.ts`](../lib/proctor/storage.ts))**: Zero-dependency `node:crypto` AWS SigV4 `PUT` signer (`region = 'auto'`, `service = 's3'`) with base64 data-URI fallback. *(Note: Implemented and tested as a standalone module; the live exam UI currently transmits text/event telemetry without calling `uploadProctorSnapshot`.)*

```mermaid
flowchart TD
    Cam["Webcam MediaStream (ProctorCameraPip.tsx)"] --> FaceLoop["180ms BlazeFace Loop (returnTensors=false)"]
    Cam --> DeviceLoop["450ms COCO-SSD Loop (Gated: faceStatus == verified)"]
    Cam --> OpticalLoop["160x120 Optical Fallback (device-analyzer.ts)"]
    Mic["Microphone MediaStream"] --> AudioLoop["250ms Web Audio 256-pt FFT RMS"]

    FaceLoop -->|"prob >= 0.45, 70% framing, yaw/pitch"| Cooldown["Cooldown & Streak Debounce"]
    DeviceLoop -->|"cell phone >= 0.32, remote >= 0.42, book >= 0.40"| Cooldown
    OpticalLoop -->|"Excludes head/collar box; 3 peripheral zones"| Cooldown
    AudioLoop -->|"normalizedVolume > 28 for 5 cycles"| Cooldown

    Cooldown --> Timeline["Client telemetryTimeline + Counters"]
    Timeline -->|"POST /api/oa/assessments/[slug]/submit"| ServerScore["Server Weighted Penalty Formula (0-100)"]
    ServerScore -->|"<15 clean | 15-44 suspicious | >=45 flagged"| LLM["Groq -> HF -> Deterministic Audit Narrative"]
    LLM --> DB["Persist AssessmentSubmission"]
```

### 5.3 DSA Patterns, Spaced Repetition (SRS) & AI Revision Notes
- **Two Distinct SRS Models**:
  1. **DSA Problems ([`app/api/problems/revision/route.ts`](../app/api/problems/revision/route.ts))**: `struggled` → **2 days**, `good` → **7 days**, `mastered` → **30 days**.
  2. **Interview Flashcards ([`components/interview/FlashcardDeck.tsx`](../components/interview/FlashcardDeck.tsx), [`app/api/questions/[id]/progress/route.ts`](../app/api/questions/%5Bid%5D/progress/route.ts))**: 4-tier Leitner intervals → `[1] Again` = **1 day**, `[2] Hard` = **3 days**, `[3] Good` = **7 days**, `[4] Easy` = **21 days** (or **30 days** when explicitly set to `mastered`).
- **Pro AI Revision Notes ([`lib/ai/revision-notes.ts`](../lib/ai/revision-notes.ts), [`app/api/problems/ai-notes/route.ts`](../app/api/problems/ai-notes/route.ts))**:
  - Gated on `entitlement.isPro || entitlement.isAdmin` (`403 UPGRADE_REQUIRED` otherwise).
  - Failover chain: **NVIDIA NIM** (candidate Nemotron models, `35s` timeout) → **Groq** → **Hugging Face** → **deterministic C++/Java/Python fallback**.
  - Consecutive fenced code blocks (`cpp`, `java`, `python`) are automatically grouped into LeetCode-style language tabs by [`components/markdown/View.tsx`](../components/markdown/View.tsx).

### 5.4 Multi-Platform CP Sync, Async Queues & Contest Alerts
- **CP Sync ([`lib/contests/`](../lib/contests))**: Verifies handles and ingests contest rating histories across Codeforces, LeetCode, CodeChef, and AtCoder, calculating a normalized composite score.
- **Async Email Queue ([`lib/qstash.ts`](../lib/qstash.ts), [`app/api/workers/email/route.ts`](../app/api/workers/email/route.ts))**:
  - `enqueueEmail()` publishes to Upstash QStash (`retries: 3`) in production, and falls back to Next.js `after()` when `QSTASH_TOKEN` is missing or `NEXT_PUBLIC_APP_URL` is loopback (`localhost` / `127.0.0.1`).
  - `/api/workers/email` verifies `upstash-signature` via `@upstash/qstash` `Receiver` (**fail-closed in production** if `QSTASH_CURRENT_SIGNING_KEY` is missing) and dispatches React Email templates via Resend.
- **Contest Alert Pipeline ([`app/api/cron/contest-alerts/route.ts`](../app/api/cron/contest-alerts/route.ts))**:
  - Triggered every `15` minutes by `.github/workflows/contest-alerts-cron.yml` with `Bearer $CRON_SECRET`.
  - Scans `24h` (`20h–26h`), `2h` (`90m–150m`), and `30m` (`10m–50m`) windows and performs an atomic insert into `ContestAlertLog` (unique `{ userId, contestId, leadTime }`) so `E11000` guarantees zero duplicate notifications.

```mermaid
flowchart LR
    GHA["GitHub Actions (*/15m cron)"] -->|"Bearer CRON_SECRET"| Cron["/api/cron/contest-alerts"]
    Cron -->|"Query 24h / 2h / 30m windows"| DB["MongoDB Contest + ContestSubscription"]
    Cron -->|"Atomic insert {userId, contestId, leadTime}"| Log["ContestAlertLog (Unique Index + 30d TTL)"]
    Log -->|"E11000 Duplicate"| Skip["Skip Already Notified"]
    Log -->|"Inserted"| Enqueue["enqueueEmail() (lib/qstash.ts)"]
    Enqueue -->|"Prod"| QStash["Upstash QStash (retries: 3)"]
    Enqueue -->|"Dev / Loopback"| After["Next.js after()"]
    QStash -->|"upstash-signature verified"| Worker["/api/workers/email"]
    Worker --> Resend["Resend + React Email Templates"]
    After --> Resend
```

### 5.5 Cashfree Billing, Dynamic Pricing & Webhook Idempotency
**Files:** [`lib/payments/cashfree.ts`](../lib/payments/cashfree.ts), [`lib/payments/fulfillment.ts`](../lib/payments/fulfillment.ts), [`app/api/checkout/route.ts`](../app/api/checkout/route.ts), [`app/api/checkout/verify-session/route.ts`](../app/api/checkout/verify-session/route.ts), [`app/api/webhooks/cashfree/route.ts`](../app/api/webhooks/cashfree/route.ts), [`app/api/subscription/cancel/route.ts`](../app/api/subscription/cancel/route.ts)

- **Supported Plans & Currencies**: `pro_monthly` (`₹1,199` / `$14`), `pro_annual` (`₹7,499` / `$89`), and one-time 75-day `oa_pass` (`₹3,299` / `$39`), dynamically configurable in MongoDB `pricing_plans` via `/admin/billing/pricing`.
- **Order vs Subscription Flow**: `oa_pass` creates a Cashfree PG `/orders` session; recurring `pro_monthly`/`pro_annual` create `/subscriptions` sessions with upfront authorization, launched via Cashfree Web Checkout JS SDK v3.
- **Multi-Layer Webhook Security & Idempotency**:
  1. Reads raw request text (`await req.text()`) and verifies `x-webhook-signature` = Base64(`HMAC-SHA256(CASHFREE_CLIENT_SECRET, timestamp + rawBody)`) with `crypto.timingSafeEqual`.
  2. **Anti-Replay Window**: Rejects webhook timestamps older than `10` minutes.
  3. **Durable Deduplication**: Inserts `sha256(rawBody)` into `ProcessedWebhookEvent` (unique index + 90-day TTL). Duplicate events immediately return `{ received: true, duplicate: true }`.
  4. **Retry-Safe Rollback**: If downstream processing throws, the `catch` block deletes the `ProcessedWebhookEvent` document and returns `500` so Cashfree retries still execute cleanly.
  5. **Idempotent Fulfillment (`activateSubscription`)**: Multiple events (`PAYMENT_SUCCESS_WEBHOOK`, `SUBSCRIPTION_AUTH_STATUS`, `SUBSCRIPTION_STATUS_CHANGED`, or `/api/checkout/verify-session`) can confirm the same mandate; checking `existing` by `{ userId, provider, subscriptionId }` guarantees `currentPeriodEnd` isn't extended twice and `PromoCode.redemptionCount` increments only once.
- **Cancellation (`POST /api/subscription/cancel`)**: Calls Cashfree's manage-subscription API (`cancelSubscription`) and sets `cancelAtPeriodEnd: true` while preserving Pro access through `currentPeriodEnd`.

```mermaid
sequenceDiagram
    actor User
    participant CheckoutAPI as "POST /api/checkout"
    participant Cashfree as "Cashfree PG / Subscriptions API"
    participant VerifyAPI as "POST /api/checkout/verify-session"
    participant Webhook as "POST /api/webhooks/cashfree"
    participant Dedupe as "ProcessedWebhookEvent (90d TTL)"
    participant Sub as "Subscription + PromoCode"

    User->>CheckoutAPI: "Select plan, currency (INR/USD), promoCode"
    CheckoutAPI->>Cashfree: "Create /orders (oa_pass) or /subscriptions (pro)"
    Cashfree-->>User: "Hosted Cashfree Checkout JS v3 session"
    User->>VerifyAPI: "Return redirect (verify orderId/subscriptionId)"
    VerifyAPI->>Cashfree: "GET order/subscription + verify tags.userId"
    VerifyAPI->>Sub: "activateSubscription() idempotent upsert"

    Cashfree->>Webhook: "POST event + x-webhook-signature + x-webhook-timestamp"
    Webhook->>Webhook: "Verify HMAC-SHA256(timestamp + rawBody) & <10m age"
    Webhook->>Dedupe: "Insert eventId = sha256(rawBody)"
    alt "E11000 Duplicate Event"
        Dedupe-->>Webhook: "Duplicate key error"
        Webhook-->>Cashfree: "200 { received: true, duplicate: true }"
    else "First Seen"
        Webhook->>Sub: "activateSubscription() / update status"
        alt "DB Fulfillment Throws"
            Webhook->>Dedupe: "Delete eventId so Cashfree retry works"
            Webhook-->>Cashfree: "500 Retryable Error"
        else "Success"
            Webhook-->>Cashfree: "200 { received: true }"
        end
    end
```

---

## 6. Authentication, Authorization & Session Caching

- **BetterAuth Configuration ([`lib/auth.ts`](../lib/auth.ts))**:
  - Backed by `mongodbAdapter(client.db(env.MONGODB_DB))` using a dedicated native `MongoClient`.
  - Enables email/password (`autoSignIn: true`), Google OAuth, GitHub OAuth, and BetterAuth DB rate limits (`100/60s` global, `5/60s` on `/sign-in/email` and `/sign-up/email`).
- **6-Digit Email OTP ([`app/api/auth/otp/send/route.ts`](../app/api/auth/otp/send/route.ts), [`verify/route.ts`](../app/api/auth/otp/verify/route.ts))**:
  - Generates `crypto.randomInt(100000, 999999)`, stores SHA-256 hash (`10m` TTL), enforces `5/10m` send limit (`60s` cooldown) and `10/10m` verify limit (`5` max attempts), and verifies with `crypto.timingSafeEqual`.
- **Auth UI UX ([`components/auth/AuthButtons.tsx`](../components/auth/AuthButtons.tsx), [`components/ui/button.tsx`](../components/ui/button.tsx))**:
  - `AuthSubmitButton` and `GoogleAuthButton` share `loading` / `loadingText` props to mutually lock concurrent form/OAuth submissions and cleanly recover on error.
- **Session Cache (`getCachedSession`)**:
  - Caches BetterAuth session lookups in an in-process `Map` (`SESSION_CACHE_TTL_MS = 60_000`, capped at `5,000` keys with oldest-key eviction) keyed by SHA-256 of `cookie:authorization`.
- **Route Wrappers**: `withAuth()`, `withRole('admin')`, and `withPro()`.

```mermaid
sequenceDiagram
    actor Client
    participant Proxy as "proxy.ts"
    participant Layout as "app/(app)/layout.tsx"
    participant WithAuth as "withAuth() (lib/auth.ts)"
    participant Cache as "sessionCache (Map, 60s TTL, max 5000)"
    participant BetterAuth as "BetterAuth + MongoDB"

    Client->>Proxy: "Request /dashboard or /api/*"
    Proxy->>Proxy: "Check cookie presence / 100 req/min Redis RL"
    Proxy->>Layout: "Forward page request"
    Layout->>BetterAuth: "getSession() -> verify emailVerified & !disabled"
    Client->>WithAuth: "API call"
    WithAuth->>Cache: "Lookup sha256(cookie:auth)"
    alt "Cache Hit (< 60s)"
        Cache-->>WithAuth: "Return cached session"
    else "Cache Miss"
        WithAuth->>BetterAuth: "auth.api.getSession()"
        BetterAuth-->>WithAuth: "Session + User"
        WithAuth->>Cache: "Store (evict oldest if size > 5000)"
    end
    WithAuth->>WithAuth: "Check !disabled && emailVerified + traceSpan"
    WithAuth-->>Client: "JSON + Cache-Control: private, no-store"
```

---

## 7. Security Controls, Headers & Known Boundaries

### Active Controls
- **HTTP Security Headers ([`next.config.mjs`](../next.config.mjs))**:
  - `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `Referrer-Policy: strict-origin-when-cross-origin`.
  - `Permissions-Policy: camera=(self), microphone=(self), geolocation=(), payment=(self)` (required for browser proctoring & Cashfree checkout).
  - `Cross-Origin-Opener-Policy: same-origin-allow-popups` (required for OAuth & payment popups).
  - `Content-Security-Policy` with `worker-src 'self' blob:` (required for Monaco Editor web workers & TFJS) and `frame-ancestors 'none'`.
- **XSS Sanitization ([`components/markdown/View.tsx`](../components/markdown/View.tsx), [`lib/markdown/sanitize.ts`](../lib/markdown/sanitize.ts))**: All user/AI Markdown passes through `remark-gfm` + `rehype-sanitize`.
- **Admin Upload Hardening ([`app/api/upload/route.ts`](../app/api/upload/route.ts))**: Restricted to `withRole('admin')`, `10/min` rate limit, `2MB` max size, **magic-byte signature verification** (PNG/JPEG/WebP/GIF), and `crypto.randomUUID()` filenames stored in `public/uploads/`.
- **Rate Limiting Summary ([`lib/rate-limit.ts`](../lib/rate-limit.ts) & [`proxy.ts`](../proxy.ts))**:
  - Global `/api/*` (`proxy.ts`): `100 req/min` per IP.
  - `/api/oa/execute`: `12 req/min` per `userId`.
  - `/api/promo/validate`: `15 req/min` per IP.
  - `/api/auth/otp/send`: `5 req/10min` per IP (+ 60s email cooldown).
  - `/api/auth/otp/verify`: `10 req/10min` per IP (+ 5 attempts max).
  - `/api/invites/:token/accept`: `5 req/min` per IP.
  - `/api/upload`: `10 req/min` per admin `userId`.
  - `/api/feedback`: `5 req/24h` (Redis + MongoDB fallback).
  - `/api/contests/subscription` (`action: 'test'`): `3 req/hr`.
- **Cookie & Analytics Notice**: [`CookieConsentBanner`](../components/legal/CookieConsentBanner.tsx) stores preference in `localStorage` (`BIGO_COOKIE_CONSENT_V1`), while [`AnalyticsProvider`](../components/analytics/AnalyticsProvider.tsx) mounts GA4/PostHog when `NEXT_PUBLIC_GA_ID` / `NEXT_PUBLIC_POSTHOG_KEY` are configured. No OA biometric telemetry is ever sent to analytics.

### Known Boundaries & Gaps (Transparency Notes)
1. **Rate Limiter Algorithm**: Both `proxy.ts` and `lib/rate-limit.ts` use Redis **Fixed-Window Counters** (`INCR` + `PEXPIRE` when `count === 1`), even though comments in `lib/rate-limit.ts` and `execute/route.ts` mention "sliding window". Known trade-off: permits up to `2×` bursts across window boundaries and fails open when Redis is unconfigured.
2. **`/api/oa/*` Direct Session Checks**: `/api/oa/execute` and `/api/oa/assessments/[slug]/{start,submit}` call `auth.api.getSession()` directly rather than `withAuth()`, bypassing `withAuth()`'s `disabled`/`emailVerified` checks and OpenTelemetry span wrapper (though `app/(app)/layout.tsx` blocks unverified/disabled UI access).
3. **`60s` Session Cache Revocation Window**: Disabling a user in admin can take up to `60s` to take effect in `withAuth()` unless an explicit Redis revocation check is added.
4. **Unbounded L1 `memoryCache`**: `lib/cache.ts` has no max-key cap (safe today because only low-cardinality global keys use it, unlike `sessionCache`'s `5,000`-entry cap).
5. **Admin Settings Preview**: `/admin/settings` ([`app/(admin)/admin/settings/page.tsx`](../app/%28admin%29/admin/settings/page.tsx)) is currently a local UI-state preview without a backend persistence endpoint.
6. **Client-Side Proctoring Trust**: Because vision/audio inference runs in the browser, final telemetry counters submitted to `/api/oa/assessments/[slug]/submit` are client-reported (mitigatable in higher tiers by streaming periodic heartbeats and invoking `lib/proctor/storage.ts` R2 snapshots).
7. **Piston Local Compose**: [`docker-compose.runner.yml`](../docker-compose.runner.yml) uses `privileged: true` without compose CPU/memory caps for local development.

---

## 8. Complete REST & Discovery API Reference

`82` REST route handlers under `/api/*` + `2` GEO routes (`/llms.txt`, `/llms-full.txt`) + `/sitemap.xml` & `/robots.txt` (full payload specs in [`docs/api.md`](./api.md)):

| Domain | Endpoints | Auth Gate |
| --- | --- | --- |
| **Auth & Invites** | `GET/POST /api/auth/[...all]`, `POST /api/auth/otp/{send,verify}`, `GET /api/invites/:token`, `POST /api/invites/:token/accept` | Public (rate-limited) |
| **Profile, Stats & Search** | `GET/PATCH /api/profile`, `GET /api/activity`, `GET /api/dashboard/stats`, `GET /api/search`, `GET /api/export`, `GET /api/stats` | `withAuth` (`GET /api/stats` Public + cached) |
| **Groups, Topics & Cheatsheets** | `GET/POST /api/groups`, `GET/PATCH/PUT/DELETE /api/groups/:id`, `GET/POST /api/topics`, `GET/PUT/PATCH/DELETE /api/topics/:id`, `GET/POST /api/cheatsheets`, `GET/PATCH/DELETE /api/cheatsheets/:id` | `withAuth` reads / `withRole('admin')` mutations |
| **Problems, SRS & AI Notes** | `GET/POST /api/problems`, `GET/PATCH/DELETE /api/problems/:id`, `PATCH /api/problems/:id/completion`, `GET/POST /api/problems/progress`, `GET/PUT /api/problems/notes`, `GET/POST /api/problems/revision`, `POST /api/problems/ai-notes` | `withAuth` (`ai-notes` requires Pro or Admin) |
| **Flashcards** | `GET/POST /api/questions`, `GET/PATCH/DELETE /api/questions/:id`, `POST /api/questions/:id/progress`, `GET /api/questions/stats` | `withAuth` (author/admin mutations) |
| **OA Simulator** | `GET /api/oa/assessments`, `GET /api/oa/assessments/:slug`, `POST /api/oa/assessments/:slug/start`, `POST /api/oa/execute`, `POST /api/oa/assessments/:slug/submit`, `GET /api/oa/submissions/:submissionId`, `POST /api/oa/ping` | Direct `auth.api.getSession()` (`:slug` GET optional) |
| **CP & Contests** | `GET/POST/DELETE /api/cp/handles`, `GET /api/cp/performance`, `GET /api/contests`, `GET/POST /api/contests/subscription`, `GET/POST /api/contests/unsubscribe` | `withAuth` (`/api/contests` & `unsubscribe` Public) |
| **Billing & Cashfree** | `GET /api/pricing`, `POST /api/promo/validate`, `GET /api/subscription`, `POST /api/checkout`, `POST /api/checkout/verify-session`, `GET /api/checkout/mock-confirm`, `POST /api/subscription/cancel`, `POST /api/webhooks/cashfree` | `withAuth` (`pricing`/`promo` Public; webhook HMAC-verified) |
| **Admin Operations** | `/api/admin/users/*`, `/api/admin/invites`, `/api/admin/taxonomies/*`, `/api/admin/activity`, `/api/admin/content/*` (patterns, variations, problems, non-standard, topics), `/api/admin/assessments/*`, `/api/admin/proctoring/*`, `/api/admin/system/runner`, `/api/admin/billing`, `/api/admin/pricing`, `/api/admin/promos/*`, `/api/admin/feedback/*`, `POST /api/upload`, `GET /api/metrics` | `withRole('admin')` |
| **Crons & Workers** | `GET/POST /api/cron/{contests-sync,contest-alerts,user-contests-sync,revision-alerts}`, `POST /api/workers/email` | `Bearer $CRON_SECRET` / QStash `upstash-signature` |
| **Feedback & GEO/SEO** | `GET/POST /api/feedback`, `GET /llms.txt`, `GET /llms-full.txt` (ISR `3600s`), `/sitemap.xml`, `/robots.txt` | Optional session (`feedback`) / Public |

---

## 9. Scalability, Caching & Connection Pooling

### Implemented Patterns
- **Two-Tier Cache ([`lib/cache.ts`](../lib/cache.ts))**: `withCache(key, ttlSeconds, fn)` checks **L1** in-process `Map` (`<1ms`) → **L2** Upstash Redis HTTP REST → **L3** MongoDB `$aggregate` (`global:stats` 600s, `global:problemDifficultyMap` 300s). `invalidateCache()` deletes from both L1 and L2.
- **Edge CDN Headers**: `GET /api/contests` emits `Cache-Control: public, max-age=60, stale-while-revalidate=600`, `CDN-Cache-Control: max-age=300`, `Vercel-CDN-Cache-Control: max-age=300`.
- **Database Connection Reuse ([`lib/db.ts`](../lib/db.ts))**: Caches connection promise on `(global as any).mongoose` with `bufferCommands: false`, `maxPoolSize: 10`, `minPoolSize: 2`, `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 45000`. *(Note: BetterAuth in `lib/auth.ts` also opens a native `MongoClient` pool at module load—important to account for against MongoDB Atlas M0's 500-connection ceiling under bursty serverless cold starts).*
- **Client Data Persistence**: TanStack Query v5 (`@tanstack/react-query-persist-client`) paired with centralized query keys ([`lib/query-keys.ts`](../lib/query-keys.ts)) minimizes redundant fetches across tab navigation.

### Modeled Capacity Estimates vs Observed Benchmarks
- **Modeled Estimate (`docs/scalability.md`)**: Targets **2,000 DAU (~120–200 concurrent users, ~600–1,200 API req/min)** on MongoDB Atlas M0/M10 + Upstash free/low-cost tiers. This is an architectural sizing estimate, **not** a live production load-test measurement.
- **Measured Utility**: [`scripts/benchmark-email-capacity.ts`](../scripts/benchmark-email-capacity.ts) benchmarks direct Resend roundtrips vs QStash enqueueing latency.

---

## 10. Monitoring, Observability & Telemetry

- **OpenTelemetry Boot ([`instrumentation.ts`](../instrumentation.ts) + [`lib/telemetry/index.ts`](../lib/telemetry/index.ts))**: Registers `NodeSDK` in `NEXT_RUNTIME === 'nodejs'` with service name (`OTEL_SERVICE_NAME || 'oa-prep'`) and graceful `SIGTERM` shutdown.
- **Structured Tracing & Metrics ([`lib/telemetry/tracer.ts`](../lib/telemetry/tracer.ts), [`metrics.ts`](../lib/telemetry/metrics.ts), [`logger.ts`](../lib/telemetry/logger.ts))**: Records HTTP request counts/statuses/durations, auth attempt outcomes, rate-limit rejections, DB query durations, and structured JSON error logs with SHA-256 hashed user IDs (`hashUserRef`).
- **Metrics Endpoint ([`GET /api/metrics`](../app/api/metrics/route.ts) & [`lib/telemetry/prometheus.ts`](../lib/telemetry/prometheus.ts))**: Admin-gated (`withRole('admin')`) endpoint outputting JSON or Prometheus exposition text (`?format=prometheus` or `Accept: text/plain`):
  - `http_requests_total`, `http_requests_by_status`, `http_request_duration_ms_avg`
  - `auth_attempts_total`, `auth_attempts_by_action`
  - `rate_limit_exceeded_total`
  - `db_queries_total`, `db_query_duration_ms_avg`, `app_uptime_seconds`
- **Local Monitoring Stack**: [`docker-compose.telemetry.yml`](../docker-compose.telemetry.yml) + [`grafana/`](../grafana) launches Prometheus (`:9090`) and Grafana (`:3001`) with pre-provisioned dashboards (`oa-prep-dashboard.json`).

---

## 11. Automated Testing, CI Pipeline & Verification

### Vitest Suite (`npm test`, `vitest.config.mts`)
**Verified: `22` test files / `80` passing tests (`100%` pass rate, JSDOM + Testing Library + V8 coverage + mocked services):**

| Category | Test File | Specs | What Is Verified |
| --- | --- | --- | --- |
| **Unit** | [`tests/unit/testcaseParser.test.ts`](../tests/unit/testcaseParser.test.ts) | `3` | Bracket/quote-aware competitive programming testcase parsing |
| **Unit** | [`tests/unit/runner.test.ts`](../tests/unit/runner.test.ts) | `5` | Harness generation for Python/C++/Java & runner execution logic |
| **Unit** | [`tests/unit/cache.test.ts`](../tests/unit/cache.test.ts) | `3` | Cache miss compute, L1 memory hit reuse, explicit key invalidation |
| **Unit** | [`tests/unit/cashfree.test.ts`](../tests/unit/cashfree.test.ts) | `4` | Cashfree HMAC signature verification, tamper rejection, session creation, replay timestamp freshness |
| **Unit** | [`tests/unit/config.test.ts`](../tests/unit/config.test.ts) | `3` | `parseEnv` valid env pass-through, fail-fast in prod, per-field fallback in dev |
| **Unit** | [`tests/unit/api-client.test.ts`](../tests/unit/api-client.test.ts) | `4` | `apiFetch` typed JSON parsing, `ApiError` normalization, 401 redirect behavior |
| **Unit** | [`tests/unit/oa-proctoring-hook.test.ts`](../tests/unit/oa-proctoring-hook.test.ts) | `2` | OA proctoring hook listener wiring & violation telemetry capture |
| **Unit** | [`tests/unit/interview-flashcards.test.ts`](../tests/unit/interview-flashcards.test.ts) | `6` | Leitner flashcard SRS interval & mastery logic |
| **Unit** | [`tests/unit/revision-notes.test.ts`](../tests/unit/revision-notes.test.ts) | `4` | AI revision notes failover & deterministic Markdown structure |
| **Integration** | [`tests/integration/auth-gate.test.ts`](../tests/integration/auth-gate.test.ts) | `9` | `withAuth` (401 unauth, 403 disabled/unverified, sanitized 500 + requestId) & `withRole('admin')` (403 non-admin, 200 admin) |
| **Integration** | [`tests/integration/cashfree-webhook.test.ts`](../tests/integration/cashfree-webhook.test.ts) | `6` | Cashfree webhook HMAC verification, timestamp replay rejection, duplicate event idempotency, malformed JSON |
| **Integration** | [`tests/integration/oa-submit.test.ts`](../tests/integration/oa-submit.test.ts) | `7` | `/api/oa/assessments/[slug]/submit` grading, auth/disabled checks, idempotency, invalid payload |
| **Component** | [`tests/components/Badge.test.tsx`](../tests/components/Badge.test.tsx) | `4` | Badge variants & custom class composition |
| **Component** | [`tests/components/CommandPalette.test.tsx`](../tests/components/CommandPalette.test.tsx) | `1` | Command palette search & navigation |
| **Component** | [`tests/components/DataTable.test.tsx`](../tests/components/DataTable.test.tsx) | `1` | Admin table sorting, filtering & CSV export |
| **Component** | [`tests/components/ThemeToggle.test.tsx`](../tests/components/ThemeToggle.test.tsx) | `2` | Theme toggle button & accessibility text |
| **Component** | [`tests/components/AuthPages.test.tsx`](../tests/components/AuthPages.test.tsx) | `4` | Sign-up/Sign-in/Verify-email button loading states, mutex locking & error recovery |
| **Component** | [`tests/components/OaTestRunner.test.tsx`](../tests/components/OaTestRunner.test.tsx) | `3` | OA test runner timer, code execution & submission wiring |
| **Component** | [`tests/components/ProfilePage.test.tsx`](../tests/components/ProfilePage.test.tsx) | `3` | Profile overview tabs, error fallback & pattern progress filters |
| **Component** | [`tests/components/AdminAssessmentEditor.test.tsx`](../tests/components/AdminAssessmentEditor.test.tsx) | `2` | Admin assessment creation, test case sync & updates |
| **Component** | [`tests/components/LegalDocumentViewer.test.tsx`](../tests/components/LegalDocumentViewer.test.tsx) | `2` | Legal policy viewer document switching & browser history sync |
| **Component** | [`tests/components/InterviewSubjectPage.test.tsx`](../tests/components/InterviewSubjectPage.test.tsx) | `2` | Interview subject drill mode & custom flashcard creation |

### GitHub Actions CI ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml))
Runs on every push and PR to `main`/`master` on Node 22:
1. `npx tsc --noEmit` (strict TypeScript check)
2. `npm run lint` (`eslint app lib components models hooks types`, zero errors allowed)
3. `npm run test:coverage` (Vitest 80 specs + V8 coverage report)
4. `npm run build` (Next.js production build with test/mock env vars)
5. Soft file-size guardrail warning on changed `.ts`/`.tsx` files over 300 lines

### Contributing Guardrails ([`CONTRIBUTING.md`](../CONTRIBUTING.md))
API wrappers (`withAuth` / `withRole` / `withPublic`), typed data-fetching (`apiFetch` + `lib/queries/`), ESLint error rules (`no-explicit-any`, `no-unused-vars`, `no-console`, `react-hooks/exhaustive-deps`, restricted raw `fetch`), ~300-line component soft limit, and pre-commit hook usage are documented in [`CONTRIBUTING.md`](../CONTRIBUTING.md).

### Remaining Test Coverage Gaps
No automated CI/E2E browser tests currently exercise live TensorFlow.js webcam inference frames, live Docker Piston container HTTP execution, or `/api/cron/*` routes end-to-end against a real MongoDB instance.

---

## 12. Deployment, Environment Config, Crons & Seeding

### Environment Validation ([`lib/config.ts`](../lib/config.ts))
All core env vars are parsed via Zod (`envSchema`) with safe dev defaults:
- **DB & Auth**: `MONGODB_URI`, `MONGODB_DB`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `GITHUB_CLIENT_*`, `GOOGLE_CLIENT_*`, `ADMIN_BOOTSTRAP_EMAIL`, `INVITE_TOKEN_TTL_HOURS`.
- **Upstash & Email**: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `CRON_SECRET`.
- **Cashfree**: `CASHFREE_CLIENT_ID`, `CASHFREE_CLIENT_SECRET`, `CASHFREE_ENVIRONMENT`, `CASHFREE_API_VERSION` (`2026-01-01`), `CASHFREE_DEFAULT_CUSTOMER_PHONE`, `NEXT_PUBLIC_CASHFREE_ENVIRONMENT`, `PAYMENT_PROVIDER`.
- **Code Runner & AI**: `CODE_RUNNER_URL`, `JUDGE0_API_URL`, `JUDGE0_RAPIDAPI_KEY`, `NVIDIA_API_KEY` / `NVIDIA_MODEL`, `GROQ_API_KEY`, `HUGGINGFACE_API_KEY`.
- **Optional R2 & Analytics**: `CLOUDFLARE_R2_ACCOUNT_ID`, `CLOUDFLARE_R2_ACCESS_KEY_ID`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY`, `CLOUDFLARE_R2_BUCKET_NAME`, `CLOUDFLARE_R2_PUBLIC_URL`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_POSTHOG_KEY`.

### Scheduled Crons ([`vercel.json`](../vercel.json) & GitHub Actions)
- `0 0 * * *` (Vercel): `/api/cron/contests-sync` (syncs CF/LC/CC/AC upcoming contests)
- `0 2 * * *` (Vercel): `/api/cron/user-contests-sync` (syncs user CP profiles & rating histories)
- `0 18 * * 0` (Vercel): `/api/cron/revision-alerts` (Sunday weekly SRS revision digest)
- `*/15 * * * *` (GitHub Actions [`.github/workflows/contest-alerts-cron.yml`](../.github/workflows/contest-alerts-cron.yml)): `/api/cron/contest-alerts` (evaluates `24h`, `2h`, `30m` windows)

### Local Runners & Seeding Commands
```bash
# Start local Docker Piston code runner (port 2000) and Prometheus/Grafana stack (9090/3001)
docker compose -f docker-compose.runner.yml up -d
docker compose -f docker-compose.telemetry.yml up -d

# Seed databases & promote admin
npm run seed:patterns
npm run seed:assessments
npm run seed:interview
npm run seed:nonstandard
npx tsx scripts/seed-advanced-topics.ts
npx tsx scripts/promote-admin.ts --email admin@example.com
```

---

## 13. Architectural Decision Records (ADRs) & Honest Trade-Offs

| # | Decision | Rationale | Trade-Off & Mitigation / Next Step |
| --- | --- | --- | --- |
| **ADR-01** | Client-side TensorFlow.js vs server WebRTC proctoring | Keeps webcam media private and eliminates video streaming/transcoding server costs | Telemetry is client-reported on submit; mitigate by wiring periodic signed heartbeats + `storage.ts` R2 snapshots |
| **ADR-02** | Dual-loop CV (`180ms` BlazeFace / `450ms` COCO-SSD) + `returnTensors: false` | Prevents heavy object detection from blocking Monaco IDE typing and avoids manual tensor management | Needs `tf.tidy()` if custom raw `tf.Tensor` ops are ever introduced; device checks gated on `faceStatus === 'verified'` |
| **ADR-03** | Zero-dep AWS SigV4 signer (`lib/proctor/storage.ts`) | Uses native `node:crypto` instead of `@aws-sdk/client-s3` bundle overhead | Currently unused in live exam page (`test/page.tsx`) |
| **ADR-04** | Next.js 16 `after()` (`lib/activity.ts` & dev `lib/qstash.ts`) | Decouples audit writes and dev email sends without dropping unawaited promises in serverless | Requires Node runtime support; production emails use QStash (`retries: 3`) |
| **ADR-05** | Upstash Redis & QStash HTTP REST clients | Avoids TCP connection exhaustion on Vercel serverless Lambdas | Redis limiters use fixed-window `INCR`+`PEXPIRE` (allows `2×` edge bursts; upgradeable to Sorted Set sliding window) |
| **ADR-06** | Direct Cashfree REST (`2026-01-01`) + `ProcessedWebhookEvent` | Full control over raw-body HMAC verification, pinned API versions, and INR/USD orders/subscriptions | Deletes idempotency key on transient catch so gateway retries work; requires merchant webhook setup |
| **ADR-07** | Multi-tier AI failover (`lib/ai/revision-notes.ts`) | Guarantees non-failing structured Markdown across NVIDIA NIM → Groq → Hugging Face → deterministic templates | Upstream LLM formatting variance mitigated via strict prompt constraints + `rehype-sanitize` |
| **ADR-08** | Hybrid GitHub Actions (`*/15m`) + Vercel Cron | Circumvents Vercel Hobby daily cron frequency limit for 30m/2h/24h contest reminders | Requires `APP_URL` and `CRON_SECRET` GitHub repository secrets |
| **ADR-09** | Mongoose discriminators (`Problem` & `Group`) | Eliminates duplicate collection boilerplate across `pattern`/`nonstandard`/`cp` and `subject`/`advanced` | Requires disciplined partial indexes (`partialFilterExpression`) per discriminator |
| **ADR-10** | Dual L1/L2 Cache (`lib/cache.ts`) & Global Mongoose Pool (`lib/db.ts`) | Sub-ms reads for global stats and connection reuse across warm Node invocations | Bound `memoryCache` size before caching user-scoped keys; tune `maxPoolSize` if scaling on Atlas M0 alongside BetterAuth's `MongoClient` |


---

## 14. Technical Interview Q&A & Design Rationale Playbook

Use this section to rehearse **why** each architectural choice was made, **how** it is implemented in code, and **how to defend trade-offs** under senior/staff engineering follow-ups.

---

### Theme 1: Core Architecture & Next.js 16 Design

#### Q1. Why did you choose Next.js 16 App Router with Server Components, `proxy.ts`, and `after()` instead of a separate Express/Fastify backend?
- **Our Thinking**: We wanted one unified TypeScript codebase where UI, typed Server Components, route handlers, edge request gating, and post-response background tasks share the same Zod schemas, Mongoose models, and auth helpers without cross-repo contract drift.
- **How We Implemented It**:
  - [`proxy.ts`](../proxy.ts) acts as the first gate for `/api/*` rate limiting (`100 req/min` per IP) and cookie-presence redirects on `PROTECTED_PREFIXES`.
  - [`app/(app)/layout.tsx`](../app/%28app%29/layout.tsx) runs `auth.api.getSession()` on the server before streaming HTML, eliminating client-side auth-spinner flicker and redirecting unverified/disabled users before sending workspace markup.
  - [`lib/activity.ts`](../lib/activity.ts) uses Next.js `after()` to persist audit records (`Activity.create()`) *after* the HTTP response is flushed.
- **Trade-Off & Follow-Up**: Coupling frontend and backend in one Next.js deployment simplifies velocity, while CPU-heavy workloads (untrusted code compilation/execution) are intentionally offloaded to isolated containers (Docker Piston / Judge0) so the Node server never executes user code.

---

### Theme 2: OA Simulator & Code Execution Sandbox

#### Q2. How do candidates submit LeetCode-style functions (`class Solution` / `def solve`) and run them inside Piston/Judge0, which expect full standalone programs?
- **Our Thinking**: Candidates shouldn't have to write `cin >> ...` or JSON parsers just to solve an OA array/graph problem—yet competitive programmers also expect standard `stdin`/`main()` to work if they paste a CP template. We needed a zero-config driver synthesizer that handles both.
- **How We Implemented It ([`lib/runner/harness.ts`](../lib/runner/harness.ts))**:
  - `parseInputAssignments()` scans test input strings like `numCourses = 2, prerequisites = [[1,0]]` while tracking bracket depth (`[]`, `{}`, `()`) and string quotes so nested commas never split an argument prematurely.
  - `buildExecutableSource()` checks whether the user already wrote `if __name__ ==` / `sys.stdin` / `input(` (Python) or `int main(` / `signed main(` (C++). If yes, it runs their code untouched.
  - Otherwise, it regex-extracts the function name, infers strongly-typed C++/Java declarations from the input literal (`[[...]]` → `vector<vector<int>>`, `[...]` → `vector<int>`/`vector<string>`), wraps the solution in a `main`/`__main__` driver, and serializes results consistently (`true`/`false`, compact JSON).
- **Trade-Off & Follow-Up**: Regex signature extraction + literal type inference handles standard DSA problems cleanly without pulling a full language AST compiler into Node, though exotic nested custom types (like `TreeNode*` or `ListNode*`) require explicit helper structs or `stdin` parsing.

#### Q3. Why build a 3-tier execution cascade (Piston → Judge0 → Mock fallback), and how do you prevent abuse?
- **Our Thinking**: Relying exclusively on a paid remote sandbox breaks local development and adds per-run API costs, while relying solely on local Docker breaks serverless deployments where Docker isn't running.
- **How We Implemented It ([`lib/runner/judge0.ts`](../lib/runner/judge0.ts), [`app/api/oa/execute/route.ts`](../app/api/oa/execute/route.ts))**:
  - `executeTestCases()` tries local **Docker Piston** (`CODE_RUNNER_URL`, `3,000ms` run timeout, `Promise.all` across testcases) → **Judge0** (`2.0s` CPU, `5.0s` wall, `256 MB` memory) → deterministic fallback (`mock-fallback.ts`).
  - `/api/oa/execute` enforces **12 runs/min per `userId`** via Upstash Redis and strips hidden testcases (running visible cases or custom input only). Full visible + hidden grading happens once at `/api/oa/assessments/[slug]/submit` (which is idempotent on `status === 'completed'`).
- **Trade-Off & Follow-Up**: [`docker-compose.runner.yml`](../docker-compose.runner.yml) sets `privileged: true` for Piston locally without compose CPU/RAM limits. In production, Piston/Judge0 must run on dedicated isolated runner VMs with strict cgroup CPU/RAM/PID caps and `--network none`.

---

### Theme 3: Client-Side Neural Proctoring & Forensic Scoring

#### Q4. Why run TensorFlow.js computer vision in the browser instead of streaming webcam video via WebRTC to a backend?
- **Our Thinking**: Streaming continuous video from hundreds of concurrent test-takers requires expensive media/TURN servers and GPU worker fleets, introduces network bandwidth stalls, and raises privacy concerns about storing raw video of candidates' homes.
- **How We Implemented It ([`components/oa/ProctorCameraPip.tsx`](../components/oa/ProctorCameraPip.tsx))**:
  - Everything runs client-side on WebGL/WASM: **BlazeFace** for face/landmarks, **COCO-SSD (`lite_mobilenet_v2`)** for prohibited devices/extra people, a `160x120` optical heuristic, and **Web Audio API (`fftSize = 256`)** for speech RMS detection.
- **Trade-Off & Follow-Up**: Client-side inference means zero media-server cost (`$0`) and high privacy, at the cost of trusting client-reported telemetry counters on `/submit`. For high-stakes enterprise exams, we'd stream periodic signed heartbeats and wire our already-built zero-dep Cloudflare R2 SigV4 uploader ([`lib/proctor/storage.ts`](../lib/proctor/storage.ts)) to capture random violation snapshots.

#### Q5. How did you avoid freezing the Monaco code editor and eliminate webcam false positives (like glasses, hair, or brief glances)?
- **Our Thinking**: Running heavy object detection at 30 FPS on the main thread starves React and Monaco typing. Likewise, single-frame CV glitches would unfairly flag honest candidates.
- **How We Implemented It**:
  1. **Decoupled Cadences**: Biometric BlazeFace runs every `180ms` (~5.5 FPS), Web Audio RMS runs every `250ms`, and heavier COCO-SSD object detection runs every `450ms` (~2.2 FPS) — **strictly gated on `faceStatus === 'verified'`** so we don't waste GPU when no face is framed.
  2. **Geometric Pose + Framing**: BlazeFace checks 70% bounding-box framing and computes 3D head pose from 6 landmarks (`|headYawRatio| > 0.46`, `headPitchRatio > 0.88` or `< 0.12`).
  3. **Exclusion-Zone Optical Fallback ([`device-analyzer.ts`](../lib/proctor/vision/device-analyzer.ts))**: Masks out a dynamic head/collar box (`halfW = max(18, boxWidth * 0.75)`) and scans 3 separated peripheral zones (`left`, `right`, `lower`) so hair, beards, and eyeglasses are never mistaken for a phone, and dark pixels on opposite sides can't merge into a giant fake rectangle.
  4. **Streak & Cooldown Debouncing**: Acoustic speech requires `5` consecutive cycles above `normalizedVolume > 28` (`15s` cooldown); gaze requires sustained diversion (`10s` cooldown); multi-face uses `12s` cooldown.

#### Q6. How do you manage TensorFlow.js GPU/WebGL memory, and how is the final cheating score computed?
- **Memory Management ([`neural-face-detector.ts`](../lib/proctor/vision/neural-face-detector.ts))**: We pass `returnTensors: false` to `estimateFaces(input, false)` and use COCO-SSD's high-level `detect()` wrapper, which disposes internal WebGL tensors automatically rather than calling `tf.tidy()` manually. If we added custom preprocessing ops on raw `tf.Tensor` objects, `tf.tidy()` would be mandatory. We also use a singleton loading promise so React Strict Mode double-mounts don't load duplicate models into GPU memory.
- **Deterministic Risk Score ([`submit/route.ts`](../app/api/oa/assessments/[slug]/submit/route.ts))**: The server (never the client) computes `cheatingRiskPercentage` clamped `0–100` (`tabSwitch * 12 + round(timeAway * 0.4) + pasteBlocked * 10 + (largePaste ? 35 : max(0, pasteCount - 2) * 8) + faceAbsence * 15 + multipleFaces * 25 + gazeDiverted * 8 + voice * 8 + (!cameraEnabled ? 25 : 0)`), assigns `clean` (`<15`), `suspicious` (`15–44`), or `flagged` (`>=45`), and passes the already-computed metrics to Groq → Hugging Face → deterministic Markdown (`activity-analyzer.ts`) for an explainable audit report.

---

### Theme 4: Cashfree Payments & Webhook Reliability

#### Q7. Why integrate Cashfree via direct REST (`fetch`) instead of an SDK, and how do you prevent double-charging, replay attacks, or race conditions?
- **Our Thinking**: Payment gateways send webhooks asynchronously and can fire multiple lifecycle events (`PAYMENT_SUCCESS_WEBHOOK`, `SUBSCRIPTION_AUTH_STATUS`, `SUBSCRIPTION_STATUS_CHANGED`) concurrently with the user's browser redirect (`/api/checkout/verify-session`). We needed strict control over raw-body signatures, API version pinning, and idempotency.
- **How We Implemented It ([`lib/payments/cashfree.ts`](../lib/payments/cashfree.ts), [`app/api/webhooks/cashfree/route.ts`](../app/api/webhooks/cashfree/route.ts), [`lib/payments/fulfillment.ts`](../lib/payments/fulfillment.ts))**:
  1. **Direct REST (`x-api-version: 2026-01-01`)**: Uses native `fetch` with per-request `x-idempotency-key` (`crypto.randomUUID()`), explicit INR/USD handling (`orders` for one-time `oa_pass`, `subscriptions` for recurring plans), and zero extra SDK dependencies.
  2. **Raw-Body HMAC + Anti-Replay**: Reads `await req.text()` before JSON parsing, verifies `x-webhook-signature` over `timestamp + rawBody` using `crypto.timingSafeEqual`, and rejects timestamps `> 10` minutes old.
  3. **Durable Deduplication + Retry Safety**: Inserts `sha256(rawBody)` into `ProcessedWebhookEvent` (unique index + 90d TTL). `E11000` duplicates return `200 { duplicate: true }`. Crucially, if downstream fulfillment throws, the `catch` block **deletes** the `ProcessedWebhookEvent` doc and returns `500` so Cashfree's retry mechanism isn't permanently blocked by a failed first attempt.
  4. **Idempotent Fulfillment (`activateSubscription`)**: Checks if `{ userId, provider, subscriptionId }` already exists; `currentPeriodStart`/`End` and `PromoCode.redemptionCount` (`$inc: 1`) are applied only when `!existing`, preventing repeated webhook events from extending billing dates or double-counting promo redemptions.

---

### Theme 5: Auth, Security & Rate Limiting

#### Q8. How does your Redis rate limiter work—and is it really a sliding window?
- **Our Thinking & Honest Fact**: Both [`proxy.ts`](../proxy.ts) (`100 req/min` global) and [`lib/rate-limit.ts`](../lib/rate-limit.ts) (per-route limits like `12/min` on `/api/oa/execute` and `15/min` on `/api/promo/validate`) use `redis.incr(key)` + `redis.pexpire(key, windowMs)` when `count === 1`, failing open when Redis isn't configured in local dev.
- **Gotcha & Upgrade Path**: Even though code comments in `lib/rate-limit.ts` say "sliding window", `INCR` + `PEXPIRE` is actually a **Fixed-Window Counter**. It is fast (1–2 Redis commands) and serverless-safe, with the trade-off of permitting up to `2×` bursts across window boundaries. Upgrading to a Redis Sorted Set (`ZREMRANGEBYSCORE` + `ZADD` + `ZCARD`) or `@upstash/ratelimit` sliding window is straightforward.

#### Q9. How did you secure OTP verification, file uploads, and API sessions—and what auth gaps would you harden next?
- **OTP Security ([`app/api/auth/otp/verify/route.ts`](../app/api/auth/otp/verify/route.ts))**: 6-digit OTPs are generated with `crypto.randomInt(100000, 999999)`, stored as SHA-256 hashes with a 10m TTL, rate-limited (`5/10m` send with 60s cooldown, `10/10m` verify), capped at `5` failed attempts, and compared via `crypto.timingSafeEqual`.
- **Upload Security ([`app/api/upload/route.ts`](../app/api/upload/route.ts))**: Restricted to `withRole('admin')` (`10/min`), enforces 2MB max, inspects **binary magic bytes** (ignoring client MIME headers) for PNG/JPEG/WebP/GIF, and saves under a `crypto.randomUUID()` filename.
- **Two Auth Design Notes (Post-Hardening):**
  1. `sessionCache` in [`lib/auth.ts`](../lib/auth.ts) caches sessions for `60s` (`5,000` max keys); `invalidateUserSessionCache(userId)` evicts entries in the current isolate on admin role/disable mutations, while separate serverless isolates observe up to `60s` staleness unless backed by Redis revocation.
  2. All authenticated API routes (including `/api/oa/execute` and `/api/oa/assessments/[slug]/{start,submit}`) now use `withAuth()` or `withRole()`, while intentionally open/custom-verified endpoints are explicitly wrapped in `withPublic()`.

---

### Theme 6: Caching, Database Modeling, Async Queues & AI

#### Q10. How do you handle caching and database connections in serverless Next.js without hitting MongoDB connection limits?
- **Our Thinking**: Serverless functions scale horizontally; creating TCP Redis or Mongoose connections per request causes connection storms and cold-start latency.
- **How We Implemented It**:
  - **2-Tier Cache ([`lib/cache.ts`](../lib/cache.ts))**: `withCache()` checks **L1** in-process `Map` (`<1ms`) → **L2** Upstash Redis over **HTTP REST** (zero persistent TCP sockets) → **L3** MongoDB `$aggregate` (`global:stats` 600s, `global:problemDifficultyMap` 300s).
  - **Mongoose Global Cache ([`lib/db.ts`](../lib/db.ts))**: Caches the Mongoose connection promise on a typed `globalThis` slot (`MongooseCache`) with `bufferCommands: false`, `maxPoolSize: 10`, `minPoolSize: 2`, and `serverSelectionTimeoutMS: 5000`.
- **Trade-Offs**:
  1. `memoryCache` in `lib/cache.ts` lacks `sessionCache`'s 5,000-key cap (safe for low-cardinality global keys, needs an LRU bound before caching user-scoped data) and per-Lambda L1 isn't invalidated across other instances until TTL expires.
  2. BetterAuth in [`lib/auth.ts`](../lib/auth.ts) requires a synchronous `Db` instance at module load (before `await dbConnect()` runs), so it maintains a dedicated `MongoClient` cached on `globalThis` (`__betterAuthMongoClient`, `maxPoolSize: 5`, `minPoolSize: 1`) so dev HMR reloads never leak pools.

#### Q11. Why use Mongoose discriminators and two different Spaced Repetition intervals?
- **Discriminators ([`models/problem.ts`](../models/problem.ts))**: Pattern DSA (`pattern`), Non-Standard (`nonstandard`), and CP (`cp`) problems share title, difficulty, tags, and search behavior. Using `discriminatorKey: 'kind'` with `partialFilterExpression` indexes keeps one unified `problems` collection without null-field bloat or duplicate CRUD routes.
- **Two SRS Curves**:
  - **DSA Problems ([`app/api/problems/revision/route.ts`](../app/api/problems/revision/route.ts))**: Coding problems take longer to re-solve, so intervals are coarser (`struggled`: **2d**, `good`: **7d**, `mastered`: **30d**).
  - **Interview Flashcards ([`app/api/questions/[id]/progress/route.ts`](../app/api/questions/%5Bid%5D/progress/route.ts))**: Quick conceptual recall uses a finer 4-tier Leitner deck (`[1] Again`: **1d**, `[2] Hard`: **3d**, `[3] Good`: **7d**, `[4] Easy`: **21d**).

#### Q12. How do QStash email workers, GitHub Actions crons, and AI Revision Notes stay reliable under failures?
- **Async Emails ([`lib/qstash.ts`](../lib/qstash.ts), [`app/api/workers/email/route.ts`](../app/api/workers/email/route.ts))**: `enqueueEmail()` publishes jobs to Upstash QStash (`retries: 3`) in production and automatically falls back to Next.js `after()` when `QSTASH_TOKEN` is missing or the URL is `localhost` (since cloud QStash cannot reach loopback addresses). The worker endpoint is **fail-closed in production** via `@upstash/qstash` `Receiver` signature verification.
- **Contest Alert Deduplication ([`app/api/cron/contest-alerts/route.ts`](../app/api/cron/contest-alerts/route.ts))**: Because Vercel Hobby limits cron frequency to daily, GitHub Actions pings `/api/cron/contest-alerts` every `15` minutes with `Bearer $CRON_SECRET`. Overlapping `24h`/`2h`/`30m` scan windows never send duplicate emails because the handler performs an atomic `ContestAlertLog.create({ userId, contestId, leadTime })` protected by a unique compound index (`E11000` skips duplicates).
- **AI Failover ([`lib/ai/revision-notes.ts`](../lib/ai/revision-notes.ts))**: Pro-gated AI notes cascade **NVIDIA NIM** (35s timeout) → **Groq** → **Hugging Face** → **deterministic C++/Java/Python fallback**, then pass through `rehype-sanitize` so the UI always renders safe, interactive multi-language tabs even if external LLM keys are missing or rate-limited.
