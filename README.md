# BigO ⚡

> **Technical Placement-Prep Workbench, Proctored Online Assessment (OA) Simulator & Core CS Knowledge Base**

**BigO** (`oa-prep`) is a full-stack computer science interview preparation platform and Online Assessment (OA) simulator built for software engineering candidates. It combines **pattern-based DSA tracking** (`19` patterns, `172` variations, `878` problems), **`100` non-standard DSA challenges**, **core CS subject notes & 3D flashcards**, **competitive programming sync & contest alerts**, **Cashfree INR/USD billing**, **AI-powered revision notes**, and an **in-browser Monaco + Piston/Judge0 OA simulator** with **client-side TensorFlow.js neural proctoring**.

---

## ✨ Key Capabilities

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                       BigO Placement Platform                                    │
├──────────────────────────────┬──────────────────────────────┬────────────────────────────────────┤
│   Pattern DSA Tracker        │   OA Simulator & Runner      │   Client-Side Neural Proctoring    │
│   - 19 Core Patterns         │   - Monaco IDE (C++/Py/Java) │   - Google BlazeFace (180ms loop)  │
│   - 172 Sub-Variations       │   - Docker Piston / Judge0   │   - COCO-SSD Object Loop (450ms)   │
│   - 878 Curated Problems     │   - Visible & Hidden Tests   │   - Web Audio RMS Speech Monitor   │
│   - SRS + AI Revision Notes  │   - 12/min Fixed Rate Limit  │   - Groq / HF / Deterministic Audit│
├──────────────────────────────┼──────────────────────────────┼────────────────────────────────────┤
│   Multi-Platform CP Sync     │   Global Contest Alerts      │   Cashfree Billing & Promos        │
│   - CF, LeetCode, CC, AC     │   - GitHub Actions 15m Cron  │   - Monthly, Annual & 75d OA Pass  │
│   - Rating History Charts    │   - Daily Vercel Sync Crons  │   - Explicit INR & USD Pricing     │
│   - Normalized 0-100 Score   │   - QStash + Resend Emails   │   - Promo Engine & Admin MRR KPIs  │
└──────────────────────────────┴──────────────────────────────┴────────────────────────────────────┘
```

---

## 🗺️ Interactive Architecture & Process Diagrams

Explore standalone interactive diagrams in [`docs/diagrams/`](./docs/diagrams) featuring dark/light themes and subsystem inspection:

| Diagram | Type | Coverage | Link |
| --- | --- | --- | --- |
| **System Architecture** | `architecture` | Next.js 16, `proxy.ts`, MongoDB Atlas, Upstash Redis/QStash, Piston/Judge0, Cashfree, Groq/NVIDIA | [Open Diagram](./docs/diagrams/system-architecture.html) |
| **Neural Proctoring Pipeline** | `workflow` | Client BlazeFace (180ms), COCO-SSD (450ms), optical fallback, Web Audio FFT, risk scoring | [Open Diagram](./docs/diagrams/proctoring-pipeline.html) |
| **OA Execution & Grading Sequence** | `sequence` | Monaco Editor, 12/min fixed-window rate limit, harness synthesis, Piston/Judge0 grading | [Open Diagram](./docs/diagrams/oa-execution-sequence.html) |

---

## Core Subsystems

### 1. Client-Side Multimodal Proctoring ([`docs/proctoring.md`](./docs/proctoring.md))
- **In-Browser Computer Vision**: Runs `@tensorflow-models/blazeface` (`180ms` biometrics/gaze loop) and `@tensorflow-models/coco-ssd` (`450ms` object loop) with `returnTensors: false` directly inside the candidate's browser, keeping raw webcam video streams off backend servers.
- **Anti-False-Positive Guards**: Device checks run only when candidate presence is verified (`faceStatus === 'verified'`). Optical fallback (`lib/proctor/vision/device-analyzer.ts` over `160x120`) applies head/collar spatial exclusion (`max(18, boxWidth*0.75)`, `-0.95/+0.85 * boxHeight`) and validates rectangular shapes (`aspect` `1.25–3.1`, `density >= 0.20`).
- **Acoustic Speech Monitor (`acoustic-analyzer.ts`)**: Computes 256-point Web Audio FFT RMS levels every `250ms` and flags `voice_detected` when `normalizedVolume > 28` persists across `5` consecutive cycles (`15s` cooldown).
- **Evidence Storage Utility (`lib/proctor/storage.ts`)**: Includes a zero-dependency Node `crypto` AWS SigV4 uploader targeting Cloudflare R2 (`CLOUDFLARE_R2_*`). *(Live test view `app/(app)/oa/[slug]/test/page.tsx` currently records timeline telemetry in-browser without auto-uploading snapshots).*
- **Post-Exam Forensic Analysis**: Weighted server risk score (`0–100`; `clean` `<15`, `suspicious` `15–44`, `flagged` `>=45`) combined with Groq (`else if` Hugging Face) or deterministic integrity narrative synthesis.

### 2. Online Assessment (OA) Simulator ([`/oa`](./app/%28app%29/oa))
- **6 Seeded Company Packs**: Free Universal Diagnostic OA + Amazon SDE-1, Google SWE, Uber L3, Microsoft SDE, and Atlassian Backend simulations (`data/assessments/company-oa-seeds.ts`).
- **Monaco IDE & Lockdown**: Supports C++, Python, and Java with `localStorage` draft persistence, fullscreen prompts, `visibilitychange` focus tracking, and paste interception (`NEXT_PUBLIC_ALLOW_COPY_PASTE`).
- **Tiered Execution Engine (`lib/runner/judge0.ts`)**: Cascades through Docker Piston (`CODE_RUNNER_URL`) → Judge0 (`JUDGE0_API_URL` or RapidAPI) → deterministic heuristic fallback (`mock-fallback.ts`), wrapped by `lib/runner/harness.ts` and `lib/cp/testcaseParser.ts`.
- **Rate-Limited Sandbox & Hidden Grading**: `/api/oa/execute` limits interactive runs to `12` req/min per user; `/api/oa/assessments/[slug]/submit` executes visible + hidden cases and outputs scores, percentiles, and pattern diagnostics (`/oa/[slug]/report/[submissionId]`).

### 3. Pattern DSA, Non-Standard Track, CS Subjects & Flashcards
- **19 Core DSA Patterns (`/dsa`)**: `172` variations and `878` curated problems (`data/pattern-dsa/`), per-problem Markdown notes, AI revision notes (`POST /api/problems/ai-notes`: NVIDIA NIM → Groq → Hugging Face → deterministic, Pro-gated), and confidence-driven SRS (`2d` / `7d` / `30d`) with Sunday digest emails (`/api/cron/revision-alerts`).
- **Non-Standard DSA (`/non-standard`)**: `100` non-standard problems partitioned across `9` categories (`data/non-standard-dsa/non-standard-problems.json`).
- **Core CS, Advanced Tracks & 3D Flashcards**: Operating Systems, DBMS, Computer Networks, OOP, `6` seeded advanced system design topics, `ReaderLayout`, and `FlashcardDeck.tsx` (`18` seeded curated flashcards + user cards with 4-tier `1d`/`3d`/`7d`/`21d` Leitner SRS).

### 4. Competitive Programming Sync & Global Contest Alerts
- Links **Codeforces**, **LeetCode**, **CodeChef**, and **AtCoder** handles into `UserCpProfile` and `UserContestHistory` (`compositeScore` 0–100 + rating progression charts).
- Hybrid scheduling pairs daily Vercel Crons (`contests-sync`, `user-contests-sync`) with a 15-minute GitHub Actions trigger (`.github/workflows/contest-alerts-cron.yml`) dispatching Resend React Emails via Upstash QStash (`24h`, `2h`, `30m` lead times with unique `ContestAlertLog` deduplication).

### 5. Cashfree Billing, Dynamic Pricing & Promo Codes
- **Plans (`lib/payments/types.ts` + `PricingPlan`)**: Free tier (`10` AI credits) alongside Pro Monthly (`₹1,199` / `$14`), Pro Annual (`₹7,499` / `$89`), and one-time 75-day OA Season Pass (`₹3,299` / `$39`).
- **Cashfree Integration (`lib/payments/cashfree.ts`)**: Hosted Web Checkout orders & recurring subscriptions, server verification (`/api/checkout/verify-session`), cancellation (`/api/subscription/cancel`), HMAC-SHA256 webhooks (`/api/webhooks/cashfree`) with 10-min anti-replay window + `ProcessedWebhookEvent` SHA-256 deduplication, and local dev mock confirmation (`GET /api/checkout/mock-confirm`).

### 6. Auth, RBAC, Admin Operations & GEO Discovery
- **Auth & Verification**: BetterAuth email/password + GitHub/Google OAuth (`/sign-in`, `/sign-up`, `/invite/[token]`), mandatory 6-digit OTP verification (`/verify-email`), and unified button pending/loading states (`components/auth/AuthButtons.tsx`, `components/ui/button.tsx`).
- **Admin Operations (`/admin/*`)**: Content studios (`/admin/content/**`), OA authoring, proctoring adjudication (`/admin/proctoring/**`), MRR/ARR billing analytics (`/admin/billing/**`), runner telemetry (`/admin/system/runner`), user management, invites, taxonomies, feedback triage, and audit feed (`/admin/activity`). *(`/admin/settings` is currently a local UI preview without backend persistence).*
- **GEO & SEO**: `/llms.txt`, `/llms-full.txt`, dynamic `/sitemap.xml`, `/robots.txt`, JSON-LD graphs, dynamic `/opengraph-image`, `CookieConsentBanner`, and `AnalyticsProvider` (GA4 + PostHog).

---

## 🛠️ Tech Stack

| Layer | Choice |
| --- | --- |
| Framework & Runtime | Next.js `16.3.0` (App Router, RSC, `after()`, `proxy.ts`), React `19.2.8`, TypeScript `^5` |
| Auth | BetterAuth `^1.6.26` (MongoDB adapter, OAuth, DB rate limits, OTP flow, `withAuth` / `withRole`) |
| Database | MongoDB Atlas via Mongoose `9.9.1` (`25` models, `maxPoolSize: 10`, `minPoolSize: 2`) |
| Cache & Queue | Upstash Redis `^1.38.2` (`lib/cache.ts` L1/L2, fixed-window limits), Upstash QStash `^2.11.3` |
| Execution & Proctoring | Monaco `^4.7.0`, Piston / Judge0, TensorFlow.js (`^4.22.0`), BlazeFace, COCO-SSD, Web Audio API |
| Payments & Email | Cashfree PG/Subscriptions JS SDK v3, Resend `^6.18.1` + React Email `^1.0.12` |
| UI, Charts & Markdown | Tailwind CSS `^4`, Base UI / shadcn, Recharts `^3.10.1`, TanStack Query `^5.101.4`, `rehype-sanitize`, Shiki, Mermaid |
| Observability & Tests | OpenTelemetry + Prometheus (`/api/metrics`), Vitest `^4.1.11` (`10` suites, `40` specs) |

---

## 📁 Repository Overview

```
.
├── app/                   # 63 App Router pages & 84 route handlers (82 under /api/*)
│   ├── (admin)/admin/     # Admin hubs: billing, content, proctoring, runner, users, invites
│   ├── (app)/             # Student routes: dsa, non-standard, oa, cp, subjects, advanced, interview, pricing, profile
│   ├── (auth)/            # sign-in, sign-up, verify-email, invite/[token]
│   ├── api/               # REST API route handlers
│   └── llms*.txt/         # Machine-readable LLM curriculum endpoints
├── components/            # 117 UI components (auth, admin, oa HUD, flashcards, reader, ui)
├── data/                  # 19 DSA pattern JSONs (878 Q), non-standard JSON (100 Q), 6 OA seeds
├── docs/                  # Architecture, API, schema, security, proctoring, monetization & ops docs
├── emails/                # React Email templates
├── lib/                   # Core logic: auth, payments, proctor, runner, ai, contests, telemetry, cache
├── models/                # 25 Mongoose schemas + index.ts barrel
├── scripts/               # Seeders, admin promote, email capacity benchmark, contrast & tunnel scripts
├── tests/                 # 10 Vitest test suites (40 tests) + setup.ts
├── memory.md              # Living engineering memory and change log
├── proxy.ts               # Edge/request proxy (Redis IP rate limit & cookie check)
└── vercel.json            # Daily & weekly Vercel cron schedules
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js v20 LTS+, `npm` 10+, MongoDB instance/Atlas URI, Docker (optional for local Piston runner).

### 2. Install & Configure
```bash
git clone https://github.com/MayankV004/OA-prep.git oa-prep
cd oa-prep
npm install
cp .env.example .env.local
```

### 3. Optional Local Docker Runner
```bash
docker compose -f docker-compose.runner.yml up -d
```

### 4. Seed Initial Data
```bash
npm run seed:patterns        # 19 DSA patterns, 172 variations, 878 problems
npm run seed:assessments     # 6 Company OA packs
npm run seed:interview       # 18 curated interview flashcards
npx tsx scripts/seed-advanced-topics.ts
```

### 5. Run Dev Server, Tests & Build
```bash
npm run dev                  # Standard dev server (http://localhost:3000)
npm run dev:tunnel           # ngrok HTTPS tunnel + Cashfree webhook testing
npm test                     # Vitest suite (10 files, 40 specs)
npm run build                # Production build
npx eslint .                 # ESLint (`npm run lint` invokes removed Next 16 `next lint`)
```

---

## 🔑 Key Environment Variables

See `.env.example` and [`docs/setup.md`](./docs/setup.md) for the complete list:

- **Core**: `MONGODB_URI`, `MONGODB_DB` (`placementdeck`), `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`
- **Redis & QStash**: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY`, `CRON_SECRET`
- **Email & OAuth**: `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- **Cashfree Billing**: `CASHFREE_CLIENT_ID`, `CASHFREE_CLIENT_SECRET`, `CASHFREE_ENVIRONMENT`, `CASHFREE_API_VERSION`, `NEXT_PUBLIC_CASHFREE_ENVIRONMENT`, `PAYMENT_PROVIDER` (`cashfree` | `mock`)
- **Runner & AI**: `CODE_RUNNER_URL`, `JUDGE0_API_URL`, `JUDGE0_RAPIDAPI_KEY`, `JUDGE0_RAPIDAPI_HOST`, `NVIDIA_API_KEY`, `NVIDIA_MODEL`, `GROQ_API_KEY`, `GROQ_MODEL`, `HUGGINGFACE_API_KEY`
- **Cloudflare R2 & Analytics**: `CLOUDFLARE_R2_ACCOUNT_ID`, `CLOUDFLARE_R2_ACCESS_KEY_ID`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY`, `CLOUDFLARE_R2_BUCKET_NAME`, `CLOUDFLARE_R2_PUBLIC_URL`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`

---

## 📚 Documentation Index

Start with [`memory.md`](./memory.md) for engineering context or browse the full specification directory under [`docs/README.md`](./docs/README.md):

- [`memory.md`](./memory.md) · [`DESIGN.md`](./DESIGN.md) · [`PROJECT_OVERVIEW_FOR_RESUME.md`](./PROJECT_OVERVIEW_FOR_RESUME.md) · [`BIGO_INTERVIEW_PREP.md`](./BIGO_INTERVIEW_PREP.md)
- [`docs/MASTER_DOCUMENTATION.md`](./docs/MASTER_DOCUMENTATION.md) · [`docs/PRD.md`](./docs/PRD.md) · [`docs/architecture.md`](./docs/architecture.md) · [`docs/tech-stack.md`](./docs/tech-stack.md)
- [`docs/api.md`](./docs/api.md) · [`docs/schema.md`](./docs/schema.md) · [`docs/security.md`](./docs/security.md) · [`docs/proctoring.md`](./docs/proctoring.md)
- [`docs/admin.md`](./docs/admin.md) · [`docs/monetization.md`](./docs/monetization.md) · [`docs/cashfree-migration-plan.md`](./docs/cashfree-migration-plan.md) · [`docs/scalability.md`](./docs/scalability.md)
- [`docs/setup.md`](./docs/setup.md) · [`docs/deployment.md`](./docs/deployment.md) · [`docs/metrics.md`](./docs/metrics.md) · [`docs/production-audit.md`](./docs/production-audit.md) · [`docs/novelity.md`](./docs/novelity.md)

---

## 📄 License

Private Repository / All Rights Reserved © BigO.
