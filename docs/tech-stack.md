# Technology Stack & System Architecture Specification — BigO

> Ground-truth dependency versions and subsystem inventory verified against [`package.json`](../package.json) and active source modules.

---

## 1. Architectural Landscape & Stack Overview

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                     BIGO TECHNOLOGY TOPOLOGY                                     │
├──────────────────────────────┬──────────────────────────────┬────────────────────────────────────┤
│   Client & Presentation      │   API & Compute Layer        │   Neural, CV & AI Inference        │
│   - Next.js 16.3.0 (React 19)│   - Vercel Node Handlers     │   - TensorFlow.js 4.22.0           │
│   - TypeScript ^5 (Strict)   │   - Edge proxy.ts            │   - BlazeFace + COCO-SSD           │
│   - Tailwind CSS v4          │   - Next.js after() async    │   - Web Audio API (256-pt FFT/RMS) │
│   - TanStack Query ^5.101.4  │   - Upstash QStash Queue     │   - NVIDIA NIM / Groq / HF         │
│   - Monaco Editor & Recharts │   - Docker Piston & Judge0   │   - Deterministic Fallbacks        │
├──────────────────────────────┼──────────────────────────────┼────────────────────────────────────┤
│   Data & Persistence         │   Security & Identity        │   Monetization & Observability     │
│   - MongoDB + Mongoose 9.9.1 │   - BetterAuth ^1.6.26       │   - Cashfree Orders & Subscriptions│
│   - L1 Map + L2 Upstash Redis│   - 6-Digit Email OTP + OAuth│   - Dynamic PricingPlan & PromoCode│
│   - CDN Headers (/api/contests)  - Fixed-Window Redis Limits│   - OpenTelemetry + /api/metrics   │
│   - Cloudflare R2 helper     │   - rehype-sanitize XSS Guard│   - GA4, PostHog & Cookie Notice   │
└──────────────────────────────┴──────────────────────────────┴────────────────────────────────────┘
```

---

## 2. Technology Selection Matrix

| Layer / Domain | Technology | Package Version (`package.json`) | Architectural Role |
| --- | --- | --- | --- |
| **Core Framework** | Next.js App Router | `16.3.0` | SSR, RSC layouts (`app/(app)/layout.tsx`), route handlers (`82` under `app/api/`), `after()` post-response tasks |
| **UI Library** | React / React DOM | `19.2.8` | Server & Client Components, Suspense streaming |
| **Language** | TypeScript | `^5` | End-to-end strict typing across routes, models, proctoring, and runner harnesses |
| **Styling & Design** | Tailwind CSS + PostCSS | `^4` | Utility CSS, design tokens, dark/light theme variables (`next-themes ^0.4.6`) |
| **UI Primitives** | Base UI + shadcn | `@base-ui/react ^1.7.0`, `shadcn ^4.21.0` | Accessible primitives (`Button` `loading` + `loadingText`, dialogs, drawers, tabs, badges) |
| **Motion & Scroll** | Framer Motion / Motion / Lenis | `framer-motion ^13.1.0`, `motion ^13.4.6`, `lenis ^1.3.26` | Landing animations, auth parallax cards, smooth scroll |
| **Client State & Cache** | TanStack Query + Sync Persister | `^5.101.4` | Centralized `queryOptions()` (`lib/queries/*`), `queryKeys` (`lib/query-keys.ts`), localStorage persistence |
| **Code Editor** | Monaco Editor | `@monaco-editor/react ^4.7.0` | In-browser coding IDE for OA simulator (`C++`, `Python`, `Java`) |
| **Markdown Authoring** | React MD Editor | `@uiw/react-md-editor ^4.1.1` | Markdown authoring & live preview |
| **Markdown Rendering** | React Markdown + GFM + Sanitize + Shiki + Mermaid | `react-markdown ^10.1.0`, `remark-gfm ^4.0.1`, `rehype-sanitize ^6.0.0`, `shiki ^4.4.2`, `mermaid ^11.17.0` | Sanitized reading (`ReaderLayout`), syntax highlighting, multi-language solution tabs |
| **Charts** | Recharts | `^3.10.1` | Admin revenue charts, difficulty distributions, activity trends, CP rating history |
| **Forms & Validation** | React Hook Form + Zod | `react-hook-form ^7.85.0`, `zod ^4.4.3` | Runtime payload validation and client form schemas (`lib/zod/index.ts`) |
| **Authentication** | BetterAuth | `^1.6.26` | Email/password, Google/GitHub OAuth, 6-digit OTP flow, RBAC (`user`/`admin`), 60s session cache |
| **Database & ODM** | MongoDB Driver + Mongoose | `mongodb ^7.5.0`, `mongoose ^9.9.1` | `25` models (`Problem` & `Group` discriminators, compound & TTL indexes); pool `maxPoolSize: 10`, `minPoolSize: 2` |
| **Cache & Rate Limiting** | Upstash Redis | `@upstash/redis ^1.38.2` | L2 cache (`lib/cache.ts`) and fixed-window `INCR` + `PEXPIRE` limits (`proxy.ts`, `lib/rate-limit.ts`) |
| **Task Queue & Crons** | Upstash QStash | `@upstash/qstash ^2.11.3` | Async email queue (`lib/qstash.ts`, `/api/workers/email`) with `upstash-signature` verification |
| **Client-Side Vision AI** | TensorFlow.js | `@tensorflow/tfjs ^4.22.0`, `@tensorflow-models/blazeface ^0.1.0`, `@tensorflow-models/coco-ssd ^2.2.3` | Client-side 180ms BlazeFace gaze/face loop + 450ms COCO-SSD object detection (`returnTensors: false`) + optical fallback |
| **Audio Analysis** | Web Audio API | Native Browser API | `256`-point FFT RMS volume metering (`lib/proctor/audio/acoustic-analyzer.ts`) |
| **Evidence Storage Helper** | Cloudflare R2 (SigV4) | Native `node:crypto` (`lib/proctor/storage.ts`) | AWS SigV4 `PUT` upload helper (`CLOUDFLARE_R2_*`); live exam UI currently stays local in browser |
| **Code Execution Engine** | Docker Piston / Judge0 | `docker-compose.runner.yml`, `lib/runner/judge0.ts` | Isolated execution with heuristic mock fallback (`lib/runner/mock-fallback.ts`) |
| **AI Providers** | NVIDIA NIM, Groq, Hugging Face | Native `fetch` (`lib/ai/revision-notes.ts`, `lib/proctor/llm-client.ts`) | Multi-tier failover for AI revision notes and post-OA forensic summaries |
| **Payments** | Cashfree PG & Subscriptions | `lib/payments/{cashfree,mock,fulfillment}.ts` | Hosted Web Checkout SDK v3 (`INR`/`USD`), HMAC webhooks (`/api/webhooks/cashfree`), `ProcessedWebhookEvent`, cancel API |
| **Transactional Email** | Resend + React Email | `resend ^6.18.1`, `@react-email/components ^1.0.12` | Invites, OTP verification, welcome emails, payment receipts, contest alerts, weekly revision digests |
| **Observability** | OpenTelemetry + Prometheus | `@opentelemetry/api ^1.9.1`, `@opentelemetry/sdk-node ^0.221.0` | Tracing (`instrumentation.ts`), metrics (`lib/telemetry/metrics.ts`), `/api/metrics` Prometheus text output |
| **Analytics & Cookies** | GA4 + PostHog + Consent Banner | `AnalyticsProvider.tsx`, `CookieConsentBanner.tsx` | Loads GA4/PostHog when `NEXT_PUBLIC_GA_ID`/`NEXT_PUBLIC_POSTHOG_KEY` are set; persists notice state in `localStorage` |
| **Testing** | Vitest + Testing Library + JSDOM | `vitest ^4.1.11`, `@testing-library/react ^16.3.3`, `jsdom ^30.0.1` | `10` test files (`40` passing specs) across unit, integration, and component layers |

---

## 3. Core Subsystem Notes

### 3.1 App Router Layout & Auth UX
- `(app)/layout.tsx`: Server Component validating session, `emailVerified`, and `!disabled` before sending HTML.
- `(auth)/*`: Uses `GoogleAuthButton` and `AuthSubmitButton` (`components/auth/AuthButtons.tsx`) plus `Button` (`loading` / `loadingText`) to prevent duplicate submissions across Sign In, Sign Up, Invite Acceptance, and Verify Email flows.

### 3.2 Markdown, Code & Flashcards
- `components/markdown/View.tsx`: Sanitizes Markdown with `rehype-sanitize` and groups consecutive `cpp`/`java`/`python` code blocks into interactive language tabs.
- `components/interview/FlashcardDeck.tsx`: 3D card deck (`Space`, `1–4`, arrows) backed by `UserQuestionProgress` Leitner intervals (`1d`, `3d`, `7d`, `21d`).
- `components/reader/ReaderLayout.tsx`: Long-form reading layout with scrollspy outline for `/subjects` and `/cheatsheets`.

### 3.3 GEO & Discovery
- `/llms.txt`, `/llms-full.txt` (`revalidate = 3600`), `/sitemap.xml`, and `/robots.txt` expose curriculum documentation while blocking bots from `/admin`, `/api/`, `/dashboard`, `/oa/*/test`, and `/oa/*/report`.
