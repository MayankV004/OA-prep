# API Specification

REST API via Next.js App Router route handlers (`82` handlers under `/api/*`, plus public GEO/SEO discovery routes). Handlers normally use `withAuth()` or `withRole('admin', ...)` in `lib/auth.ts`; routes checking sessions directly are noted below. JSON is used for request and response payloads unless noted otherwise.

## Conventions

- **Base path**: `/api`
- **Content type**: `application/json` (except `/api/upload`, `/api/contests/unsubscribe`, `/api/metrics?format=prometheus`, and `/api/export` file downloads)
- **Response status codes**:
  - `200`: Success (read/update)
  - `201`: Created
  - `307`: Redirect (`POST /api/admin/users` → `/api/admin/invites`)
  - `400`: Bad Request / Validation error
  - `401`: Unauthorized
  - `403`: Forbidden (insufficient role or unverified/disabled check inside `withAuth`)
  - `404`: Not Found
  - `410`: Gone (expired/used/revoked invite)
  - `429`: Rate Limit Exceeded
  - `500`: Internal Server Error

---

## Authentication & Invites

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET, POST | `/api/auth/[...all]` | Public | BetterAuth catch-all handler (email/password, OAuth, session) |
| POST | `/api/auth/otp/send` | Public | `{ email, name? }` — generates 6-digit OTP & emails verification code (`5/10m` limit + 60s email cooldown) |
| POST | `/api/auth/otp/verify` | Public | `{ email, otp }` — validates OTP, enforces max 5 attempts, sets `emailVerified = true` (`10/10m` limit) |
| GET | `/api/invites/:token` | Public | Fetch masked invite metadata (`email`, `name`, `expiresAt`) |
| POST | `/api/invites/:token/accept` | Public | `{ password }` — validates token (`5/min` limit), creates account via BetterAuth, assigns invited role |

---

## User Profile, Activity, Stats & Export

| Method | Path | Auth | Body / Query | Description |
| --- | --- | --- | --- | --- |
| GET | `/api/profile` | Auth (`withAuth`) | — | Fetch user profile, 365-day heatmap, and completion metrics |
| PATCH | `/api/profile` | Auth (`withAuth`) | `{ name?, phone?, image?, bio?, college?, github?, linkedin?, portfolio? }` | Update profile and contact details |
| GET | `/api/activity` | Auth (`withAuth`) | `?scope=me&limit=30` | Fetch recent user activity stream |
| GET | `/api/dashboard/stats` | Auth (`withAuth`) | `?userId=me` | Completion totals by difficulty, trend timeseries, 365-day heatmap, recent activity |
| GET | `/api/stats` | Public | — | Platform aggregate public counters for landing/marketing pages |
| GET | `/api/search` | Auth (`withAuth`) | `?q=query&kind=...` | Cross-entity search across problems, topics, cheatsheets, and questions |
| GET | `/api/export` | Auth (`withAuth`) | — | Downloads `bigo-export.json` attachment containing user's `topics`, `cheatsheets`, and `activities` |

---

## Groups (Subjects & Advanced Topics)

| Method | Path | Auth | Body / Query | Description |
| --- | --- | --- | --- | --- |
| GET | `/api/groups` | Auth (`withAuth`) | `?kind=subject\|advanced` | List groups sorted by `order` |
| POST | `/api/groups` | Admin (`withRole`) | `{ name, kind, slug?, body?, description?, order? }` | Create group |
| GET | `/api/groups/:id` | Auth (`withAuth`) | — | Fetch single group details |
| PATCH, PUT | `/api/groups/:id` | Admin (`withRole`) | `{ name?, slug?, body?, description?, order? }` | Update group |
| DELETE | `/api/groups/:id` | Admin (`withRole`) | `?force=true` | Delete group |

---

## Topics (Concept Notes)

| Method | Path | Auth | Body / Query | Description |
| --- | --- | --- | --- | --- |
| GET | `/api/topics` | Auth (`withAuth`) | `?groupId=...&userId=me` | List topics in a group |
| POST | `/api/topics` | Auth (`withAuth`) | `{ groupId, title, body?, tags? }` | Create topic |
| GET | `/api/topics/:id` | Auth (`withAuth`) | — | Get single topic |
| PUT, PATCH | `/api/topics/:id` | Admin (`withRole`) | `{ title?, body?, tags?, groupId? }` | Update topic |
| DELETE | `/api/topics/:id` | Admin (`withRole`) | — | Delete topic |

---

## Problems, Revision & AI Notes

| Method | Path | Auth | Body / Query | Description |
| --- | --- | --- | --- | --- |
| GET | `/api/problems` | Auth (`withAuth`) | `?kind=pattern\|nonstandard\|cp&...` | List user-tracked problems |
| POST | `/api/problems` | Auth (`withAuth`) | Discriminator payload | Create trackable problem |
| GET | `/api/problems/:id` | Auth (`withAuth`) | — | Get problem detail |
| PATCH | `/api/problems/:id` | Auth (`withAuth`) | Partial fields | Update problem |
| DELETE | `/api/problems/:id` | Auth (`withAuth`) | — | Delete problem |
| PATCH | `/api/problems/:id/completion` | Auth (`withAuth`) | `{ completed: boolean }` | Toggle problem completion |
| GET, POST | `/api/problems/progress` | Auth (`withAuth`) | `GET ?userId=...` / `POST` progress payload | Read or upsert `UserProgress` state |
| GET, PUT | `/api/problems/notes` | Auth (`withAuth`) | `?problemId=...` / `{ problemId, userNotes }` | Read or save per-problem Markdown notes |
| POST | `/api/problems/revision` | Auth (`withAuth`) | `{ problemId, revision?, action?: "toggle" \| "mark_revised" \| "set", confidence?: "struggled" \| "good" \| "mastered", clearBookmark? }` | Bookmark for revision or log spaced review (intervals: `struggled`=2d, `good`=7d, `mastered`=30d) |
| GET | `/api/problems/revision` | Auth (`withAuth`) | `?detailed=true` | List active revision problem IDs (or full SRS metadata when `detailed=true`) |
| POST | `/api/problems/ai-notes` | Auth (`withAuth`) + Pro/Admin | `{ problemId, problemTitle, patternTitle?, difficulty?, existingNotes?, language? }` | Generate structured Markdown revision notes (`NVIDIA NIM` → `Groq` → `Hugging Face` → deterministic). Requires active Pro entitlement or admin (`403` otherwise) |

---

## Interview Flashcards & Cheat Sheets

| Method | Path | Auth | Body / Query | Description |
| --- | --- | --- | --- | --- |
| GET | `/api/questions` | Auth (`withAuth`) | `?subjectId=...&scope=all\|curated\|mine\|bookmarked\|due&difficulty=...&company=...&tag=...&q=...` | List flashcards merged with `UserQuestionProgress` overlay |
| POST | `/api/questions` | Auth (`withAuth`) | `{ subjectId, question, answer?, difficulty?, keyPoints?, companyTags?, tags?, isSystem? }` | Create flashcard (`isSystem: true` honored for admins) |
| GET | `/api/questions/:id` | Auth (`withAuth`) | — | Get single flashcard |
| PATCH | `/api/questions/:id` | Auth (`withAuth`) | Partial flashcard fields | Update flashcard (author or admin) |
| DELETE | `/api/questions/:id` | Auth (`withAuth`) | — | Delete flashcard (author or admin) |
| POST | `/api/questions/:id/progress` | Auth (`withAuth`) | `{ status?, confidence?, bookmarked?, userNotes? }` | Log Leitner review (`1`=1d, `2`=3d, `3`=7d, `4`=21d; `mastered`=30d) |
| GET | `/api/questions/stats` | Auth (`withAuth`) | — | Aggregated overall and per-subject flashcard mastery counts |
| GET | `/api/cheatsheets` | Auth (`withAuth`) | `?subjectId=...` | List user cheat sheets |
| POST | `/api/cheatsheets` | Auth (`withAuth`) | `{ subjectId?, title, slug, body?, tags? }` | Create cheat sheet (admin-only per route check) |
| GET | `/api/cheatsheets/:id` | Auth (`withAuth`) | — | Get single cheat sheet |
| PATCH | `/api/cheatsheets/:id` | Auth (`withAuth`) | `{ title?, slug?, body?, tags? }` | Update cheat sheet (admin-only) |
| DELETE | `/api/cheatsheets/:id` | Auth (`withAuth`) | — | Delete cheat sheet (admin-only) |

---

## Online Assessment (OA) Simulator

> Note: The `/api/oa/**` handlers verify `auth.api.getSession()` directly rather than routing through `withAuth()`.

| Method | Path | Auth | Body / Query | Description |
| --- | --- | --- | --- | --- |
| GET | `/api/oa/assessments` | Session | `?company=...&role=...` | List available company OA simulations and Pro lock status |
| GET | `/api/oa/assessments/:slug` | Optional Session | — | Assessment briefing, rules, starter code, visible testcases, active/latest attempt summary |
| POST | `/api/oa/assessments/:slug/start` | Session | `{ baselineSelfieUrl? }` | Create/resume `in_progress` `AssessmentSubmission` (enforces Pro gate for `isProOnly` packs) |
| POST | `/api/oa/execute` | Session | `{ problemId, language, code, testCases?, customInput?, patternTag?, starterCode? }` | Execute code via Piston → Judge0 → mock fallback (`12` req/min per `userId` limit) |
| POST | `/api/oa/assessments/:slug/submit` | Session | `{ submissionId?, solutions, timeSpentSeconds, tabSwitchCount, timeAwaySeconds, pasteCount, largePasteDetected, pasteAttemptsBlocked, keystrokesCount, cameraEnabled, micEnabled, faceAbsenceCount, multipleFacesCount, gazeDivertedCount, voiceInterruptionCount, telemetryTimeline }` | Execute visible + hidden testcases, compute cheating risk & verdict, generate AI/deterministic forensic narrative, persist submission |
| GET | `/api/oa/submissions/:submissionId` | Session | — | Fetch candidate's submission report (`problemResults`, `patternDiagnostic`, `integrity`) |

---

## Competitive Programming & Contests

| Method | Path | Auth | Body / Query | Description |
| --- | --- | --- | --- | --- |
| GET | `/api/cp/handles` | Auth (`withAuth`) | — | Fetch user's `UserCpProfile` |
| POST | `/api/cp/handles` | Auth (`withAuth`) | `{ platform, handle }` | Verify handle across CF/LC/CC/AC, ingest contest history, recalculate `compositeScore` |
| DELETE | `/api/cp/handles` | Auth (`withAuth`) | `{ platform }` | Unlink platform handle and clear rating history |
| GET | `/api/cp/performance` | Auth (`withAuth`) | `?userId=...` (admin only for other users) | Fetch chronological contest rating timeseries and profile metrics |
| GET | `/api/contests` | Public | `?status=UPCOMING\|RUNNING\|COMPLETED&platform=...&limit=50` | List indexed contests with CDN cache headers (`max-age=60, s-maxage=300`) |
| GET | `/api/contests/subscription` | Auth (`withAuth`) | — | Get user's contest email alert preferences |
| POST | `/api/contests/subscription` | Auth (`withAuth`) | `{ enabled?, platforms?, leadTimes?, weeklyDigest?, timezone?, action?: 'save'\|'test' }` | Save contest alert preferences or dispatch a rate-limited (`3/hr`) test alert |
| GET, POST | `/api/contests/unsubscribe` | Public | `?token=...&action=resubscribe` | One-click unsubscribe/resubscribe confirmation HTML (`GET`) or JSON (`POST`) |

---

## Monetization, Billing & Subscriptions (Cashfree)

| Method | Path | Auth | Body / Query | Description |
| --- | --- | --- | --- | --- |
| GET | `/api/pricing` | Public | — | Active plans (`pro_monthly`, `pro_annual`, `oa_pass`) from MongoDB with static fallbacks |
| POST | `/api/promo/validate` | Public | `{ code, plan, currency?: 'INR'\|'USD' }` | Validate promo code, compute discount & final price (`15` req/min IP limit) |
| GET | `/api/subscription` | Auth (`withAuth`) | — | Fetch authenticated user's entitlement summary (`plan`, `status`, `isPro`, AI credits) |
| POST | `/api/checkout` | Auth (`withAuth`) | `{ plan, currency?: 'INR'\|'USD', promoCode? }` | Create Cashfree hosted order (`oa_pass`) or subscription (`pro_monthly`, `pro_annual`), or mock session in dev |
| POST | `/api/checkout/verify-session` | Auth (`withAuth`) | `{ orderId? , subscriptionId?, plan? }` | Server-side verification against Cashfree Order/Subscription APIs and idempotent entitlement activation |
| GET | `/api/checkout/mock-confirm` | Session (Dev / `mock` provider only) | `?plan=...&userId=...&returnTo=...&promoCode=...` | Local/dev instant upgrade bypass (`404` in production unless `PAYMENT_PROVIDER=mock`) |
| POST | `/api/subscription/cancel` | Auth (`withAuth`) | — | Cancel active Cashfree recurring subscription while preserving entitlement through `currentPeriodEnd` |
| POST | `/api/webhooks/cashfree` | Public (HMAC Verified) | Cashfree webhook JSON | Verifies `x-webhook-signature` + `x-webhook-timestamp` (`CASHFREE_CLIENT_SECRET`), deduplicates raw payload via `ProcessedWebhookEvent`, activates/renews/cancels subscriptions |

---

## Admin & System Operations

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/users` | Admin (`withRole`) | List registered users with search/pagination |
| POST | `/api/admin/users` | Admin (redirect) | `307` redirect alias to `/api/admin/invites` |
| GET, PATCH, DELETE | `/api/admin/users/:id` | Admin (`withRole`) | Inspect user metrics, toggle `disabled`/name, or disable/hard-wipe (`?wipe=true`) |
| PATCH | `/api/admin/users/:id/role` | Admin (`withRole`) | `{ role: "admin" \| "user" }` — update role (guards against demoting last admin) |
| GET, POST | `/api/admin/invites` | Admin (`withRole`) | List invites or create/resend invite token & enqueue email |
| GET, POST | `/api/admin/taxonomies` | Admin (`withRole`) | List (`?kind=...`) or create taxonomy entries |
| PATCH, DELETE | `/api/admin/taxonomies/:id` | Admin (`withRole`) | Update or archive/delete taxonomy entry |
| GET | `/api/admin/activity` | Admin (`withRole`) | Global cross-user audit stream |
| GET | `/api/admin/content/:type` | Admin (`withRole`) | Unified admin content listing (`problems`, `topics`, `cheatsheets`, `questions`, etc.) |
| GET, POST | `/api/admin/content/topics` | Admin (`withRole`) | Filterable topic list (`?groupId=...&q=...`) or create topic |
| GET, POST, PATCH, DELETE | `/api/admin/content/non-standard` | Admin (`withRole`) | Manage non-standard problems with bucket/difficulty metrics |
| GET, POST | `/api/admin/content/patterns` | Admin (`withRole`) | List full curated `Pattern` catalog or create pattern |
| GET, PUT, DELETE | `/api/admin/content/patterns/:slug` | Admin (`withRole`) | Read, update, or delete single pattern |
| POST | `/api/admin/content/patterns/:slug/variations` | Admin (`withRole`) | Add variation to pattern |
| PUT, DELETE | `/api/admin/content/patterns/:slug/variations/:variationId` | Admin (`withRole`) | Update or delete variation |
| GET, POST, PUT, DELETE | `/api/admin/content/patterns/:slug/variations/:variationId/problems` | Admin (`withRole`) | CRUD curated problems within a variation |
| DELETE | `/api/admin/content/patterns/wipe` | Admin (`withRole`) | Wipe curated patterns collection |
| GET, POST | `/api/admin/assessments` | Admin (`withRole`) | List or create OA assessments |
| GET, PUT, DELETE | `/api/admin/assessments/:id` | Admin (`withRole`) | Fetch (including hidden testcases), update, or delete assessment |
| GET | `/api/admin/proctoring` | Admin (`withRole`) | List OA submissions filtered by `?verdict=...&minRisk=...&search=...` + verdict counters |
| GET, PATCH | `/api/admin/proctoring/:id` | Admin (`withRole`) | Fetch full proctoring submission timeline or adjudicate verdict/risk/notes |
| GET, POST | `/api/admin/system/runner` | Admin (`withRole`) | Inspect Docker Piston/Mongo/Redis health & execution aggregates (`GET`) or test/manage runner (`POST`) |
| GET, POST | `/api/admin/billing` | Admin (`withRole`) | Revenue KPIs (MRR, ARR, promo usage, 6-month chart) (`GET`) or manual Pro/OA grant/revoke (`POST`) |
| GET, PUT | `/api/admin/pricing` | Admin (`withRole`) | Read or upsert dynamic `PricingPlan` INR/USD configuration |
| GET, POST | `/api/admin/promos` | Admin (`withRole`) | List or create `PromoCode` rules |
| PUT, DELETE | `/api/admin/promos/:id` | Admin (`withRole`) | Update or delete promo code |
| GET | `/api/admin/feedback` | Admin (`withRole`) | Filterable feedback & bug queue |
| PATCH, DELETE | `/api/admin/feedback/:id` | Admin (`withRole`) | Update feedback moderation status/notes or delete item |
| POST | `/api/upload` | Admin (`withRole`) | Admin-only image upload (magic-byte verified PNG/JPEG/WebP/GIF, max 2MB) saved under `public/uploads/` (`10/min` limit) |
| GET | `/api/metrics` | Admin (`withRole`) | System/DB telemetry JSON or Prometheus text (`?format=prometheus` or `Accept: text/plain`) |

> Note: `/admin/settings` (`app/(admin)/admin/settings/page.tsx`) is currently a client UI preview holding local component state without a `/api/admin/settings` backend endpoint.

---

## Background Workers & Cron Jobs

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET, POST | `/api/cron/contests-sync` | `Bearer $CRON_SECRET` (fail-closed in prod) | Daily sync of upcoming contests across Codeforces, LeetCode, CodeChef, AtCoder (Vercel Cron) |
| GET, POST | `/api/cron/contest-alerts` | `Bearer $CRON_SECRET` | Evaluates 24h / 2h / 30m windows and enqueues alert emails (GitHub Actions every 15m) |
| GET, POST | `/api/cron/user-contests-sync` | `Bearer $CRON_SECRET` | Syncs linked `UserCpProfile` ratings and `UserContestHistory` records (Vercel Cron) |
| GET, POST | `/api/cron/revision-alerts` | `Bearer $CRON_SECRET` | Weekly Sunday revision digest (`0 18 * * 0` UTC); enqueues `WeeklyRevisionDigestEmail` via QStash |
| POST | `/api/workers/email` | QStash Signature (`upstash-signature`, fail-closed in prod) | Verifies signature via `@upstash/qstash` `Receiver` and dispatches React Email templates via Resend |

---

## Feedback & Discovery (GEO / SEO)

| Method | Path | Auth | Body / Query | Description |
| --- | --- | --- | --- | --- |
| POST | `/api/feedback` | Optional Session | `{ type, title, description, category?, severity?, email?, name?, pageUrl? }` | Submit bug/feedback (`5` per 24h enforced across Upstash Redis + MongoDB fallback) |
| GET | `/api/feedback` | Session (if queried) | `?scope=...` | Fetch user's own feedback history |
| GET | `/llms.txt` | Public | — | Curated Markdown site & curriculum summary for AI search crawlers |
| GET | `/llms-full.txt` | Public | — | Extended Markdown knowledge base export cached via ISR (`revalidate = 3600`) |
| GET | `/sitemap.xml` | Public | — | Dynamic XML sitemap generated by `app/sitemap.ts` |
| GET | `/robots.txt` | Public | — | Crawler rules generated by `app/robots.ts` |
