# Product Requirements Document (PRD)

## 1. Product Overview

**BigO** (`oa-prep`) is a computer science technical interview and online assessment preparation platform. It combines pattern-oriented Data Structures & Algorithms tracking, non-standard DSA challenges, core CS subject notes, system design tracks, spaced-repetition flashcards, multi-platform competitive programming analytics, and proctored company OA simulations.

---

## 2. Core Functional Requirements

### 2.1 Authentication & Access Control
- **Self-Serve Sign-Up & Invite Onboarding**: Users can self-register at `/sign-up` (email/password + Google/GitHub OAuth) with mandatory 6-digit email OTP verification (`/verify-email`), or onboard via admin-issued invite links (`/invite/[token]`).
- **Authentication Engine**: Better Auth (`lib/auth.ts`) with MongoDB adapter and database-backed auth rate limits.
- **Role-Based Access Control (RBAC)**:
  - `user`: Manages personal problem progress, notes, flashcards, CP handles, OA attempts, and subscriptions.
  - `admin`: Full access to user directory, invites, taxonomies, content studios, OA authoring, proctoring adjudication, billing analytics, runner health, and audit logs.

### 2.2 Pattern DSA Tracking
- **Curated Patterns (`/dsa`)**: `19` core DSA patterns spanning `172` variations and `878` curated problems (`data/pattern-dsa/`).
- **Completion, Notes & Revision**: Toggle problem completion, attach Markdown notes (`UserProgress`), and schedule spaced repetition reviews.

### 2.3 Non-Standard DSA & Competitive Programming
- Discriminator-backed tracking (`Problem` collection) for non-standard problems (`9` categories, `100` curated challenges in `data/non-standard-dsa/non-standard-problems.json`) and competitive programming problems.

### 2.4 Subjects & Advanced CS Topics
- **Core Subjects (`/subjects`)**: Concept notes across Operating Systems, DBMS, Computer Networks, and OOP.
- **Advanced Tracks (`/advanced`)**: Deep dives across System Design, DevOps/Docker/K8s, Databases, Security, Cloud, and Generative AI (`6` seeded topics).
- **ReaderLayout Subsystem**: Distraction-free reading layout (`components/reader/ReaderLayout.tsx`) with scrollspy table of contents and reading progress indicators.

### 2.5 Cheat Sheets & Interview Flashcards
- Sanitized Markdown cheat sheets (`/cheatsheets`) and interactive 3D flip flashcards (`/interview`).
- **Leitner Spaced Repetition**: 4 confidence levels (`1`=1d, `2`=3d, `3`=7d, `4`=21d) tracked in `UserQuestionProgress`, seeded with `18` curated system cards (`npm run seed:interview`) plus user/admin additions.

### 2.6 Dashboard & Analytics
- Difficulty breakdown and completion counts by category.
- **365-day activity heatmap** and daily completion trend timeseries (`/api/dashboard/stats`) rendered with Recharts, alongside personal activity feeds (`/api/activity`).

### 2.7 Online Assessment (OA) Simulator & Code Execution Engine
- **Company Exam Packs (`/oa`)**: `6` seeded timed OA simulations (Universal Diagnostic Free Pack + Amazon, Google, Uber, Microsoft, and Atlassian mocks).
- **Embedded IDE**: Monaco Editor supporting C++, Python, and Java with language starter templates and `localStorage` draft recovery.
- **Sandboxed Execution (`lib/runner/judge0.ts`)**: Failover chain across local Docker Piston (`CODE_RUNNER_URL`), cloud/self-hosted Judge0, and deterministic mock evaluation (`mock-fallback.ts`).
- **Live Practice & Hidden Grading**: `/api/oa/execute` (`12` req/min limit) runs visible or custom inputs; `/api/oa/assessments/[slug]/submit` grades full visible + hidden suites and generates score, percentile, pattern diagnostics (`mastered`, `needs_practice`, `failed`), and proctoring verdicts.

### 2.8 Client-Side Biometric Proctoring & Behavioral Forensics
- **Client-Side Inference**: BlazeFace (`180ms` loop) + COCO-SSD `lite_mobilenet_v2` (`450ms` loop, `returnTensors: false`) + `160x120` optical fallback (`device-analyzer.ts`) and `250ms` Web Audio RMS monitoring (`acoustic-analyzer.ts`).
- **Anti-False-Positive Guards**: Face-presence guard (`faceStatus === 'verified'`), spatial head/collar exclusion, and violation alert cooldowns.
- **Browser Containment**: Fullscreen prompts, Page Visibility tab-switch/away timers, and Monaco paste interception.
- **Forensic Scoring & Reports**: Server-computed deterministic cheating risk (`0–100%`; `clean` < 15%, `suspicious` 15–44%, `flagged` ≥ 45%) paired with Groq / Hugging Face / deterministic behavioral summaries (`lib/proctor/activity-analyzer.ts`).

### 2.9 Competitive Programming (CP) Sync & Global Contest Alerts
- Profile synchronization for Codeforces, LeetCode, CodeChef, and AtCoder with `UserContestHistory` timeseries and normalized `compositeScore`.
- 15-minute GitHub Actions contest alert trigger + daily Vercel Cron sync workflows dispatching Resend emails via Upstash QStash.

### 2.10 Monetization, Dynamic Pricing & Cashfree Billing
- **Plan Catalog**: Free tier + Pro Monthly (`₹1,199` / `$14`), Pro Annual (`₹7,499` / `$89`), and one-time 75-day OA Season Pass (`₹3,299` / `$39`).
- **Dynamic Plans & Promos**: MongoDB `PricingPlan` and `PromoCode` collections managed via `/admin/billing/*`, validated at `/api/promo/validate` (`15` req/min).
- **Cashfree & Local Mock**: Cashfree hosted checkout & recurring subscriptions (`lib/payments/cashfree.ts`), HMAC-verified webhooks (`/api/webhooks/cashfree`), cancellation (`/api/subscription/cancel`), and development mock confirmation (`GET /api/checkout/mock-confirm`).

### 2.11 Administrative Management & Operations
- User directory, role updates, soft/hard deletion (`/admin/users`).
- Tokenized invites (`/admin/invites`), taxonomy management (`/admin/taxonomies`), global audit feed (`/admin/activity`).
- Full CMS for patterns, non-standard challenges, topics, cheatsheets, flashcards, and company OAs (`/admin/content/**`).
- Revenue KPIs and manual plan overrides (`/admin/billing`), feedback triage (`/admin/feedback`), proctoring incident adjudication (`/admin/proctoring`), and runner diagnostics (`/admin/system/runner`).

### 2.12 AI Revision Notes & Weekly Digests
- Pro-gated `POST /api/problems/ai-notes` (NVIDIA NIM → Groq → Hugging Face → deterministic synthesis) generating Approach, C++/Java/Python Code tabs, Edge Cases, and Big-O complexity.
- Confidence-scheduled problem revisions (`struggled`: 2d, `good`: 7d, `mastered`: 30d) + Sunday weekly revision digest cron (`/api/cron/revision-alerts`).

### 2.13 Discovery (GEO / SEO) & Privacy UI
- `/llms.txt`, `/llms-full.txt`, dynamic `/sitemap.xml`, `/robots.txt`, and JSON-LD Schema.org graphs.
- `CookieConsentBanner` (`BIGO_COOKIE_CONSENT_V1`) and `AnalyticsProvider` (GA4 / PostHog), keeping all biometric telemetry excluded from analytics.

---

## 3. Non-Functional Requirements

- **Performance**: Server Components in `(app)/layout.tsx`, TanStack Query v5 client caching, L1 memory + L2 Upstash Redis (`lib/cache.ts`), and Edge CDN headers on `/api/contests`.
- **Privacy & Security**: Raw webcam media stays in the browser; Markdown outputs are sanitized with `rehype-sanitize`; HTTP security headers configured in `next.config.mjs`; fixed-window Redis rate limiting via `proxy.ts` and `lib/rate-limit.ts`.
- **Observability**: OpenTelemetry instrumentation (`instrumentation.ts`), structured logging, and admin Prometheus metrics (`/api/metrics`).
