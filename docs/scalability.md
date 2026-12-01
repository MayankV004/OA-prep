# Scalability & Resource Architecture — BigO

> Reflects the current implemented optimizations in the codebase alongside modeled capacity targets (2,000 DAU estimate) and remaining scaling backlog items.

---

## 1. Modeled Load Targets (Architectural Estimate)

> **Important Note**: The table below models estimated traffic characteristics for a target **2,000 DAU** footprint to reason about MongoDB Atlas M0/M10 and Upstash free/low-cost limits. It is an architectural sizing estimate rather than a measured production load-test benchmark.

| Signal | Modeled Target | Basis |
| --- | --- | --- |
| Target DAU | 2,000 | Planned small-to-medium cohort size |
| Est. peak concurrent users | ~120–200 | ~6–10% simultaneous activity |
| Est. peak API req/min | ~600–1,200 | ~4–6 req/min per active session |
| Primary constraint | MongoDB Atlas M0 connection ceiling (500 shared connections) & serverless cold starts | Stateful TCP pooling vs HTTP-based Redis/QStash |

---

## 2. Implemented vs Remaining Optimizations

### Currently Implemented in Codebase

| Optimization | Status | Exact Implementation |
| --- | --- | --- |
| **Multi-Tier Application Cache** | ✅ Implemented | `lib/cache.ts` (`withCache()`, `invalidateCache()`): L1 in-process `Map` → L2 Upstash Redis HTTP REST client (falls back cleanly if `UPSTASH_REDIS_REST_URL` is unset). |
| **Edge Proxy Rate Limiting** | ✅ Implemented | `proxy.ts`: `100` req/min per client IP on `/api/*` via Upstash Redis fixed-window (`INCR` + `PEXPIRE`), plus cookie presence gate on `PROTECTED_PREFIXES`. |
| **Per-Route Rate Limiting** | ✅ Implemented | `lib/rate-limit.ts`: fixed-window Redis counters on `/api/oa/execute` (`12/min`), `/api/promo/validate` (`15/min`), `/api/auth/otp/send` (`5/10m`), `/api/auth/otp/verify` (`10/10m`), `/api/invites/:token/accept` (`5/min`), `/api/upload` (`10/min`), `/api/feedback` (`5/24h` + Mongo fallback), `/api/contests/subscription` test (`3/hr`). |
| **Aggregation & Caching on Hot Stats** | ✅ Implemented | `/api/stats` uses `Pattern.aggregate(...)` wrapped in `withCache('global:stats', 600, ...)`. `/api/dashboard/stats` caches `global:problemDifficultyMap` for 300s via `withCache()`. |
| **Async Email Queue (`QStash`)** | ✅ Implemented | `lib/qstash.ts` (`enqueueEmail()`) publishes to QStash (`retries: 3`) with Next.js `after()` fallback in local dev; `app/api/workers/email/route.ts` verifies `upstash-signature` (fail-closed in prod) and sends via Resend. |
| **Non-Blocking Activity Logging** | ✅ Implemented | `lib/activity.ts` wraps `Activity.create(...)` in Next.js `after()` with silent catch, keeping primary mutation responses non-blocking. |
| **Server Component App Layout** | ✅ Implemented | `app/(app)/layout.tsx` checks `auth.api.getSession()`, `emailVerified`, and `disabled` on the server before rendering HTML (zero client splash flash). |
| **Session Memory Cache** | ✅ Implemented | `lib/auth.ts` (`getCachedSession()`) caches verified sessions for `60s` keyed by SHA-256 of cookie/auth header, capped at `5,000` entries with oldest-key eviction. |
| **Bounded Connection Pooling** | ✅ Implemented | `lib/db.ts` caches Mongoose globally (`global.mongoose`) with `maxPoolSize: 10`, `minPoolSize: 2`, `bufferCommands: false`, `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 45000`. |
| **Centralized Query Keys & API Layer** | ✅ Implemented | `lib/query-keys.ts` + `lib/api/*` + `lib/queries/*` standardize TanStack Query v5 keys, fetchers, and `staleTime` values. |
| **Edge CDN Headers on Public Reads** | ✅ Implemented | `GET /api/contests` emits `Cache-Control: public, max-age=60, stale-while-revalidate=600`, `CDN-Cache-Control: max-age=300`, `Vercel-CDN-Cache-Control: max-age=300`. |
| **Compound & Partial DB Indexes** | ✅ Implemented | Indexes configured on `Problem`, `UserProgress`, `UserQuestionProgress`, `Question`, `Cheatsheet`, `Activity`, `Contest`, `ContestAlertLog` (30d TTL), `OTPVerification` (TTL), `ProcessedWebhookEvent` (90d TTL). |

---

## 3. Known Architectural Trade-Offs & Remaining Hardening Backlog

1. **Mongoose Pool Sizing on Atlas M0 vs M10 (`lib/db.ts`)**:
   - `lib/db.ts` currently sets `maxPoolSize: 10, minPoolSize: 2`. While responsive for lower Lambda concurrency or Atlas M10+, deploying under bursty serverless cold starts on Atlas M0 (500 connection cap) means lowering `maxPoolSize` to `3` (`minPoolSize: 1`) or upgrading to Atlas M10 should be considered before high concurrency.
2. **Fixed-Window vs Sliding-Window Rate Limiting (`lib/rate-limit.ts`, `proxy.ts`)**:
   - Current Redis limiters use `INCR` + `PEXPIRE` (fixed window), which allows up to 2× burst across a minute boundary. Upgrading to a Redis sorted-set or Lua sliding-window counter would smooth boundary bursts.
3. **Unbounded L1 Map in `lib/cache.ts`**:
   - Unlike `sessionCache` in `lib/auth.ts` (capped at `5,000` keys), `memoryCache` in `lib/cache.ts` has no `maxSize` eviction guard. Currently safe because only low-cardinality global keys (`global:stats`, `global:problemDifficultyMap`) use it, but adding a `maxSize` cap is recommended before caching per-user keys in L1.
4. **BetterAuth Rate-Limit Storage (`lib/auth.ts`)**:
   - BetterAuth uses `storage: 'database'` (`100` req/60s global, `5` req/60s on email sign-in/up). Moving to Upstash Redis secondary storage removes auth rate-limit write load from MongoDB under credential-stuffing spikes.
5. **Direct Session Checks on `/api/oa/**`**:
   - `/api/oa/execute` and `/api/oa/assessments/[slug]/{start,submit}` call `auth.api.getSession()` directly instead of `withAuth()`. Standardizing them on `withAuth()` or checking `disabled`/`emailVerified` ensures immediate API revocation within session lifetime.
6. **Public `GET /api/contests` Empty-DB Sync**:
   - When `Contest` collection is completely empty (`estimatedDocumentCount() === 0`), `GET /api/contests` triggers `syncContests()` inline once before returning; pre-seeding via `/api/cron/contests-sync` avoids initial cold latency.

---

## 4. Scaling Beyond Current Tiers

| Scale Tier | Recommended Infrastructure Step |
| --- | --- |
| Current (Dev / Early Production) | MongoDB Atlas M0/M10 (`maxPoolSize` tuned to concurrency) + Upstash Redis/QStash + Vercel Hobby/Pro |
| High Concurrency / Growth | Upgrade Atlas tier (M10+), bound `memoryCache` size in `lib/cache.ts`, enforce sliding-window rate limits, expand `CDN-Cache-Control` to additional shared curriculum reads (`/api/stats`, `/api/pricing`) |
| Sustained High Volume | Dedicated Runner cluster (Docker Piston autoscaling) + MongoDB read replicas + change-stream materialized analytics |
