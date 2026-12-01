# Local Development Setup

## 1. Prerequisites

- **Node.js**: v20 LTS or newer
- **Package Manager**: `npm` 10+
- **Docker & Docker Compose**: For optional local containerized Piston execution (`docker-compose.runner.yml`)
- **MongoDB**: MongoDB Atlas cluster or local MongoDB (`mongodb://localhost:27017`)
- **Resend Account**: For transactional email dispatch (optional in dev)
- **Upstash Account**: For Redis caching/rate limiting and QStash email jobs (optional in dev — falls back to in-memory cache, fail-open limits, and Next.js `after()`)
- **ngrok**: Required only when testing live Cashfree webhooks/return URLs locally

## 2. Setup Procedure

1. **Clone and install:**
   ```bash
   git clone https://github.com/MayankV004/OA-prep.git oa-prep
   cd oa-prep
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   Populate `.env.local` using Section 3 below (at minimum `MONGODB_URI`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`).

3. **Start the local code runner (optional):**
   ```bash
   docker compose -f docker-compose.runner.yml up -d
   ```
   *(If skipped, `lib/runner/judge0.ts` automatically falls back to Judge0 if configured or `lib/runner/mock-fallback.ts`).*

4. **Seed database content:**
   ```bash
   npm run seed:patterns        # 19 patterns, 172 variations, 878 problems
   npm run seed:assessments     # 6 company OA packs
   npm run seed:interview       # 18 curated CS interview flashcards
   npx tsx scripts/seed-advanced-topics.ts
   # Optional after at least one user account exists:
   npm run seed:nonstandard     # 100 non-standard problems across 9 categories
   ```

5. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

6. **Run with ngrok tunnel (Cashfree local webhook testing):**
   ```bash
   ngrok config add-authtoken <your-ngrok-token>
   npm run dev:tunnel
   ```
   `scripts/dev-tunnel.sh` discovers the ngrok HTTPS URL, injects it into `NEXT_PUBLIC_APP_URL` / `BETTER_AUTH_URL`, and prints the webhook endpoint for Cashfree sandbox setup. Override port with `PORT=3001 npm run dev:tunnel`.

## 3. Environment Variables

| Variable | Description | Required | Example / Default |
| --- | --- | --- | --- |
| `MONGODB_URI` | MongoDB connection string | Yes | `mongodb+srv://user:pass@cluster.mongodb.net` |
| `MONGODB_DB` | Database name | Yes | `placementdeck` |
| `BETTER_AUTH_SECRET` | Secret string for session signing (`>= 32` chars) | Yes | `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | BetterAuth base URL | Yes | `http://localhost:3000` |
| `NEXT_PUBLIC_APP_URL` | Canonical public URL | Yes | `http://localhost:3000` |
| `ADMIN_BOOTSTRAP_EMAIL` | Admin bootstrap email (`lib/config.ts`) | Optional | `admin@example.com` |
| `ADMIN_BOOTSTRAP_PASSWORD` | Admin bootstrap password | Optional | Strong random string |
| `INVITE_TOKEN_TTL_HOURS` | Invite token lifetime in hours | No | `168` |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth credentials | No | `""` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth credentials | No | `""` |
| `CODE_RUNNER_URL` | Local Docker Piston base URL | No | `http://localhost:2000` |
| `JUDGE0_RAPIDAPI_KEY` | RapidAPI key for Judge0 CE | No | `""` |
| `JUDGE0_RAPIDAPI_HOST` | RapidAPI Judge0 host | No | `judge0-ce.p.rapidapi.com` |
| `JUDGE0_API_URL` | Self-hosted Judge0 endpoint | No | `""` |
| `RESEND_API_KEY` | Resend API key | No (Dev) | `re_xxx` |
| `EMAIL_FROM` | Sender address | No | `BigO <no-reply@bigoprep.tech>` |
| `EMAIL_REPLY_TO` | Reply-to address | No | `BigO Support <support@bigoprep.tech>` |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL | No (Dev) | `https://xxx.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token | No (Dev) | `Axxx...` |
| `QSTASH_TOKEN` | Upstash QStash publish token | No (Dev) | `eyxxx...` |
| `QSTASH_CURRENT_SIGNING_KEY` | Current QStash webhook signing key | No (Dev) | `sig_xxx` |
| `QSTASH_NEXT_SIGNING_KEY` | Next QStash webhook signing key | No (Dev) | `sig_yyy` |
| `CRON_SECRET` | Bearer secret securing `/api/cron/*` | Required in prod | `cron_secret_key` |
| `CASHFREE_CLIENT_ID` | Cashfree App/Client ID | No (Dev) | `""` |
| `CASHFREE_CLIENT_SECRET` | Cashfree Secret Key (also signs webhooks) | No (Dev) | `""` |
| `CASHFREE_ENVIRONMENT` | Server Cashfree mode (`sandbox` \| `production`) | No | `sandbox` |
| `CASHFREE_API_VERSION` | Cashfree API version | No | `2026-01-01` |
| `CASHFREE_DEFAULT_CUSTOMER_PHONE` | Fallback 10-digit checkout phone | No | `""` |
| `NEXT_PUBLIC_CASHFREE_ENVIRONMENT` | Client Cashfree SDK mode (`sandbox` \| `production`) | No | `sandbox` |
| `PAYMENT_PROVIDER` | Billing adapter (`cashfree` \| `mock`) | No | `cashfree` (set `mock` to test without keys) |
| `CLOUDFLARE_R2_ACCOUNT_ID` | Cloudflare R2 Account ID (`lib/proctor/storage.ts`) | No | `""` |
| `CLOUDFLARE_R2_ACCESS_KEY_ID` | Cloudflare R2 Access Key ID | No | `""` |
| `CLOUDFLARE_R2_SECRET_ACCESS_KEY` | Cloudflare R2 Secret Access Key | No | `""` |
| `CLOUDFLARE_R2_BUCKET_NAME` | Cloudflare R2 bucket name | No | `oa-proctor-snapshots` |
| `CLOUDFLARE_R2_PUBLIC_URL` | Public CDN URL for R2 bucket | No | `""` |
| `NVIDIA_API_KEY` (or `NVIDIA_NIM_API_KEY`) | NVIDIA NIM API key (AI revision notes) | No | `nvapi-...` |
| `NVIDIA_MODEL` | NVIDIA model identifier | No | `nvidia/nemotron-3-ultra-550b-a55b` |
| `GROQ_API_KEY` | Groq API key (forensic analysis + AI notes) | No | `gsk_...` |
| `GROQ_MODEL` | Groq model override (AI notes) | No | `llama-3.3-70b-versatile` |
| `HUGGINGFACE_API_KEY` | Hugging Face API key | No | `hf_...` |
| `NEXT_PUBLIC_GA_ID` | Google Analytics 4 measurement ID (`AnalyticsProvider`) | No | `G-XXXXXXXXXX` |
| `NEXT_PUBLIC_POSTHOG_KEY` | PostHog project API key | No | `phc_xxx` |
| `NEXT_PUBLIC_POSTHOG_HOST` | PostHog host URL | No | `https://app.posthog.com` |
| `NEXT_PUBLIC_ALLOW_COPY_PASTE` | Allow editor paste inside OA test runner (`'true'` \| `'false'`) | No | `false` |
| `OTEL_SERVICE_NAME` / `OTEL_EXPORTER_OTLP_*` | OpenTelemetry service & exporter config (`instrumentation.ts`) | No | `oa-prep` |

## 4. Verification, Linting & Utility Scripts

```bash
npm run test             # Run Vitest suite (10 files, 40 specs)
npm run build            # Next.js production build
npx eslint .             # Run ESLint (`npm run lint` calls removed Next 16 `next lint`)
npx tsx scripts/promote-admin.ts --email user@example.com
```
