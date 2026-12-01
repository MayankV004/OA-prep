# Production Deployment Guide

This guide covers deploying BigO to Vercel with MongoDB Atlas, Upstash Redis, Upstash QStash, Resend, Cashfree, optional Cloudflare R2, GitHub Actions Crons, and containerized code runners.

## 1. Production Infrastructure

### MongoDB Atlas
1. Provision a MongoDB Atlas cluster and database user (`MONGODB_DB` defaults to `placementdeck`).
2. Configure network access (Vercel IP ranges or strong credentials with `0.0.0.0/0`).
3. Set `MONGODB_URI` (note `lib/db.ts` uses `maxPoolSize: 10`, `minPoolSize: 2`).

### Upstash Redis (Caching & Fixed-Window Rate Limiting)
1. Provision a Redis database at [console.upstash.com](https://console.upstash.com).
2. Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. *(Without Redis, rate limiting and L2 caching degrade gracefully).*

### Upstash QStash (Async Email Worker Queue)
1. Enable QStash in Upstash Console.
2. Set `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, and `QSTASH_NEXT_SIGNING_KEY`. *(Production `/api/workers/email` fails closed with `401` if `QSTASH_CURRENT_SIGNING_KEY` is missing).*

### Cloudflare R2 (Optional Evidence Storage Helper)
If wiring snapshot uploads via `lib/proctor/storage.ts`:
1. Create an R2 bucket (default `oa-proctor-snapshots`) and S3-compatible read/write credentials.
2. Configure `CLOUDFLARE_R2_ACCOUNT_ID`, `CLOUDFLARE_R2_ACCESS_KEY_ID`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY`, `CLOUDFLARE_R2_BUCKET_NAME`, and `CLOUDFLARE_R2_PUBLIC_URL`.

### Cashfree (Orders, Subscriptions & Webhooks)
1. Obtain production credentials (`CASHFREE_CLIENT_ID`, `CASHFREE_CLIENT_SECRET`).
2. In the Cashfree Merchant Dashboard, point both **Payment Gateway** and **Subscription** webhooks to `https://<your-domain>/api/webhooks/cashfree` subscribed to:
   - `PAYMENT_SUCCESS_WEBHOOK`
   - `SUBSCRIPTION_AUTH_STATUS`
   - `SUBSCRIPTION_STATUS_CHANGED`
   - `SUBSCRIPTION_PAYMENT_SUCCESS`
   - `SUBSCRIPTION_PAYMENT_FAILED`
   - `SUBSCRIPTION_PAYMENT_CANCELLED`
3. Set `CASHFREE_ENVIRONMENT=production`, `CASHFREE_API_VERSION=2026-01-01`, `NEXT_PUBLIC_CASHFREE_ENVIRONMENT=production`, and `PAYMENT_PROVIDER=cashfree`.
   *(Note: `/api/checkout/mock-confirm` returns HTTP `404` when `NODE_ENV=production` unless `PAYMENT_PROVIDER=mock`).*

### Code Execution Runner (Piston / Judge0)
- **Option A — Self-Hosted Docker Piston**: Deploy `docker-compose.runner.yml` on an isolated Linux VM/VPS exposing port `2000`, and set `CODE_RUNNER_URL="https://<runner-host>"`. Review container isolation policies before exposing publicly.
- **Option B — Judge0 CE**: Set `JUDGE0_API_URL` (self-hosted) or `JUDGE0_RAPIDAPI_KEY` + `JUDGE0_RAPIDAPI_HOST`.

### Resend Email
1. Verify your sending domain (SPF/DKIM/DMARC).
2. Set `RESEND_API_KEY`, `EMAIL_FROM` (e.g. `BigO <no-reply@bigoprep.tech>`), and `EMAIL_REPLY_TO`.

### GitHub Actions & Vercel Cron Schedules
- **Vercel Crons (`vercel.json`)**:
  - `0 0 * * *` → `/api/cron/contests-sync`
  - `0 2 * * *` → `/api/cron/user-contests-sync`
  - `0 18 * * 0` → `/api/cron/revision-alerts`
- **GitHub Actions (`.github/workflows/contest-alerts-cron.yml`)**:
  - Add repository secrets `APP_URL` and `CRON_SECRET` so the `*/15 * * * *` workflow triggers `/api/cron/contest-alerts`.
  - Production `/api/cron/*` endpoints fail closed (`401`) if `CRON_SECRET` does not match `Authorization: Bearer $CRON_SECRET`.

---

## 2. Admin Promotion & Initial Seeding

Promote an existing user to admin:
```bash
MONGODB_URI="<prod-uri>" MONGODB_DB="placementdeck" npx tsx scripts/promote-admin.ts --email admin@example.com
```

Populate initial production datasets:
```bash
MONGODB_URI="<prod-uri>" MONGODB_DB="placementdeck" npm run seed:patterns
MONGODB_URI="<prod-uri>" MONGODB_DB="placementdeck" npm run seed:assessments
MONGODB_URI="<prod-uri>" MONGODB_DB="placementdeck" npm run seed:interview
MONGODB_URI="<prod-uri>" MONGODB_DB="placementdeck" npx tsx scripts/seed-advanced-topics.ts
```

---

## 3. Post-Deployment Smoke Checks

1. **Auth & OTP / Invites**: Verify sign-up + 6-digit OTP email delivery (`/verify-email`) and admin invite dispatch (`/admin/invites`).
2. **OA Sandbox**: Launch `/oa/free-universal-diagnostic-oa`, run sample code via `/api/oa/execute`, submit via `/api/oa/assessments/[slug]/submit`, and inspect the generated report.
3. **Cashfree Checkout**: Verify `/api/pricing`, `/api/promo/validate`, hosted session creation (`/api/checkout`), webhook signature handling (`/api/webhooks/cashfree`), and `/admin/billing`.
4. **Contests & Crons**: Confirm `/api/contests` returns synced contests and `/api/metrics` returns telemetry JSON/Prometheus text for admin sessions.
