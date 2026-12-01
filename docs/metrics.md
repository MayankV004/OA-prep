# Engineering Metrics & Verification Overview — BigO (`oa-prep`)

> Verified repository scale, automated Vitest results, and clearly separated architectural sizing estimates.

---

## 1. Observed Codebase Scale

Measured directly across `app/`, `components/`, `lib/`, `models/`, `hooks/`, `types/`, `emails/`, `scripts/`, `tests/`, `proxy.ts`, and `instrumentation.ts`:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                          OBSERVED CODEBASE SCALE                             │
│ 70,404 Lines of Code    │ 452 TypeScript/TSX Files │ 82 API Route Handlers   │
│ 25 Mongoose Data Models │ 117 UI Components        │ 63 App Router Pages     │
│ 10 Vitest Test Files    │ 40 Passing Test Specs    │ 19 DSA Patterns (878 Q) │
└──────────────────────────────────────────────────────────────────────────────┘
```

| Dimension | Measured Value | Details |
| --- | --- | --- |
| **TypeScript / TSX Source** | **70,404 LOC** across **452 files** | Covers `app/`, `components/`, `lib/`, `models/`, `hooks/`, `types/`, `emails/`, `scripts/`, `tests/`, `proxy.ts`, `instrumentation.ts`. |
| **Route Handlers** | **82 `/api/*` routes** (`84` total `route.ts` files) | `82` endpoints under `app/api/**` + `/llms.txt` and `/llms-full.txt`. |
| **App Router Pages** | **63 `page.tsx` routes** | `31` student `(app)` pages, `24` `(admin)` pages, `4` `(auth)` pages, `4` public/legal pages. |
| **Mongoose Models** | **25 schema files** + `models/index.ts` | Includes `User`, `Pattern`, `Problem` (3 discriminators), `Assessment`, `AssessmentSubmission`, `Subscription`, `ProcessedWebhookEvent`, `UserCpProfile`, `UserContestHistory`, `Contest`, etc. |
| **UI Components** | **117 files** under `components/` | Base UI / shadcn primitives, Monaco OA room, Proctor HUD, Flashcards, Admin desks, Recharts visualizations, ReaderLayout. |
| **Curated Content Seeds** | **19 patterns / 172 variations / 878 problems** | Plus `100` non-standard problems (`9` categories), `6` seeded Company OA packs, `18` seeded interview flashcards, and `6` seeded advanced topics. |

---

## 2. Measured Automated Test Suite (`npm test`)

Executed via **Vitest v4.1.11** (`jsdom ^30.0.1`, `@testing-library/react ^16.3.3`):

```
✓ tests/unit/testcaseParser.test.ts        (3 tests)
✓ tests/unit/runner.test.ts                (5 tests)
✓ tests/unit/cache.test.ts                 (3 tests)
✓ tests/unit/cashfree.test.ts              (4 tests)
✓ tests/unit/interview-flashcards.test.ts  (6 tests)
✓ tests/unit/revision-notes.test.ts        (4 tests)
✓ tests/integration/auth-gate.test.ts      (5 tests)
✓ tests/components/Badge.test.tsx          (4 tests)
✓ tests/components/ThemeToggle.test.tsx    (2 tests)
✓ tests/components/AuthPages.test.tsx      (4 tests)

Test Files:  10 passed (10)
Tests:       40 passed (40)
Pass Rate:   100% (Observed runtime: 6.55s in workspace container)
```

### Suite Coverage Summary

| Test Suite | Type | Tests | Focus |
| --- | --- | :---: | --- |
| [`tests/unit/testcaseParser.test.ts`](../tests/unit/testcaseParser.test.ts) | Unit | 3 | Parsing `=== CASE ===` and `>>>` testcase blocks, warning on empty text. |
| [`tests/unit/runner.test.ts`](../tests/unit/runner.test.ts) | Unit | 5 | Deterministic mock runner evaluation and C++/Python/Java harness wrapper generation. |
| [`tests/unit/cache.test.ts`](../tests/unit/cache.test.ts) | Unit | 3 | `lib/cache.ts` cache-miss compute, L1 memory hit reuse, explicit key invalidation. |
| [`tests/unit/cashfree.test.ts`](../tests/unit/cashfree.test.ts) | Unit | 4 | Cashfree raw-body HMAC verification, tamper rejection, PG order & subscription sessions, webhook timestamp checks. |
| [`tests/unit/interview-flashcards.test.ts`](../tests/unit/interview-flashcards.test.ts) | Unit | 6 | Question Zod schemas, progress updates, Leitner confidence interval bounds. |
| [`tests/unit/revision-notes.test.ts`](../tests/unit/revision-notes.test.ts) | Unit | 4 | NVIDIA NIM prioritization, Groq invocation, and deterministic template fallback. |
| [`tests/integration/auth-gate.test.ts`](../tests/integration/auth-gate.test.ts) | Integration | 5 | `withAuth` (401/403 disabled) and `withRole('admin')` role gate enforcement. |
| [`tests/components/Badge.test.tsx`](../tests/components/Badge.test.tsx) | Component | 4 | UI Badge variant styles and custom class merging. |
| [`tests/components/ThemeToggle.test.tsx`](../tests/components/ThemeToggle.test.tsx) | Component | 2 | Theme switcher accessibility labels and rendering. |
| [`tests/components/AuthPages.test.tsx`](../tests/components/AuthPages.test.tsx) | Component | 4 | Sign Up, Sign In, Google OAuth, and Verify Email button loading states + mutual disabling + error recovery. |

---

## 3. Operational Limits & Implemented Subsystem Parameters

All values below are exact implemented parameters from code:

### 3.1 Caching, Pooling & Fixed-Window Rate Limits
- **MongoDB Pool (`lib/db.ts`)**: `maxPoolSize: 10`, `minPoolSize: 2`, `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 45000`, `bufferCommands: false`.
- **Cache Layers (`lib/cache.ts`)**: L1 in-process `Map` + L2 Upstash Redis (`global:stats` TTL `600s`; `global:problemDifficultyMap` TTL `300s`).
- **Session Cache (`lib/auth.ts`)**: `60s` TTL, max `5,000` entries with oldest-key pruning.
- **CDN Headers (`GET /api/contests`)**: `Cache-Control: public, max-age=60, stale-while-revalidate=600`, `CDN-Cache-Control: max-age=300`.
- **Fixed-Window Redis Rate Limits**:
  - `proxy.ts` `/api/*`: `100` req/min per IP
  - `POST /api/oa/execute`: `12` req/min per `userId`
  - `POST /api/promo/validate`: `15` req/min per IP
  - `POST /api/auth/otp/send`: `5` req/10min (+ 60s email cooldown)
  - `POST /api/auth/otp/verify`: `10` req/10min (5 wrong attempts revokes)
  - `POST /api/feedback`: `5` req/24h (Upstash Redis + MongoDB fallback)

### 3.2 Proctoring Parameters (`components/oa/ProctorCameraPip.tsx`, `lib/proctor/`)
- **BlazeFace loop**: `180ms` cycle; `estimateFaces(input, false)` (`returnTensors: false`, no `tf.tidy()`); yaw cutoff `|YawRatio| > 0.46`, pitch `> 0.88` or `< 0.12`, containment `< 70%`.
- **COCO-SSD loop**: `450ms` cycle (`lite_mobilenet_v2`); min box score `0.20`, `cell phone >= 0.32`, `remote >= 0.42`, `book >= 0.40`, `person >= 0.50` (`>= 2` triggers).
- **Optical Fallback (`device-analyzer.ts`)**: `160x120` scan, head/collar exclusion (`max(18, boxWidth*0.75)`, `-0.95/+0.85 * boxHeight`), aspect ratio `1.25–3.1`, fill density `>= 0.20`.
- **Acoustic Speech Monitor**: `256`-point FFT polled every `250ms`; triggers `voice_detected` when `normalizedVolume > 28` for `5` consecutive cycles (`15s` cooldown).
- **Server Cheating Risk (`app/api/oa/assessments/[slug]/submit/route.ts`)**:
  - `tabSwitch * 12` + `round(timeAway * 0.4)` + `pasteAttemptsBlocked * 10` + `(largePasteDetected ? 35 : max(0, pasteCount - 2) * 8)` + `faceAbsence * 15` + `multipleFaces * 25` + `gazeDiverted * 8` + `voiceInterruption * 8` + `(!cameraEnabled ? 25 : 0)`, clamped `0–100`.
  - Verdicts: `clean` (`< 15`), `suspicious` (`15–44`), `flagged` (`>= 45`).

### 3.3 Telemetry Metrics Exposed (`lib/telemetry/metrics.ts`, `GET /api/metrics`)
- `http_requests_total`, `http_requests_by_status`, `http_request_duration_ms_avg`, `auth_attempts_total`, `auth_attempts_by_action`, `rate_limit_exceeded_total`, `db_queries_total`, `db_query_duration_ms_avg`, `app_uptime_seconds`.
- Email capacity benchmarking helper available at `scripts/benchmark-email-capacity.ts`.

---

## 4. Architectural Sizing Estimates (Non-Measured Design Targets)

When citing capacity/improvement figures from architecture planning in interviews or documentation, clearly label the following as **architectural design targets / estimates** rather than live production load-test measurements:
- **2,000 DAU (~120–200 peak concurrent)** capacity envelope (`docs/scalability.md`).
- Asynchronous decoupling benefits of `after()` and QStash vs synchronous inline execution.
- Client-side WebGL proctoring avoiding server video ingress bandwidth costs.
