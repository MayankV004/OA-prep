# BigO (`oa-prep`) — Project Portfolio, Architecture & Resume Reference

> Comprehensive engineering brief for **BigO**, a full-stack technical interview preparation platform, proctored Online Assessment (OA) simulator, and pattern-oriented DSA knowledge base. All numbers, schemas, rate limits, and architecture descriptions below are verified directly against the current repository.

---

## Table of Contents

1. [Project Identity & Elevator Pitch](#1-project-identity--elevator-pitch)
2. [Problem Statement](#2-problem-statement)
3. [Solution & Core Platform Capabilities](#3-solution--core-platform-capabilities)
4. [System Architecture & Component Design](#4-system-architecture--component-design)
5. [Tech Stack & Architectural Decision Records (ADRs)](#5-tech-stack--architectural-decision-records-adrs)
6. [End-to-End Execution Flows](#6-end-to-end-execution-flows)
7. [Key Engineering Challenges & Solutions](#7-key-engineering-challenges--solutions)
8. [Quantitative Metrics & Observed vs Modeled Gains](#8-quantitative-metrics--observed-vs-modeled-gains)
9. [Resume Bullet Points (STAR Format)](#9-resume-bullet-points-star-format)
10. [Technical Interview Defense Guide](#10-technical-interview-defense-guide)

---

## 1. Project Identity & Elevator Pitch

- **Project Name**: BigO (`oa-prep` / `bigoprep.tech`)
- **Subtitle**: Full-Stack Placement Preparation Platform, Proctored Online Assessment Simulator & CS Knowledge Base
- **Observed Codebase Scale**: **70,404 lines** of TypeScript / TSX across **452 files**, **82 REST `/api/*` route handlers** (`84` total route handlers including `/llms.txt` & `/llms-full.txt`), **25 Mongoose models**, **117 UI components**, **63 App Router pages**, and **10 Vitest test suites (40 tests)**.
- **Core Stack**: Next.js `16.3.0` (App Router, React `19.2.8`, Server Components), TypeScript `5`, MongoDB + Mongoose `9.9.1`, Upstash Redis & QStash, BetterAuth `1.6.26`, Cashfree Payments, TensorFlow.js (BlazeFace + COCO-SSD), Monaco Editor, Docker Piston / Judge0, NVIDIA NIM & Groq, OpenTelemetry + Prometheus.

### 30-Second Elevator Pitch
> *"BigO is a full-stack technical interview preparation workbench and Online Assessment simulator built with Next.js 16, React 19, TypeScript, MongoDB, and Upstash Redis. It combines a 19-pattern (878-problem) DSA tracker, 100 non-standard problems, Leitner spaced-repetition flashcards, multi-platform CP sync, and Cashfree billing with a timed Monaco IDE assessment room backed by Docker Piston/Judge0 container execution and client-side TensorFlow.js webcam/audio proctoring."*

---

## 2. Problem Statement

Technical candidates frequently prepare with isolated problem lists yet struggle in real company screening tests because:
1. **Test-Day Environment Shock**: Real assessments enforce timers, fullscreen locks, tab-switch telemetry, and paste restrictions absent in casual practice.
2. **Hidden Testcase Blindness**: Failing on hidden edge cases (`WA` / `TLE`) without feedback stalls learning unless structured test harnesses and post-exam pattern diagnostics identify weak archetypes.
3. **Proctoring Privacy & Video Cost**: Streaming continuous webcam feeds through server WebRTC infrastructure creates high egress/compute cost and candidate privacy concerns compared to in-browser WebGL inference.
4. **Fragmented Study Workflows**: Patterns, non-standard tricks, CS core notes, interview flashcards, contest calendars, and OA mocks are typically scattered across unrelated tools.

---

## 3. Solution & Core Platform Capabilities

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                       BigO Placement Platform                                    │
├──────────────────────────────┬──────────────────────────────┬────────────────────────────────────┤
│   Pattern & Track DSA        │   OA Simulator & Runner      │   Client-Side Neural Proctor       │
│   - 19 Core Patterns (878 Q) │   - Monaco IDE (C++/Py/Java) │   - Google BlazeFace (180ms loop)  │
│   - 9 Non-Standard Categories│   - Piston -> Judge0 -> Mock │   - COCO-SSD Object Loop (450ms)   │
│   - Spaced Repetition (SRS)  │   - Visible & Hidden Tests   │   - Web Audio RMS Speech (250ms)   │
│   - Pro AI Revision Notes    │   - 12/min Fixed Rate Limit  │   - Groq / HF / Deterministic Audit│
├──────────────────────────────┼──────────────────────────────┼────────────────────────────────────┤
│   Multi-Platform CP Sync     │   Global Contest Alerts      │   Cashfree Billing & Promos        │
│   - CF, LeetCode, CC, AC     │   - GitHub Actions 15m Cron  │   - Pro Monthly/Annual & 75d Pass  │
│   - Rating Delta History     │   - Daily Vercel Sync Crons  │   - Explicit INR & USD Pricing     │
│   - Normalized 0-100 Score   │   - QStash + Resend Emails   │   - HMAC Webhooks & MRR Analytics  │
├──────────────────────────────┼──────────────────────────────┼────────────────────────────────────┤
│   CS Notes & 3D Flashcards   │   Auth & Admin Operations    │   GEO & Observability              │
│   - ReaderLayout Scrollspy   │   - Self-serve Signup + OTP  │   - /llms.txt & /llms-full.txt     │
│   - 4-Tier Leitner Flip Deck │   - OAuth & Token Invites    │   - Dynamic /sitemap.xml & robots  │
│   - OS, DBMS, CN, OOP, SysDes│   - Proctoring & Runner Ops  │   - OpenTelemetry + /api/metrics   │
└──────────────────────────────┴──────────────────────────────┴────────────────────────────────────┘
```

### 3.1 Online Assessment (OA) Simulator & Code Execution
- **6 Seeded Company OA Packs**: Free Universal Diagnostic OA + Amazon, Google, Uber, Microsoft, and Atlassian assessments ([`data/assessments/company-oa-seeds.ts`](./data/assessments/company-oa-seeds.ts)).
- **Monaco IDE & Lockdown**: Multi-language editor (`C++`, `Python`, `Java`), `localStorage` draft recovery, fullscreen prompts, `visibilitychange` focus counters, and paste blocking.
- **Tiered Runner Chain (`lib/runner/judge0.ts`)**: Local Docker Piston (`CODE_RUNNER_URL`) → Judge0 (`JUDGE0_API_URL` or RapidAPI) → deterministic heuristic fallback (`mock-fallback.ts`), paired with `harness.ts` driver wrapping and `testcaseParser.ts`.
- **Hidden Test Grading**: Evaluates full visible + hidden suites on submit, calculates percentiles and pattern diagnostics (`mastered`, `needs_practice`, `failed`), and generates forensic scorecards at `/oa/[slug]/report/[submissionId]`.

### 3.2 Client-Side Multimodal Proctoring
- **Dual-Loop Vision (`components/oa/ProctorCameraPip.tsx`)**:
  - *180ms Biometric Loop*: BlazeFace (`returnTensors: false`) extracts 6 landmarks, head Yaw (`|YawRatio| > 0.46`) / Pitch (`> 0.88` or `< 0.12`), face count, skin occlusion, and `70%` framing containment.
  - *450ms Device Loop*: COCO-SSD `lite_mobilenet_v2` scans for `cell phone`, `remote`, `book`, and multiple `person` detections, strictly gated on `faceStatus === 'verified'`.
- **Optical & Acoustic Analyzers**:
  - `device-analyzer.ts` scans peripheral left/right/lower zones of `160x120` frames outside a dynamic head/collar exclusion box (`x ± max(18, boxWidth*0.75)`, `y - 0.95/+0.85 * boxHeight`) for rectangular shapes (`aspect` `1.25–3.1`, `density >= 0.20`).
  - `acoustic-analyzer.ts` monitors 256-point FFT RMS levels every `250ms` and flags `voice_detected` after `5` consecutive cycles above `28`.
- **Forensic Audit & R2 Helper**: Weighted server risk scoring (`clean < 15%`, `suspicious 15–44%`, `flagged >= 45%`) paired with Groq / Hugging Face / deterministic behavioral narratives (`activity-analyzer.ts`), plus native SigV4 Cloudflare R2 helper (`storage.ts`).

### 3.3 DSA Patterns, AI Revision Notes, Flashcards & CP Radar
- **19 Core DSA Patterns** (`172` variations, `878` problems) + **100 Non-Standard DSA Problems** (`9` categories).
- **AI Revision Notes (`POST /api/problems/ai-notes`)**: Pro-gated multi-provider chain (`NVIDIA NIM` → `Groq` → `Hugging Face` → deterministic) generating C++/Java/Python code tabs, intuition bullets, edge cases, and complexity analysis.
- **3D Flashcard Deck (`FlashcardDeck.tsx`)**: Keyboard-accessible deck with `18` seeded curated flashcards + user cards backed by 4-tier Leitner SRS (`1d`, `3d`, `7d`, `21d`).
- **Multi-Platform CP Sync**: Integrates Codeforces, LeetCode, CodeChef, and AtCoder handles, contest history graphs, composite score, and automated contest reminders via GitHub Actions (`*/15m`) + QStash + Resend.

### 3.4 Cashfree Monetization, Auth & Admin Consoles
- **Cashfree Billing (`lib/payments/cashfree.ts`)**: INR/USD orders (`oa_pass` ₹3,299/$39) and recurring subscriptions (`pro_monthly` ₹1,199/$14, `pro_annual` ₹7,499/$89), hosted Checkout JS SDK v3, `/api/subscription/cancel`, `/api/checkout/verify-session`, and `/api/webhooks/cashfree` (`PAYMENT_SUCCESS_WEBHOOK`, `SUBSCRIPTION_*`) protected by HMAC-SHA256, 10-minute timestamp freshness checks, and `ProcessedWebhookEvent` deduplication.
- **Auth & Verification UX**: BetterAuth email/password + Google/GitHub OAuth, mandatory 6-digit OTP email verification (`/verify-email`), admin invites (`/invite/[token]`), and unified pending/loading states across auth buttons (`components/auth/AuthButtons.tsx`, `components/ui/button.tsx`).

---

## 4. System Architecture & Component Design

```mermaid
flowchart TD
    subgraph Client ["Browser (React 19 + Next.js 16)"]
        UI["Base UI, AuthButtons & Monaco IDE"]
        TF["TensorFlow.js (BlazeFace 180ms + COCO-SSD 450ms)"]
        Audio["Web Audio 256-pt FFT RMS"]
        TQ["TanStack Query v5 + Persister"]
    end

    subgraph ProxyLayer ["Request Proxy"]
        Proxy["proxy.ts (/api/* & PROTECTED_PREFIXES)"]
        RedisRL["Upstash Redis Fixed-Window Limit (INCR + PEXPIRE)"]
    end

    subgraph Backend ["Next.js Node Runtime"]
        AppLayout["(app)/layout.tsx Server Session Check"]
        RH["82 API Route Handlers (/api/*)"]
        AuthGate["withAuth / withRole + 60s Session Cache"]
        AfterHook["Next.js after() Post-Response Logging"]
    end

    subgraph Persistence ["Storage & Async"]
        Cache["L1 Map + L2 Upstash Redis (lib/cache.ts)"]
        Mongo["MongoDB Atlas (Mongoose 9, maxPoolSize=10)"]
        QStash["Upstash QStash -> /api/workers/email -> Resend"]
        Piston["Docker Piston -> Judge0 -> Mock Fallback"]
        Cashfree["Cashfree API & HMAC Webhooks"]
    end

    UI -->|fetch| Proxy
    Proxy --> RedisRL
    Proxy --> AppLayout
    Proxy --> RH
    RH --> AuthGate
    RH --> Cache
    Cache --> Mongo
    RH --> Piston
    RH --> Cashfree
    RH -.->|after| AfterHook
    RH -->|enqueueEmail| QStash
```

---

## 5. Tech Stack & Architectural Decision Records (ADRs)

| Decision | Chosen Approach | Trade-Off & Mitigation |
| --- | --- | --- |
| **Client-Side Proctoring** | Browser TensorFlow.js WebGL (BlazeFace + COCO-SSD) | Eliminates video streaming ingress costs and protects privacy; mitigated client load with 180ms/450ms decoupled cadence and `160x120` optical fallback. |
| **Tiered Code Execution** | Docker Piston → Judge0 → Heuristic Mock | Keeps OA tests executable both locally without API keys and remotely with strict resource limits. |
| **Serverless Queuing & Cache** | Upstash HTTP REST Redis & QStash | Avoids persistent TCP socket exhaustion on Vercel serverless functions, falling back to `after()` / fail-open limits in local dev. |
| **Native SigV4 & Direct Cashfree REST** | Zero-dependency `node:crypto` + `fetch` (`lib/proctor/storage.ts`, `lib/payments/cashfree.ts`) | Eliminates `@aws-sdk/client-s3` bundle weight and pins Cashfree API version (`2026-01-01`). |
| **MongoDB Connection Reuse** | Global cached Mongoose promise (`maxPoolSize: 10`, `minPoolSize: 2`) | Prevents per-request connection churn across warm Node invocations while supporting parallel Promise.all queries. |

---

## 6. End-to-End Execution Flows

1. **Practice Code Run (`POST /api/oa/execute`)**: Verifies session → checks fixed-window Redis limit (`12/min` per `userId`) → parses inputs via `testcaseParser.ts` → wraps candidate solution in `harness.ts` → runs Piston (`3s`) → Judge0 (`2.0s`, `256MB`) → mock fallback.
2. **Assessment Submit (`POST /api/oa/assessments/[slug]/submit`)**: Grades visible + hidden test suites → computes deterministic cheating penalty (`tab*12`, `round(away*0.4)`, `pasteBlocked*10`, `largePaste?35:max(0,paste-2)*8`, `faceAbsence*15`, `multiFace*25`, `gaze*8`, `voice*8`, `!camera?25:0`) → sets verdict (`<15` clean, `15–44` suspicious, `>=45` flagged) → synthesizes forensic summary (`activity-analyzer.ts`) → persists `AssessmentSubmission`.
3. **OTP Verification**: `/api/auth/otp/send` (`5/10m` + `60s` cooldown) stores SHA-256 hash (`10m` TTL) and emails via Resend; `/api/auth/otp/verify` (`10/10m`, max `5` tries) compares hashes with `crypto.timingSafeEqual` and unlocks `withAuth`.
4. **Cashfree Checkout & Webhook**: `POST /api/checkout` creates `/orders` or `/subscriptions` session → client launches Cashfree JS SDK v3 → `/api/checkout/verify-session` and `/api/webhooks/cashfree` verify signatures (`x-webhook-signature`), check 10-minute timestamp freshness, deduplicate raw body hash via `ProcessedWebhookEvent`, update `Subscription`, and atomically increment `PromoCode.redemptionCount`.

---

## 7. Key Engineering Challenges & Solutions

- **Suppressing False Positives in Web Computer Vision**: Combined face-presence gating (`faceStatus === 'verified'`), head/collar optical exclusion zones (`device-analyzer.ts`), sustained frame/audio streak rules (`5` consecutive voice cycles above `28`), and UI cooldown timers (`2.2s` visual lock, `15s` voice cooldown).
- **Polyglot Test Driver Synthesis**: `lib/runner/harness.ts` extracts method signatures and uses a bracket/quote-aware parser (`parseInputAssignments`) to inject C++, Python, and Java drivers automatically.
- **Replay-Safe Webhook Fulfillment**: `app/api/webhooks/cashfree/route.ts` verifies HMAC against `req.text()`, validates 10-minute timestamp windows, inserts `sha256(rawBody)` into `ProcessedWebhookEvent` (90-day TTL), and deletes the dedupe key only on transient errors so retries remain safe.
- **Blocking Latency Elimination**: Wrapped activity logging inside Next.js `after()` (`lib/activity.ts`) and moved transactional emails onto Upstash QStash (`lib/qstash.ts`).

---

## 8. Quantitative Metrics & Observed vs Modeled Gains

### 8.1 Observed Repository Metrics
| Dimension | Observed Value |
| --- | --- |
| **Source Code** | **70,404 LOC** across **452 TypeScript/TSX files** |
| **Backend & App Surface** | **82 `/api/*` handlers** (`84` total routes), **25 Mongoose models**, **63 pages**, **117 components** |
| **Curriculum Datasets** | **19 DSA patterns** (`172` variations, `878` problems), **100 non-standard problems** (`9` buckets), **6 OA mocks**, **18 seeded flashcards** |
| **Automated Test Suite (`npm test`)** | **10 test files / 40 passing tests (100%)** via Vitest 4.1.11 (`~6.55s` in workspace container) |
| **Direct Email Benchmark Helper** | [`scripts/benchmark-email-capacity.ts`](./scripts/benchmark-email-capacity.ts) comparing Resend roundtrip vs QStash enqueueing |

### 8.2 Architectural Design Estimates (Clearly Distinguished Targets)
- **2,000 DAU Sizing Model (`docs/scalability.md`)**: Target budget-tier envelope (~120–200 concurrent users) motivating L1/L2 caching on `/api/stats` and `/api/dashboard/stats`.
- **Client Inference Offload**: Shifting BlazeFace/COCO-SSD onto client WebGL keeps video streams off backend servers (`$0` media streaming servers) and throttles object checks (`450ms`) separately from face/gaze checks (`180ms`).
- **Bundle Footprint Savings**: Handcrafted AWS SigV4 helper (`lib/proctor/storage.ts`) avoids importing `@aws-sdk/client-s3`.

---

## 9. Resume Bullet Points (STAR Format)

### Full-Stack Software Engineer
- Engineered **BigO**, a full-stack technical interview preparation platform and Online Assessment simulator (**70,404 lines** of strict TypeScript across **452 files**, Next.js 16 App Router, React 19, MongoDB + Mongoose 9, and Upstash Redis/QStash).
- Built an in-browser **Monaco IDE OA simulator** (`C++`, `Python`, `Java`) with a dynamic AST-harness compiler wrapper, tiered **Docker Piston → Judge0 → mock** execution failover, hidden test-suite grading, and Redis fixed-window execution limits (`12 req/min`).
- Integrated **Cashfree Payments** supporting INR/USD hosted orders (`oa_pass`) and recurring Pro subscriptions with dynamic database pricing plans, promo codes, raw-body HMAC-SHA256 webhook verification, and durable SHA-256 replay deduplication (`ProcessedWebhookEvent`).
- Designed a **client-side multimodal proctoring pipeline** using TensorFlow.js (BlazeFace `180ms` gaze loop + COCO-SSD `450ms` device loop), optical exclusion heuristics, and Web Audio 256-point FFT voice detection feeding Groq / deterministic behavioral audits.
- Implemented BetterAuth + mandatory 6-digit SHA-256 email OTP verification, OAuth login, fail-safe pending/loading auth UI states, L1/L2 Upstash caching, non-blocking `after()` activity logging, OpenTelemetry/Prometheus telemetry (`/api/metrics`), and **40 automated Vitest specs across 10 suites**.

### Backend / Systems Engineer
- Designed **82 Next.js Route Handlers** backed by **25 Mongoose schemas** (using discriminators for `Problem` & `Group`, compound & TTL indexes, and pooled connections) with centralized Zod validation and `withAuth` / `withRole('admin')` security gates.
- Built L1 in-memory + L2 Upstash Redis caching (`lib/cache.ts`) paired with MongoDB `$aggregate` pipelines (`global:stats`, `global:problemDifficultyMap`) and Edge CDN headers (`CDN-Cache-Control`) to accelerate hot reads.
- Decoupled mutation audit logging via Next.js `after()` and asynchronous email workflows (OTP, invites, weekly revision digests, and 15-minute GitHub Actions contest alerts) via Upstash QStash (`upstash-signature` verified) and Resend.

---

## 10. Technical Interview Defense Guide

For detailed ground-truth interview Q&A, exact code citations, and honest discussion of architectural trade-offs (fixed-window vs sliding-window rate limits, `returnTensors: false` vs `tf.tidy()`, 60s `sessionCache` invalidation window, direct `getSession()` on `/api/oa/*`, unbounded `memoryCache`, and test coverage gaps), see [`BIGO_INTERVIEW_PREP.md`](./BIGO_INTERVIEW_PREP.md) and [`memory.md`](./memory.md).
