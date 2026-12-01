# BigO — Monetization Strategy & Feature Specification

> **Document Status:** Phases 1–3 Live on Cashfree + Mock Dev Adapter · Phase 4 (B2B Campus) Future Roadmap  
> **Primary Modules:** `lib/payments/*`, `lib/entitlements.ts`, `models/{subscription,pricingPlan,promoCode,processedWebhookEvent}.ts`

---

## 1. Executive Summary & Market Mechanics

Engineering candidates preparing for campus placements and off-campus technical interviews value:
1. **Eliminating test-day surprises** via timed corporate OA simulations with hidden test cases and proctoring constraints.
2. **Faster debugging & revision loops** via in-browser code execution, failure verdicts (`TLE`, `WA`, `partial`), and AI-structured revision notes.
3. **Structured high-signal curricula** covering `19` core DSA patterns (`878` problems), `100` non-standard problems, and CS core flashcards.

BigO uses a **Freemium + Subscription + 75-Day OA Season Pass** model powered by **Cashfree Payments** (INR and USD).

---

## 2. Product Tier Structure & Entitlement Matrix

Static default plan definitions live in [`lib/payments/types.ts`](../lib/payments/types.ts) and can be dynamically overridden in MongoDB via [`models/pricingPlan.ts`](../models/pricingPlan.ts) and `/admin/billing/pricing`:

```mermaid
flowchart TD
    subgraph Free ["Free Tier"]
        F1["19 Core DSA Patterns (878 Problems)"]
        F2["100 Non-Standard Problems & CP Radar"]
        F3["Core CS Notes, Cheat Sheets & Flashcards"]
        F4["1 Free Diagnostic OA Pack + 10 Default AI Credits"]
    end

    subgraph Pro ["BigO Pro (₹1,199/$14 mo or ₹7,499/$89 yr)"]
        P1["Unlimited Pro Company OA Packs"]
        P2["AI Revision Notes Engine (NVIDIA NIM -> Groq -> HF)"]
        P3["In-Browser Monaco Code Execution Sandbox"]
        P4["All System Design & Advanced CS Tracks"]
        P5["100 / 1,500 AI Credits per Cycle"]
    end

    subgraph Pass ["OA Season Pass (₹3,299/$39 One-Time / 75 Days)"]
        O1["Full Pro Access for 75 Days"]
        O2["No Recurring Auto-Charge"]
        O3["250 AI Credits + Target Company OA Packs"]
    end

    subgraph B2B ["BigO Campus (Future Phase 4 Roadmap)"]
        C1["Institutional Seat Provisioning (Reserved enum: 'campus')"]
        C2["TPO Cohort Readiness Analytics (Planned)"]
    end

    Free --> Pro
    Free --> Pass
    Free -.-> B2B
```

### Default Plan Comparison (`lib/payments/types.ts` + `lib/entitlements.ts`)

| Plan / Capability | Free (`plan: 'free'`) | Pro Monthly (`pro_monthly`) | Pro Annual (`pro_annual`) | OA Season Pass (`oa_pass`) |
| --- | :---: | :---: | :---: | :---: |
| **Default INR / USD Price** | ₹0 / $0 | ₹1,199 / $14 (`month`) | ₹7,499 / $89 (`year`) | ₹3,299 / $39 (`75_days`, one-time) |
| **Billing Mode** | N/A | Recurring Subscription | Recurring Subscription | One-Time Order |
| **Default AI Notes Quota** | `10` credits (`Subscription` default) | `100` credits | `1,500` credits | `250` credits |
| **DSA Patterns, CS Notes & Contests** | Full Access | Full Access | Full Access | Full Access |
| **Universal Diagnostic OA** | Included (`isProOnly: false`) | Included | Included | Included |
| **Pro Company OAs** (`isProOnly: true`) | Locked | Unlimited | Unlimited | Unlimited (75d) |
| **AI Revision Notes (`/api/problems/ai-notes`)** | Gated (`403 UPGRADE_REQUIRED`) | Included | Included | Included |

---

## 3. Implemented Monetization Features

### 3.1 Timed Company OA Simulator (`/oa`)
- `6` seeded timed company assessments (`free-universal-diagnostic-oa`, Amazon SDE-1, Google SWE, Uber L3, Microsoft SDE, Atlassian Backend) managed via `/admin/content/assessments`.
- Monaco Editor (C++, Python, Java), HTML5 fullscreen prompts, visibility/tab-blur tracking, clipboard blocking, and client-side BlazeFace/COCO-SSD/FFT proctoring (`ProctorCameraPip.tsx`).
- Post-exam reports at `/oa/[slug]/report/[submissionId]` with pass/fail ratios, pattern diagnostics (`mastered`, `needs_practice`, `failed`), percentile score, cheating risk %, and AI/deterministic forensic narrative.

### 3.2 Pro-Gated AI Revision Notes (`POST /api/problems/ai-notes`)
- Enforces `getUserEntitlement(userId)` (`isPro` or `admin`), rejecting free accounts with HTTP `403`.
- Decrements `aiCreditsUsed` against `aiCreditsQuota` directly on `Subscription` (`models/subscription.ts`).
- Failover chain across **NVIDIA NIM** → **Groq** → **Hugging Face** → deterministic template generating Approach, C++/Java/Python code blocks, Edge Cases, and Big-O complexity.

### 3.3 Dynamic Pricing & Promo Code Engine
- **Dynamic Plans (`models/pricingPlan.ts`)**: Admin updates at `/admin/billing/pricing` (`PUT /api/admin/pricing`) update INR/USD prices, badges, feature lists, and `aiCredits` without code redeployment via `getDynamicPlans()`.
- **Promo Engine (`models/promoCode.ts`)**: `POST /api/promo/validate` (`15` req/min IP limit) validates percentage or flat discounts, expirations, plan applicability, and `maxRedemptions`. `PromoCode.redemptionCount` is incremented atomically in `lib/payments/fulfillment.ts` upon actual plan activation.

### 3.4 Sandboxed Code Runner (`lib/runner/`)
- Local Docker Piston (`docker-compose.runner.yml`) → Judge0 (`JUDGE0_API_URL` / RapidAPI) → deterministic heuristic fallback (`mock-fallback.ts`).
- Rate-limited to `12` runs/min per user on `POST /api/oa/execute` using fixed-window Upstash Redis counters (`lib/rate-limit.ts`).

### 3.5 B2B Campus Status (Future Roadmap)
- `models/subscription.ts` and `lib/entitlements.ts` include `'campus'` in `PlanType` and paid entitlement checks.
- Multi-tenant institutional portals (`Organization`, TPO cohorts, dedicated campus portals) are **not currently active** in the codebase and remain scoped for future Phase 4 expansion.

---

## 4. Technical Architecture & Cashfree Integration

### 4.1 Implemented Data Models
- **`Subscription` (`models/subscription.ts`)**: `userId` (unique), `plan` (`'free' | 'pro_monthly' | 'pro_annual' | 'oa_pass' | 'campus'`), `status` (`'active' | 'canceled' | 'past_due' | 'expired' | 'trialing'`), `provider` (`'cashfree' | 'mock' | 'manual'`), `customerId`, `subscriptionId`, `currentPeriodStart`, `currentPeriodEnd`, `cancelAtPeriodEnd`, `aiCreditsQuota`, `aiCreditsUsed`, `metadata`.
- **`ProcessedWebhookEvent` (`models/processedWebhookEvent.ts`)**: Stores SHA-256 raw-body digests (`eventId` unique) with a 90-day TTL for Cashfree webhook replay deduplication.
- **`Assessment` & `AssessmentSubmission` (`models/assessment.ts`, `models/assessmentSubmission.ts`)**: Store company OA templates, hidden test cases, `problemResults`, `patternDiagnostic`, telemetry counters, and `cheatingRiskPercentage` / `integrityVerdict`.

### 4.2 Cashfree Payment & Webhook Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Frontend as /pricing Page
    participant API as POST /api/checkout
    participant Verify as POST /api/checkout/verify-session
    participant Cashfree as Cashfree PG / Subscriptions API
    participant Webhook as POST /api/webhooks/cashfree
    participant DB as MongoDB (Subscription & ProcessedWebhookEvent)

    User->>Frontend: Selects Plan (INR or USD) + Optional Promo Code
    Frontend->>API: POST /api/checkout { plan, currency, promoCode }
    API->>Cashfree: Create /orders (oa_pass) or /subscriptions (pro_monthly/annual)
    Cashfree-->>API: payment_session_id or subscription_session_id
    API-->>Frontend: Returns session ID + gateway mode
    User->>Cashfree: Completes payment via Cashfree JS SDK v3
    Cashfree-->>Frontend: Redirects to /pricing return URL with orderId / subscriptionId
    Frontend->>Verify: POST /api/checkout/verify-session
    Verify->>Cashfree: Server GET /orders/:id or /subscriptions/:id
    Verify->>DB: activateSubscription() & increment PromoCode.redemptionCount
    Cashfree->>Webhook: Async webhook (PAYMENT_SUCCESS_WEBHOOK / SUBSCRIPTION_*)
    Webhook->>Webhook: Verify HMAC-SHA256 & 10-min timestamp + deduplicate SHA-256 body
    Webhook->>DB: Idempotent Subscription update / renewal / cancel-at-period-end
```

- **Cancellation Flow (`POST /api/subscription/cancel`)**: Calls Cashfree's manage-subscription cancellation endpoint and sets `cancelAtPeriodEnd: true` while preserving `isPro` entitlement until `currentPeriodEnd`.
- **Multi-Currency Pricing**: INR and USD amounts are configured explicitly per plan (no automatic FX conversion).

### 4.3 Entitlement Enforcement (`lib/entitlements.ts`)

```ts
export async function getUserEntitlement(userId: string): Promise<UserEntitlement> {
  // Resolves Subscription by ObjectId/string userId
  const isExpired = sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd) < new Date() : false;
  const isPaidPlan = ['pro_monthly', 'pro_annual', 'oa_pass', 'campus'].includes(sub.plan);
  const isStatusEntitled =
    sub.status === 'active' || (sub.status === 'canceled' && sub.cancelAtPeriodEnd);
  const isPro = isPaidPlan && isStatusEntitled && !isExpired;
  // Also resolves isAdmin from user.role === 'admin'
}

export async function requirePro(userId: string): Promise<UserEntitlement> {
  const entitlement = await getUserEntitlement(userId);
  if (!entitlement.isPro) throw { status: 403, code: 'UPGRADE_REQUIRED', ... };
  return entitlement;
}
```

---

## 5. Implementation Status Roadmap

- **Phase 1 — Billing Foundation (Live)**: `Subscription`, `PricingPlan`, `PromoCode`, `ProcessedWebhookEvent`, Cashfree order & subscription checkout, HMAC webhooks, cancellation API, `/api/checkout/mock-confirm` dev simulator.
- **Phase 2 — Company OA Simulator & Proctoring (Live)**: Timed Monaco exam room, client-side BlazeFace/COCO-SSD/FFT proctoring, hidden test suite grading, diagnostic scorecards, and `/admin/proctoring` adjudication.
- **Phase 3 — Code Runner & Admin Billing (Live)**: Docker Piston / Judge0 runner chain, `/admin/billing` MRR/ARR & 6-month revenue charts, manual grant/revoke controls, and dynamic INR/USD plan management.
- **Phase 4 — B2B Campus (Planned)**: Dedicated institutional multi-tenancy and TPO batch analytics remain future roadmap items.
