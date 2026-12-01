# Architecture

## 1. Stack Summary

| Layer | Choice |
| --- | --- |
| Framework | Next.js `16.3.0` (App Router) + React `19.2.8` + TypeScript `5` |
| Middleware / Proxy | `proxy.ts` (Next.js request proxy for Edge Redis IP rate limiting & cookie presence gate on selected prefixes) |
| Auth | BetterAuth `^1.6.26` (email/password + mandatory 6-digit OTP verification, GitHub/Google OAuth, MongoDB adapter, DB rate limiting) |
| Database | MongoDB Atlas via Mongoose `9.9.1` (`maxPoolSize: 10`, `minPoolSize: 2`, `serverSelectionTimeoutMS: 5000`, `bufferCommands: false`) |
| Cache & Rate Limiting | L1 In-Memory Map + L2 Upstash Redis (`lib/cache.ts`), fixed-window Redis rate limiter (`lib/rate-limit.ts`, `proxy.ts`), Edge CDN cache headers on `/api/contests` |
| Code Execution Runner | Docker Piston (`docker-compose.runner.yml`) → RapidAPI / self-hosted Judge0 (`lib/runner/judge0.ts`) → deterministic fallback (`lib/runner/mock-fallback.ts`) |
| Async Queue & Crons | Upstash QStash (`lib/qstash.ts`, `/api/workers/email`) + Vercel Cron (`vercel.json`) + GitHub Actions (`.github/workflows/contest-alerts-cron.yml`) |
| Client-Side Vision AI | TensorFlow.js `4.22.0` (BlazeFace `^0.1.0` + COCO-SSD `^2.2.3` with `returnTensors: false`) + optical fallback (`device-analyzer.ts`) |
| Audio Telemetry | Web Audio API (`acoustic-analyzer.ts`: 256-point FFT analyser + RMS volume metering) |
| Code Editor | Monaco Editor (`@monaco-editor/react`) |
| Reader Mode | `ReaderLayout` for long-form CS notes & cheat sheets |
| Evidence Storage Utility | Cloudflare R2 SigV4 client (`lib/proctor/storage.ts`, `CLOUDFLARE_R2_*`); live exam view (`app/(app)/oa/[slug]/test/page.tsx`) currently processes media in-browser without uploading frames |
| Payment & Billing | Cashfree hosted orders (`oa_pass`) & subscriptions (`pro_monthly`, `pro_annual`), HMAC webhooks (`/api/webhooks/cashfree`), cancellation API (`/api/subscription/cancel`), mock dev adapter + dynamic `PricingPlan` / `PromoCode` models |
| Behavioral Forensic | Groq (`Llama-3.3-70B`) `else if` Hugging Face (`activity-analyzer.ts`) with deterministic mathematical synthesizer fallback |
| AI Revision Notes | Multi-provider failover (`lib/ai/revision-notes.ts`): NVIDIA NIM (Nemotron models) → Groq → Hugging Face → deterministic structure with C++/Java/Python code output |
| Interview Flashcards | 3D interactive deck (`FlashcardDeck.tsx`) + 4-tier Leitner spaced repetition + `UserQuestionProgress` |
| Machine-Readable GEO | `/llms.txt` + `/llms-full.txt` + dynamic `/sitemap.xml` + `/robots.txt` |
| Analytics & Cookie Notice | `AnalyticsProvider` (`components/analytics/AnalyticsProvider.tsx` loading GA4 / PostHog when env vars exist) + `CookieConsentBanner` (`components/legal/CookieConsentBanner.tsx`, stores `BIGO_COOKIE_CONSENT_V1` in `localStorage`) |
| API & Client Data | Next.js Route Handlers (`82` under `app/api/`) + typed fetch clients (`lib/api/**`) + TanStack Query `^5.101.4` (`lib/queries/**`) |
| Markdown Edit / Read | `@uiw/react-md-editor` + `react-markdown` + `remark-gfm` + `rehype-sanitize` + Shiki/Mermaid |
| Styling & Charts | Tailwind CSS v4 + Base UI / shadcn + Recharts `^3.10.1` |
| Telemetry | OpenTelemetry (`instrumentation.ts` + `lib/telemetry/`) + Prometheus endpoint `/api/metrics` + `docker-compose.telemetry.yml` |
| Email | Resend + React Email (`emails/*`) queued via Upstash QStash |
| Validation | Zod `^4.4.3` |
| Hosting | Vercel (Node runtime for route handlers, Edge runtime for `proxy.ts`) |

---

## 2. High-Level Shape

> **Interactive Diagrams**: Explore local standalone interactive HTML diagrams (in `docs/diagrams/`):
> - [Open System Architecture Diagram (HTML)](./diagrams/system-architecture.html)
> - [Open OA Execution & Grading Sequence Diagram (HTML)](./diagrams/oa-execution-sequence.html)

```
                       ┌──────────────────────────────────────────────┐
                       │               Browser (React 19)             │
                       │   shadcn / Base UI · TanStack Query v5       │
                       │   Monaco Code Editor · SVG Biometric HUD     │
                       │   TensorFlow.js (BlazeFace + COCO-SSD)       │
                       │   Web Audio API Frequency RMS Analyser       │
                       └───────────────────────┬──────────────────────┘
                                               │ fetch(/api/*)
                               ┌───────────────▼──────────────┐
                               │           proxy.ts           │
                               │   Redis IP Limit + Cookie    │
                               └───────────────┬──────────────┘
                                               │
                               ┌───────────────▼──────────────┐
                               │    Next.js Route Handlers    │
                               │   Zod → withAuth / withRole  │
                               │   after() → Activity Log     │
                               └───┬───────┬───────┬───────┬──┘
                                   │       │       │       │
          ┌────────────────────────┘       │       │       └────────────────────────┐
          │ Mongoose 9                     │ Redis │                                │ (if storage.ts invoked)
┌─────────▼────────┐             ┌─────────▼──┐    │                      ┌─────────▼────────┐
│  MongoDB Atlas   │             │  Upstash   │    │                      │  Cloudflare R2   │
│  - Users / Auth  │             │  Redis     │    │                      │  - SigV4 Upload  │
│  - Assessments   │             └────────────┘    │                      └──────────────────┘
│  - Submissions   │                     ┌─────────▼──────────┐
│  - CP Profiles   │                     │   Upstash QStash   │
│  - Contests      │                     └─────────┬──────────┘
│  - Subscriptions │                               │ POST (verified)
└──────────────────┘                 ┌─────────────┼─────────────┐
                                     │             │             │
                               ┌─────▼───────┐ ┌───▼───────┐ ┌───▼───────┐
                               │   /workers  │ │   /cron   │ │   /cron   │
                               │    /email   │ │  /alerts  │ │   /sync   │
                               └─────┬───────┘ └───┬───────┘ └───┬───────┘
                                     │             │             │
                               ┌─────▼───────┐     │     ┌───────▼────────┐
                               │ Resend API  │     └────►│ Codeforces /   │
                               └─────────────┘           │ LeetCode APIs  │
                                                         └────────────────┘
```

### Standard Request Lifecycle
1. Client component calls a typed API client (`lib/api/*`) wrapped in a TanStack Query `queryOptions()` factory (`lib/queries/*`).
2. `proxy.ts` intercepts matching paths (`/api/:path*` and `PROTECTED_PREFIXES`):
   - On `/api/*`, enforces an Upstash Redis fixed-window limit (`100` req/min per IP, fail-open when Redis is unconfigured).
   - On `PROTECTED_PREFIXES`, checks for BetterAuth session cookie presence (`better-auth.session_token` or `__Secure-better-auth.session_token`). Full cryptographic session validation, email verification, and disabled checks occur inside `(app)/layout.tsx` and API route guards.
3. Protected API routes enter `withAuth` (`401`/`403` on missing session, unverified email, or disabled account) or `withRole('admin')` (`403` on non-admin). *(Note: `/api/oa/execute`, `/api/oa/assessments/**`, and `/api/oa/submissions/**` check `auth.api.getSession()` directly).*
4. Sensitive routes invoke `checkRateLimit()` (`lib/rate-limit.ts`: fixed-window Redis `INCR` + `PEXPIRE`, e.g., `/api/oa/execute` = `12/min`, `/api/promo/validate` = `15/min`).
5. Inputs validate through Zod schemas (`^4.4.3`).
6. Read paths check `lib/cache.ts` (L1 process Map → L2 Upstash Redis) before querying MongoDB Atlas. `/api/contests` emits explicit `CDN-Cache-Control` / `Vercel-CDN-Cache-Control` headers.
7. `/api/oa/execute` and `/api/oa/assessments/[slug]/submit` build language harnesses (`lib/runner/harness.ts`) and run code against Piston → Judge0 → mock fallback (`lib/runner/judge0.ts`).
8. Mutations invoke `recordActivity()` (`lib/activity.ts`), which defers DB writes via Next.js `after()` to keep response latency unaffected.
9. Async notifications publish to Upstash QStash (`lib/qstash.ts`) and execute inside `/api/workers/email`.

---

## 3. The Trackable-Entity Pattern

Three curriculum tracks share a unified problem abstraction via Mongoose discriminators on the `Problem` collection (`models/problem.ts`), keyed by `kind`:

```ts
Problem (base)
├── PatternProblem       { pattern: string, variation?: string }
├── NonStandardProblem   { bucket: string }
└── CpProblem            { platform?: string, contest?: string, rating?: number }
```

Curated DSA patterns live separately in `Pattern` (`models/pattern.ts`), containing nested variations and problem subdocuments. Per-user completion state, bookmarks, personal notes, and spaced-repetition metadata for curated and trackable problems are persisted in `UserProgress` (`models/progress.ts`).

`Subject` and `AdvancedTopicGroup` share one `Group` collection (`models/group.ts`) discriminated by `kind: 'subject' | 'advanced'`. `Topic` notes reference a `Group` via `groupId`. Interview `Question` flashcards link to subject groups via `subjectId` and store per-user SRS state in `UserQuestionProgress`.

---

## 4. Shared Taxonomies

Pattern names, non-standard buckets, CP platforms, subjects, advanced groups, and difficulty tiers live in `Taxonomy` (`models/taxonomy.ts`):

```ts
Taxonomy {
  kind: "pattern" | "bucket" | "platform" | "subject" | "advanced" | "difficulty",
  name: string,
  slug: string,
  order: number,
  archived: boolean
}
```

Admins manage taxonomies at `/admin/taxonomies`; write paths reference canonical taxonomy labels/slugs.

---

## 5. Role-Based Route Gate

Helpers in `lib/auth.ts`:

```ts
export async function withAuth<T>(
  req: Request,
  fn: (ctx: { userId: string; role: "admin" | "user" }) => Promise<T>,
)

export async function withRole<T>(
  req: Request,
  role: "admin",
  fn: (ctx: { userId: string; role: "admin" }) => Promise<T>,
)
```

- `withAuth` enforces a valid session, non-disabled user status, and `emailVerified` checks, returning `401` or `403` on failure, and attaches `Cache-Control: private, no-store, no-cache, must-revalidate` unless custom cache headers are set.
- `withRole` restricts access to the specified role (`'admin'`), returning `403` otherwise.
- Cross-user queries require `actorRole === 'admin'` (`targetUserId !== actorUserId`).

---

## 6. Activity Logging & Post-Response `after()`

`recordActivity()` (`lib/activity.ts`) schedules writes inside Next.js `after()` and catches logging failures silently so primary mutations never fail due to telemetry:

```ts
recordActivity({
  actorId,
  targetUserId,
  kind: "problem.completed",
  entity: { type: "problem", id: problem._id, title: problem.title },
  metadata: { difficulty: problem.difficulty, pattern: problem.pattern }
});
```

Activity queries:
- `GET /api/activity?scope=me` — authenticated user feed
- `GET /api/dashboard/stats?userId=me` — completion stats, trends, 365-day heatmap, recent stream
- `GET /api/admin/activity` — global admin audit feed

---

## 7. Client-Side Neural & Heuristic Proctoring Subsystem

Located under `lib/proctor/` and `components/oa/ProctorCameraPip.tsx`:

1. **In-Browser TensorFlow.js Acceleration**: Runs BlazeFace and COCO-SSD (`returnTensors: false`) client-side so raw webcam video streams do not leave the browser during normal proctoring.
2. **Dual Detection Cadence**:
   - **Biometric loop (180ms)** (`vision/neural-face-detector.ts`): Face presence, 6-landmark head-pose heuristics, and multi-face counting.
   - **Device loop (450ms)** (`vision/neural-device-detector.ts`): COCO-SSD object classification (cell phones, books, remote controls, laptops, multiple people) suppressed unless face status is verified (`faceStatus === 'verified'`).
3. **Optical Edge Fallback (`vision/device-analyzer.ts`)**:
   - Computes dynamic head/torso exclusion zone: horizontally `x ± max(18, boxWidth * 0.75)`, vertically `y - boxHeight * 0.95` to bottom edge `+ boxHeight * 0.85`.
   - Scans left, right, and lower-desk zones for compact rectangular silhouettes matching aspect ratio `1.25–3.1` and density `>= 0.20`.
4. **Acoustic Speech Monitor (`audio/acoustic-analyzer.ts`)**: Analyzes Web Audio API 256-point FFT data every `250ms` and triggers a violation when `normalizedVolume > 28` persists across `5` consecutive cycles (~`1.25s`).
5. **Cloudflare R2 Storage Helper (`storage.ts`)**: Implements native Node `crypto` AWS SigV4 signed `PUT` uploads against `CLOUDFLARE_R2_*`. Note: `app/(app)/oa/[slug]/test/page.tsx` currently processes proctoring events locally without uploading snapshot frames through `storage.ts`.
6. **Forensic Integrity Summarizer (`activity-analyzer.ts`)**: Calls Groq (`GROQ_API_KEY`) `else if` Hugging Face (`HUGGINGFACE_API_KEY`) and falls back to `deterministic-fallback.ts`.

---

## 8. Online Assessment (OA) Simulation & Code Execution Engine

Located under `app/(app)/oa/`, `lib/runner/`, and `lib/cp/`:
- **Editor & Lockdown UI (`app/(app)/oa/[slug]/test/page.tsx`)**: Monaco Editor (`C++`, `Python`, `Java`), draft autosave in `localStorage`, fullscreen prompt, `visibilitychange` tab-blur tracking, and configurable clipboard blocking (bypassable in dev via `NEXT_PUBLIC_ALLOW_COPY_PASTE=true`).
- **Execution Fallback Chain (`lib/runner/judge0.ts`)**: Local Docker Piston (`CODE_RUNNER_URL`) → Judge0 (`JUDGE0_API_URL` or RapidAPI `JUDGE0_RAPIDAPI_KEY`) → deterministic evaluator (`lib/runner/mock-fallback.ts`).
- **Harness Synthesis (`lib/runner/harness.ts`)**: Wraps LeetCode-style `Solution` implementations for C++, Python, and Java with input deserializers and JSON comparison helpers while preserving full standalone `main()` / `stdin` programs.
- **Submission Grading (`POST /api/oa/assessments/[slug]/submit`)**: Grades all visible and hidden testcases, calculates test pass ratio, percentile, pattern diagnostics (`mastered` / `needs_practice` / `failed`), and weighted cheating risk score (`clean` < 15%, `suspicious` 15–44%, `flagged` ≥ 45%).

---

## 9. Reader Layout & Content Subsystem

- `components/reader/ReaderLayout.tsx` renders long-form CS subject notes (`/subjects/[subject]/[topic]`), advanced tracks (`/advanced/[group]/[topic]`), and cheat sheets (`/cheatsheets/[slug]`) with scrollspy outline, reading time estimate, and sanitized Markdown (`react-markdown` + `remark-gfm` + `rehype-sanitize`).
- `next.config.mjs` and legacy redirect pages map `/subject` → `/subjects`, `/cheatsheet` → `/cheatsheets`, and `/report` → `/feedback`.

---

## 10. Competitive Programming (CP) Sync & Contest Crons

- `UserCpProfile` and `UserContestHistory` store linked Codeforces, LeetCode, CodeChef, and AtCoder handles and historical rating curves (`lib/contests/user-fetchers.ts`).
- `lib/contests/aggregator.ts` aggregates upcoming contests.
- **Schedules**:
  - `.github/workflows/contest-alerts-cron.yml`: every 15 minutes (`*/15 * * * *`) → `GET /api/cron/contest-alerts`.
  - `vercel.json`: daily `contests-sync` (`0 0 * * *`), daily `user-contests-sync` (`0 2 * * *`), weekly `revision-alerts` (`0 18 * * 0`).
  - Jobs dispatch emails asynchronously via QStash → `/api/workers/email` → Resend.

---

## 11. Cashfree Billing, Dynamic Pricing & Promos

- `lib/payments/index.ts` selects `cashfreeAdapter` when `PAYMENT_PROVIDER !== 'mock'` and `CASHFREE_CLIENT_ID` / `CASHFREE_CLIENT_SECRET` are configured; otherwise uses `mockPaymentAdapter` + `GET /api/checkout/mock-confirm`.
- `PricingPlan` overrides static INR/USD defaults in `lib/payments/types.ts` via `getDynamicPlans()`.
- `PromoCode` supports percentage and fixed discounts, expiry checks, applicable plan filters, and atomic redemption increments upon real activation (`fulfillment.ts`).
- `/api/webhooks/cashfree` verifies `x-webhook-signature` (`CASHFREE_CLIENT_SECRET`) and stores SHA-256 raw-body digests in `ProcessedWebhookEvent` to prevent replay activation.
- `/api/admin/billing` serves MRR/ARR KPIs, 6-month trend data, and manual plan grants/revocations.

---

## 12. Multi-Tier Caching & Edge CDN

- `lib/cache.ts` checks a process-local `Map` (`L1`) first, falling back to Upstash Redis (`L2`) and populating both on cache miss (`withCache()`, `invalidateCache()`).
- `/api/contests` attaches `Cache-Control`, `CDN-Cache-Control`, and `Vercel-CDN-Cache-Control` response headers.

---

## 13. Proctoring Incident Desk

- `/admin/proctoring` lists OA submissions filtered by integrity verdict and minimum cheating risk percentage.
- `/admin/proctoring/[id]` exposes full biometric infraction counts, telemetry timeline events, baseline selfie URL (if provided), AI forensic narrative, and admin adjudication (`PATCH /api/admin/proctoring/[id]`).

---

## 14. Student Curriculum, AI Notes & Discovery

- **DSA Patterns (`/dsa`)**: `19` core algorithmic patterns spanning `172` variations and `878` problems (`data/pattern-dsa/`), plus `100` non-standard problems across `9` categories (`/non-standard`).
- **AI Revision Notes (`/api/problems/ai-notes`)**: Server-side Pro/admin gate (`getUserEntitlement`), failover across NVIDIA NIM → Groq → Hugging Face → deterministic structure, emitting Approach / Multi-Language Code / Edge Cases / Big-O Complexity.
- **Interview Flashcards (`/interview`, `/interview/[subject]`)**: `FlashcardDeck.tsx` with keyboard shortcuts (`Space`, `1–4`, arrows), `18` seeded flashcards (`scripts/seed-interview-questions.ts`), custom cards, and 4-tier Leitner SRS.
- **Company OAs (`/oa`)**: `6` seeded company simulations (`free-universal-diagnostic-oa`, Amazon, Google, Uber, Microsoft, Atlassian).
- **GEO & SEO**: `/llms.txt`, `/llms-full.txt`, `/sitemap.xml`, and `/robots.txt`.
- **Analytics & Cookie Notice**: `CookieConsentBanner` records notice state in `localStorage` (`BIGO_COOKIE_CONSENT_V1`), while `AnalyticsProvider` initializes GA4/PostHog when `NEXT_PUBLIC_GA_ID` / `NEXT_PUBLIC_POSTHOG_KEY` are set (OA biometric telemetry is never sent to analytics).

---

## 15. Folder Structure

```
.
├── .github/workflows/                 # CI/CD & Contest alert crons
│   ├── ci.yml                         # Lint, unit tests (Vitest), build verification
│   └── contest-alerts-cron.yml        # 15-minute CP contest alert trigger
├── app/                               # Next.js 16 App Router (63 pages, 84 route handlers)
│   ├── (admin)/admin/                 # Admin console
│   │   ├── activity/                  # Global cross-user audit feed
│   │   ├── billing/                   # MRR/ARR dashboard, pricing, promos
│   │   ├── content/                   # Assessments, cheatsheets, non-standard, patterns, problems, questions, topics
│   │   ├── feedback/                  # User feedback triage
│   │   ├── invites/                   # Invite token management
│   │   ├── proctoring/                # Incident queue & [id] forensic adjudication
│   │   ├── settings/                  # Local UI settings preview (non-persisted)
│   │   ├── system/runner/             # Piston/DB/Redis telemetry monitor
│   │   ├── taxonomies/                # Taxonomy CRUD
│   │   └── users/                     # User directory & [id] detail
│   ├── (app)/                         # Authenticated student app
│   │   ├── advanced/                  # System Design & Advanced CS tracks
│   │   ├── cheatsheets/               # Markdown cheat sheets & reader view
│   │   ├── cp/                        # CP handle sync & contest calendar
│   │   ├── dashboard/                 # Heatmap, stats & activity stream
│   │   ├── dsa/                       # 19 DSA patterns, 172 variations, 878 problems
│   │   ├── feedback/                  # Feedback & bug submission portal
│   │   ├── interview/                 # Flashcard decks & mastery stats
│   │   ├── non-standard/              # 9 non-standard categories (100 problems)
│   │   ├── oa/                        # OA index, [slug] briefing, [slug]/test, [slug]/report/[id]
│   │   ├── pricing/                   # Cashfree INR/USD pricing tiers & checkout
│   │   ├── profile/                   # Profile, phone, CP links & heatmap
│   │   ├── search/                    # Multi-entity search
│   │   └── subjects/                  # Core CS notes (OS, DBMS, CN, OOP)
│   ├── (auth)/                        # sign-in, sign-up, verify-email, invite/[token]
│   ├── contact/, privacy/, terms/     # Public static/legal pages
│   ├── llms.txt/, llms-full.txt/      # GEO Markdown discovery endpoints
│   └── api/                           # 82 REST Route Handlers under /api/*
├── components/                        # 117 React components
│   ├── admin/, analytics/, auth/      # AuthButtons, AuthField, Admin UI, AnalyticsProvider
│   ├── cheatsheets/, cp/, dashboard/  # Feature panels & charts
│   ├── feedback/, interview/, legal/  # FlashcardDeck, FeedbackModal, CookieConsentBanner
│   ├── markdown/, oa/, problem/       # Editor/View, ProctorCameraPip, Problem drawers
│   ├── reader/, shell/, ui/           # ReaderLayout, AppShell, shadcn / Base UI primitives
├── data/                              # Pattern JSONs, non-standard JSON, 6 OA seeds, backups
├── docs/                              # Architecture, API, schema, security, ops & product docs
├── emails/                            # React Email transactional templates
├── hooks/                             # Shared client React hooks
├── lib/                               # Core backend & shared libraries
│   ├── ai/, api/, contests/, cp/      # AI notes, typed APIs, contest fetchers
│   ├── payments/, proctor/, queries/  # Cashfree/mock adapters, proctoring, TanStack queries
│   ├── runner/, telemetry/            # Piston/Judge0 harness & OpenTelemetry/Prometheus
│   ├── activity.ts, auth.ts, cache.ts, config.ts, db.ts, email.ts, entitlements.ts, qstash.ts, rate-limit.ts
├── models/                            # 25 Mongoose schemas + index.ts barrel
├── scripts/                           # Seed, migrate, admin promote, email & contrast scripts
├── tests/                             # 10 Vitest suites (40 tests) + setup.ts
├── types/                             # Shared domain TypeScript interfaces
├── docker-compose.runner.yml          # Local Docker Piston container
├── docker-compose.telemetry.yml       # Local Prometheus / Grafana telemetry stack
├── instrumentation.ts                 # Next.js OpenTelemetry hook
├── proxy.ts                           # Next.js 16 request proxy
└── vercel.json                        # Daily/weekly Vercel Cron configuration
```

---

## 16. Observability & Telemetry

- **OpenTelemetry (`instrumentation.ts` + `lib/telemetry/`)**: Captures HTTP spans, metrics, and Prometheus counters/histograms.
- **Prometheus & Grafana (`GET /api/metrics` + `docker-compose.telemetry.yml`)**: Admin-gated metrics export in JSON or Prometheus text format (`?format=prometheus` or `Accept: text/plain`).

---

## 17. State, Caching & Async Email

- **TanStack Query v5 (`^5.101.4`)**: Manages client caching, query keys (`lib/queries/*`), and optimistic updates via `onMutate`.
- **Upstash QStash + Resend**: `enqueueEmail()` publishes transactional emails (invites, OTPs, welcome, payment confirmations, contest alerts, weekly revision digests) to QStash for delivery by `/api/workers/email`.
