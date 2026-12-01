# Cashfree Payments Migration Plan & Implementation Record

> **Status:** Completed on `2026-10-27` (hardened on `2026-11-12` and `2026-11-13`). Stripe has been completely removed from application code, CI workflows, and dependencies.

## Decision

Replaced Stripe Checkout and webhook handlers with Cashfree Payment Gateway (`/orders`) and Subscriptions (`/subscriptions`) APIs using Cashfree's hosted Web Checkout SDK (`https://sdk.cashfree.com/js/v3/cashfree.js`), keeping all card/payment details off BigO servers.

- **One-time OA Season Pass (`oa_pass`)**: Cashfree PG Order → `payment_session_id` → hosted order checkout (`₹3,299` / `$39` default).
- **Recurring Pro (`pro_monthly`, `pro_annual`)**: Cashfree Subscription → `subscription_session_id` → hosted subscription checkout (`₹1,199` / `$14` monthly; `₹7,499` / `$89` annual).
- **Payment confirmation**: Client return parameters trigger `POST /api/checkout/verify-session`, which queries Cashfree server APIs (`GET /orders/:id` or `GET /subscriptions/:id`); webhooks at `POST /api/webhooks/cashfree` verify `x-webhook-signature` + `x-webhook-timestamp` (`10`-min replay window) and deduplicate raw payloads via `ProcessedWebhookEvent`.
- **Direct API client**: `lib/payments/cashfree.ts` uses native `fetch` and `node:crypto` targeting `CASHFREE_API_VERSION` (default `2026-01-01`).

## Pre-Migration Stripe Baseline (Resolved 2026-10-27)

Before migration, billing relied on a legacy `stripe.ts` adapter, `/api/webhooks/stripe` (without webhook payload deduplication), USD-only plan fields, Stripe `session_id` return URLs, and a Stripe customer portal flow. All of those components have been retired and replaced.

## Completed Implementation Architecture

1. **Configuration (`lib/config.ts`)**: Uses `CASHFREE_CLIENT_ID`, `CASHFREE_CLIENT_SECRET`, `CASHFREE_ENVIRONMENT`, `CASHFREE_API_VERSION`, `CASHFREE_DEFAULT_CUSTOMER_PHONE`, `NEXT_PUBLIC_CASHFREE_ENVIRONMENT`, and `PAYMENT_PROVIDER` (`cashfree` | `mock`).
2. **Pricing & Currencies (`models/pricingPlan.ts`, `lib/payments/pricingService.ts`)**: Stores explicit `priceInr` and `priceUsd` per plan; `/api/promo/validate` and `/api/checkout` calculate discounts in the selected currency.
3. **Gateway & Mock Adapters (`lib/payments/{cashfree,mock,index,fulfillment}.ts`)**:
   - Supports Cashfree order creation, recurring subscription creation (with upfront `authorization_amount`), retrieval, and cancellation (`/api/subscription/cancel`).
   - Preserves `mockPaymentAdapter` + `GET /api/checkout/mock-confirm` exclusively for local dev / explicit `PAYMENT_PROVIDER=mock` testing.
   - Sanitizes `plan_name`, `order_note`, and `plan_note` strings to satisfy Cashfree validation constraints.
4. **Webhooks & Entitlements (`app/api/webhooks/cashfree/route.ts`, `models/processedWebhookEvent.ts`)**:
   - Handles `PAYMENT_SUCCESS_WEBHOOK`, `SUBSCRIPTION_AUTH_STATUS`, `SUBSCRIPTION_STATUS_CHANGED`, `SUBSCRIPTION_PAYMENT_SUCCESS`, `SUBSCRIPTION_PAYMENT_FAILED`, and `SUBSCRIPTION_PAYMENT_CANCELLED`.
   - Increments `PromoCode.redemptionCount` only when activation actually occurs; preserves `isPro` entitlement through `currentPeriodEnd` when canceled.
5. **Testing (`tests/unit/cashfree.test.ts`)**: Verified with 4 automated unit tests covering HMAC signature verification, tamper rejection, one-time & recurring session creation, and webhook replay timestamp checks.

## Operational Prerequisites for Production Merchant Activation

- Provision live Cashfree PG and Subscription credentials and enable required payment methods + international currencies (e.g. `USD`) in the Cashfree merchant dashboard.
- Register both Payment Gateway and Subscription webhook endpoints pointing to `https://<domain>/api/webhooks/cashfree` using the matching `CASHFREE_API_VERSION` (`2026-01-01`).
- For local webhook development, run `npm run dev:tunnel` (`scripts/dev-tunnel.sh`), which boots ngrok (`allowedDevOrigins` configured in `next.config.mjs`) and prints the active callback URL.
- Ensure candidate profiles capture a valid phone number (`/profile`) since Cashfree orders/subscriptions require customer email and phone.
