# Production Launch Checklist & Readiness Audit

Launch verification checklist and quality assurance guide for **BigO** (`https://bigoprep.tech`).

---

## 📋 The 20-Point Production Launch Audit

| # | Item | Category | Status | Implementation Details |
|---|---|---|---|---|
| 1 | **Page Titles (< 60 chars)** | SEO | 🟢 **PASS** | Root title in `app/layout.tsx` and nested route templates are configured for concise titles under 60 chars. |
| 2 | **Meta Descriptions (120–155 chars)** | SEO | 🟢 **PASS** | Configured in `app/layout.tsx`, `app/page.tsx`, `app/contact/page.tsx`, and app section layouts. |
| 3 | **Canonical URL Tags** | SEO | 🟢 **PASS** | Configured via `alternates.canonical` in `app/layout.tsx`, `app/page.tsx`, `app/privacy/page.tsx`, `app/terms/page.tsx`, `app/contact/page.tsx`, and pattern routes. |
| 4 | **Structured Data (JSON-LD)** | SEO | 🟢 **PASS** | Schema.org JSON-LD graphs embedded on landing, contact, and curriculum routes. |
| 5 | **Open Graph Tags (Core)** | Social / Sharing | 🟢 **PASS** | `og:title`, `og:description`, `og:url`, `og:type`, and `og:site_name` configured across root and public routes. |
| 6 | **Dedicated 1200x630 OG Image** | Social / Sharing | 🟢 **PASS** | `app/opengraph-image.tsx` renders dynamic branded PNG cards via `ImageResponse`. |
| 7 | **Twitter Card Meta** | Social / Sharing | 🟢 **PASS** | `summary_large_image` card pointing to `/opengraph-image`. |
| 8 | **`robots.txt` / Crawler Directives** | Crawlability | 🟢 **PASS** | `app/robots.ts` defines allow/disallow directives (including AI crawlers `GPTBot`, `ChatGPT-User`, etc.) protecting `/admin`, `/api/`, `/dashboard`, `/oa/*/test`, `/verify-email`, and `/invite/`. |
| 9 | **`sitemap.xml` / Dynamic Sitemap** | Crawlability | 🟢 **PASS** | `app/sitemap.ts` dynamically generates URLs from MongoDB patterns, cheatsheets, groups, assessments, and non-standard categories. |
| 10 | **AI Search Directives (`llms.txt`)** | AI Search | 🟢 **PASS** | `app/llms.txt/route.ts` and `app/llms-full.txt/route.ts` serve clean Markdown knowledge manifests. |
| 11 | **Full Favicon & App Icon Set** | Branding | 🟢 **PASS** | Includes `favicon.ico`, `icon.svg`, `icon.png`, `apple-touch-icon.png`, and `public/site.webmanifest`. |
| 12 | **Asset Sizes & Optimization** | Performance | 🟢 **PASS** | Static icons/SVGs in `public/` and `app/` are lightweight; images enforce `dangerouslyAllowSVG: false` in `next.config.mjs`. |
| 13 | **Image `alt` Attributes** | Accessibility | 🟢 **PASS** | Descriptive `alt` text on images and `aria-hidden="true"` on decorative SVGs. |
| 14 | **Privacy Policy Page (`/privacy`)** | Legal | 🟢 **PASS** | `app/privacy/page.tsx` via `components/legal/LegalDocumentViewer.tsx`. |
| 15 | **Terms of Service Page (`/terms`)** | Legal | 🟢 **PASS** | `app/terms/page.tsx` via `components/legal/LegalDocumentViewer.tsx`. |
| 16 | **Cookie Consent Banner** | Compliance | 🟡 **NOTE** | `components/legal/CookieConsentBanner.tsx` persists user consent preferences (`BIGO_COOKIE_CONSENT_V1`) in `localStorage`. *(Follow-up: wire `AnalyticsProvider.tsx` to check this preference before initializing GA4/PostHog when strict pre-consent gating is required.)* |
| 17 | **Custom 404 Page (`app/not-found.tsx`)** | User Journey | 🟢 **PASS** | Branded dark-emerald 404 screen with curriculum links. |
| 18 | **Mobile Viewport & 390px Layout** | Mobile UX | 🟢 **PASS** | `overflow-x-clip` layout containment and `16px` mobile input font sizes (`text-base md:text-sm`) preventing iOS Safari auto-zoom. |
| 19 | **Mobile-Only Sticky Bottom CTA** | Mobile UX | 🟢 **PASS** | `components/landing/MobileStickyCta.tsx` (`sm:hidden fixed bottom-0`). |
| 20 | **Analytics & Contact Support** | Operations | 🟢 **PASS** | Working `/contact` page, feedback modal/portal, and `components/analytics/AnalyticsProvider.tsx` (`NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_POSTHOG_KEY`). |

---

## 🛠️ The 5-Phase Production Readiness Playbook

1. **Audit & Gap Review**: Verify auth boundaries (`proxy.ts`, `(app)/layout.tsx`, `withAuth`), payment webhook signatures (`/api/webhooks/cashfree`), and cron fail-closed checks (`CRON_SECRET`, `QSTASH_CURRENT_SIGNING_KEY`).
2. **SEO & GEO Pass**: Verify `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, and `/opengraph-image`.
3. **Legal & Telemetry Hygiene**: Keep Privacy/Terms accessible, verify zero webcam/biometric frames enter GA4/PostHog, and ensure `CookieConsentBanner` disclosure matches script loading behavior.
4. **Mobile & Auth UX Pass**: Verify responsive spacing (`overflow-x-clip`), `16px` inputs on auth/contact forms, and unified pending button states (`components/auth/AuthButtons.tsx`) across `/sign-in`, `/sign-up`, `/verify-email`, and `/invite/[token]`.
5. **Pre-Release Verification**: Confirm TypeScript checks, automated Vitest suite (`10` files, `40` specs), and production Next.js build.

---

## 🔍 Verification Commands

```bash
# 1. TypeScript Compilation Check
npx tsc --noEmit

# 2. Full Automated Test Suite (10 files, 40 specs)
npm test

# 3. ESLint Check (note: `npm run lint` invokes `next lint`, which was removed in Next.js 16)
npx eslint .

# 4. Production Build
npm run build

# 5. HTTP Checks (while app server is running locally)
curl -s -I http://localhost:3000/site.webmanifest
curl -s -I http://localhost:3000/opengraph-image
curl -s -I http://localhost:3000/robots.txt
curl -s -I http://localhost:3000/non-existent-page-404-test
```
