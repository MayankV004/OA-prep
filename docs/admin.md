# Admin Panel + User Dashboard

This document details administrative capabilities, user management, billing dashboards, assessment authoring, feedback moderation, and system diagnostics.

## 1. Permission Matrix

| Action | User | Admin (`role: 'admin'`) |
| --- | --- | --- |
| Read/manage own problems, notes, cheatsheets, flashcards | Yes | Yes |
| Access Admin Command Center (`/admin/*`) | No | Yes |
| Author & manage Company OA Mock Assessments | No | Yes |
| Adjudicate Proctoring Incidents & Verdicts | No | Yes |
| Monitor Code Runner & System Health | No | Yes |
| View Billing KPIs, Pricing Plans & Grant Entitlements | No | Yes |

## 2. Command Center Routes (`/admin/*`)

### I. Command & Control
- `/admin` — Admin Overview & KPI Summary
- `/admin/proctoring` — Proctoring Incident Desk (`GET /api/admin/proctoring`)
- `/admin/proctoring/[id]` — Candidate Forensic Timeline & Adjudication (`GET/PATCH /api/admin/proctoring/:id`)
- `/admin/feedback` — User Feedback & Bug Triage (`GET /api/admin/feedback`, `PATCH/DELETE /api/admin/feedback/:id`)

### II. Assessment Simulator
- `/admin/content/assessments` — Company Assessment Directory (`GET/POST /api/admin/assessments`)
- `/admin/content/assessments/[id]` — Assessment Editor & Hidden Testcases (`GET/PUT/DELETE /api/admin/assessments/:id`)

### III. Knowledge Engine (`/admin/content`)
- `/admin/content` — Unified Content Workspace
- `/admin/content/patterns` & `/admin/content/patterns/[slug]` — Curated DSA Patterns, Variations & Problems Editor (`19` core patterns, `172` variations, `878` problems)
- `/admin/content/non-standard` — Non-Standard DSA Studio (`9` categories, `100` problems via `/api/admin/content/non-standard`)
- `/admin/content/problems` — Multi-kind Problem Explorer (`/api/admin/content/problems`)
- `/admin/content/topics` — Core CS Subject Concept Notes (`/api/admin/content/topics`)
- `/admin/content/cheatsheets` — Cheat Sheets Management
- `/admin/content/questions` — Interview Flashcards & Curated Q&A (`/api/questions`)

### IV. Billing & Growth
- `/admin/billing` — Financial MRR/ARR, 6-Month Revenue Trend Chart, Entitlement Overrides (`/api/admin/billing`)
- `/admin/billing/pricing` — Dynamic Pricing Plan Editor (`GET/PUT /api/admin/pricing`)
- `/admin/billing/promos` — Promo Code Generator & Lifecycle Governance (`/api/admin/promos`, `/api/admin/promos/:id`)

### V. Identity & Access
- `/admin/users` & `/admin/users/[id]` — User Directory, Role Controls & Soft/Hard Disable (`/api/admin/users/**`)
- `/admin/invites` — Token-based Invite Dispatch (`GET/POST /api/admin/invites`)
- `/admin/taxonomies` — Category Taxonomies (`/api/admin/taxonomies`, `/api/admin/taxonomies/:id`)

### VI. System & Infra Operations
- `/admin/system/runner` — Docker Piston, MongoDB Atlas Latency & Redis Telemetry (`GET/POST /api/admin/system/runner`)
- `/admin/activity` — Global Cross-User Audit Feed (`GET /api/admin/activity`)
- `/admin/settings` — Local UI Feature-Flag Preview (`app/(admin)/admin/settings/page.tsx`)

## 3. Invite Workflow

1. **Send / Resend Invite**: Admin posts `{ email, role?, name? }` to `POST /api/admin/invites`. If a `pending` invite already exists for that email, the handler rotates a new 32-byte random token, updates `tokenHash` (SHA-256) and `expiresAt` (`INVITE_TOKEN_TTL_HOURS`, default 168h), and re-enqueues the email.
2. **Email Dispatch**: Enqueues `emails/Invite.tsx` via QStash → Resend.
3. **Acceptance**: Invitee opens `/invite/[token]` (`GET /api/invites/:token`) and submits a password (`POST /api/invites/:token/accept`) to create their account and assign `role` and `invitedBy`.

## 4. Settings Screen (`/admin/settings`)

`/admin/settings` currently renders a client-side UI preview with default toggle state (`DEFAULTS`: invite-only toggle, export toggle, audit retention, default session expiry). No `/api/admin/settings` backend persistence endpoint is wired yet — self-serve sign-up remains active in `lib/auth.ts`.

## 5. Billing & Revenue Dashboard (`/admin/billing`)

Managed via `GET /api/admin/billing`, `POST /api/admin/billing`, `GET/PUT /api/admin/pricing`, `GET/POST /api/admin/promos`, and `PUT/DELETE /api/admin/promos/:id`:
- **Financial KPIs**: Calculates active subscriber counts across plans (`pro_monthly`, `pro_annual`, `oa_pass`), MRR/ARR totals, promo code redemptions, and 6-month historical series (`RevenueTrendChart.tsx`).
- **Dynamic Pricing Editor**: Updates INR (`priceInr`) and USD (`priceUsd`) prices, badges, descriptions, features, and `aiCredits` stored in `pricing_plans`.
- **Promo Code Lifecycle**: Creates percentage or flat discounts with expiry dates, plan applicability filters (`['all']` or specific plan keys), and max redemption caps.
- **Manual Subscription Overrides**: Grants or revokes Pro or OA Pass entitlements (`provider: 'manual'`) with custom duration overrides.

## 6. Company Assessment Management (`/admin/content/assessments`)

Managed via `GET/POST /api/admin/assessments` and `GET/PUT/DELETE /api/admin/assessments/:id`:
- Author assessment title, company, role, slug, `durationMinutes`, `passingScore`, `difficulty`, `isProOnly`, and instructions.
- Configure multi-problem coding suites with C++/Python/Java starter templates, visible explanations, and hidden grading test cases.

## 7. Feedback Moderation (`/admin/feedback`)

Managed via `GET /api/admin/feedback` and `PATCH/DELETE /api/admin/feedback/:id`:
- Filter reports by status (`pending`, `in_review`, `resolved`, `dismissed`), type (`bug`, `feedback`), and category.
- Inspect reporter metadata (`pageUrl`, `userAgent`, `ip`), record `adminNotes`, update status, or delete entries.

## 8. Proctoring Incident Desk (`/admin/proctoring`)

Managed via `GET /api/admin/proctoring` and `GET/PATCH /api/admin/proctoring/:id`:
- **Incident Queue**: Filters OA submissions by `verdict` (`clean`, `suspicious`, `flagged`), `minRisk`, and search text across user/assessment/company.
- **Forensic Audit View (`/admin/proctoring/[id]`)**: Displays biometric infraction counters, chronological `telemetryTimeline`, AI/deterministic integrity summary, and optional snapshot previews if populated.
- **Adjudication (`PATCH`)**: Admins can override `integrityVerdict`, adjust `cheatingRiskPercentage` (`0–100`), and store adjudication notes in `activityAnalysisNarrative`.

## 9. Code Runner Operations Center (`/admin/system/runner`)

Managed via `GET/POST /api/admin/system/runner`:
- Checks live Docker Piston health & latency (`GET $CODE_RUNNER_URL/api/v2/runtimes`), MongoDB ping latency, and Upstash Redis configuration status.
- Aggregates OA submission pass/wrong-answer/TLE outcomes and language distribution from `AssessmentSubmission`.

## 10. Interview Flashcards Studio (`/admin/content/questions`)

Managed via `/api/questions` (`GET/POST`) and `/api/questions/:id` (`GET/PATCH/DELETE`):
- Partitioned by core CS `Group` subjects (OS, DBMS, CN, OOP).
- Admins publish system-curated flashcards (`isSystem: true`) with Markdown answers, `keyPoints`, `companyTags`, and difficulty tiers.
- Bulk CLI seeding: `npm run seed:interview` (`npx tsx scripts/seed-interview-questions.ts`) seeds **18** core curated system flashcards.

## 11. Non-Standard DSA Studio (`/admin/content/non-standard`)

Managed via `GET/POST/PATCH/DELETE /api/admin/content/non-standard`:
- Organizes the **9 categories** (**100** problems in `data/non-standard-dsa/non-standard-problems.json`: Ad-hoc/Simulation, Geometry & Physical-Simulation, Math-Insight, Contest Q3/Q4, Puzzle-Style Quant, Design/Data-Structure, Graph & Union-Find, String/Parsing Edge-Case, Number Theory & Combinatorics) plus custom admin buckets.
- Captures platform difficulty, problem URL, tags, and pedagogical notes explaining non-standard heuristics.

## 12. Pattern DSA & Variation Hierarchy (`/admin/content/patterns`)

Managed via `/api/admin/content/patterns/**`:
- **19 Core Patterns** (`172` variations, `878` problems seeded via `npm run seed:patterns`), complete with time/space complexity, concept summaries, template code, variation details, and problem lists.
- Admin mutations support creating patterns (`POST`), editing (`PUT`), deleting (`DELETE`), adding/editing/deleting variations and problems, and wiping patterns (`DELETE /api/admin/content/patterns/wipe`).
