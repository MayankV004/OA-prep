# Database Schema

MongoDB via Mongoose 9 (`9.9.1`), connected through `lib/db.ts` (`maxPoolSize: 10`, `minPoolSize: 2`, `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 45000`, `bufferCommands: false`). User-owned collections carry `userId`. Cross-user reads and writes are gated in route handlers and service helpers by role.

Timestamps (`createdAt`, `updatedAt`) are managed automatically via Mongoose `timestamps: true`.

## Ownership Model

| Collection | Model (`models/*.ts`) | Scope |
| --- | --- | --- |
| `user` | `User` (`user.ts`) | System (BetterAuth + BigO fields; singular collection name `'user'`) |
| `patterns` | `Pattern` (`pattern.ts`) | Shared (DSA patterns, variations, and curated problems) |
| `taxonomies` | `Taxonomy` (`taxonomy.ts`) | Shared (admin-writable, all authenticated users read) |
| `groups` | `Group` (`group.ts`) | Shared (admin-writable subject & advanced-topic groups) |
| `topics` | `Topic` (`topic.ts`) | Shared / Admin or user-authored (`userId` optional `Mixed`, `groupId` required) |
| `problems` | `Problem` (`problem.ts`) | Per user (`PatternProblem`, `NonStandardProblem`, `CpProblem` discriminators) |
| `userprogresses` | `UserProgress` (`progress.ts`) | Per user (`userId` + `problemId`) with notes & spaced repetition |
| `questions` | `Question` (`question.ts`) | Shared system-curated (`isSystem: true`) or user-owned (`userId`) |
| `userquestionprogresses` | `UserQuestionProgress` (`userQuestionProgress.ts`) | Per user (`userId` + `questionId`) with Leitner confidence & intervals |
| `cheatsheets` | `Cheatsheet` (`cheatsheet.ts`) | Per user |
| `activities` | `Activity` (`activity.ts`) | Per user (`actorId` and `targetUserId`) |
| `invites` | `Invite` (`invite.ts`) | System (admin-managed) |
| `otpverifications` | `OTPVerification` (`otp.ts`) | System (6-digit OTP verification codes with MongoDB TTL expiration) |
| `assessments` | `Assessment` (`assessment.ts`) | Shared (company OA definitions, starter code, visible/hidden test cases) |
| `assessment_submissions` | `AssessmentSubmission` (`assessmentSubmission.ts`) | Per user (`userId` + `assessmentId`) with grading & proctoring telemetry |
| `subscription` | `Subscription` (`subscription.ts`) | Per user (`userId` unique) with Cashfree/mock/manual metadata & AI credits |
| `processed_webhook_events` | `ProcessedWebhookEvent` (`processedWebhookEvent.ts`) | System (SHA-256 raw-payload deduplication store with 90-day TTL) |
| `pricing_plans` | `PricingPlan` (`pricingPlan.ts`) | Shared (dynamic INR/USD pricing tier definitions & features) |
| `promo_codes` | `PromoCode` (`promoCode.ts`) | Shared (promotional discount codes & redemption limits) |
| `user_cp_profiles` | `UserCpProfile` (`userCpProfile.ts`) | Per user (`userId` unique) with multi-platform CP handles & composite score |
| `user_contest_histories` | `UserContestHistory` (`userContestHistory.ts`) | Per user (`userId` + platform rating delta history) |
| `contests` | `Contest` (`contest.ts`) | Shared (global programming contest index) |
| `contest_subscriptions` | `ContestSubscription` (`contestSubscription.ts`) | Per user (contest notification preferences & unsubscribe token) |
| `contest_alert_logs` | `ContestAlertLog` (`contestAlertLog.ts`) | System (idempotent dispatched contest notification log with 30-day TTL) |
| `feedbacks` | `Feedback` (`feedback.ts`) | Per user (`userId` optional) with admin triage state |

---

## Collections

### `user` (`models/user.ts`)

Managed by BetterAuth's MongoDB adapter alongside the Mongoose `User` schema (`strict: false`, bound to singular collection `'user'`). Extended with BigO fields via `additionalFields` in `lib/auth.ts`.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | BetterAuth default |
| `email` | string | Required, unique |
| `emailVerified` | boolean | Required, default `false` |
| `name` | string | Required |
| `phone` | string | Default `''` (used by Cashfree checkout/subscription customer payload) |
| `image` | string | Default `''` |
| `bio` | string | Default `''` |
| `college` | string | Default `''` |
| `github` | string | Default `''` |
| `linkedin` | string | Default `''` |
| `portfolio` | string | Default `''` |
| `role` | `"user" \| "admin"` | Default `"user"`, indexed |
| `disabled` | boolean | Default `false`, indexed; disabled users are blocked from signing in |
| `lastSeenAt` | Date? | Session timestamp |
| `invitedBy` | ObjectId? | Ref `User` |

### `otpverifications` (`models/otp.ts`)

Stores temporary 6-digit OTP verification codes with MongoDB TTL expiration.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Auto-generated |
| `email` | string | User email address (indexed) |
| `otpHash` | string | SHA-256 hashed 6-digit OTP code |
| `expiresAt` | Date | MongoDB TTL index (`expires: 0`) |
| `attempts` | number | Failed verification count (`default: 0`, revoked at 5) |

### `patterns` (`models/pattern.ts`)

Curated DSA patterns containing nested variations and problem references.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `title` | string | Required |
| `slug` | string | Required, unique |
| `description` | string | |
| `important_details` | string[] | Key pattern notes |
| `other_relevant_details` | string? | Supplemental context |
| `timeComplexity` | string | Default `''` |
| `spaceComplexity` | string | Default `''` |
| `useCases` | string[] | |
| `concept` | string | Default `''` |
| `templateCode` | string | Default `''` |
| `explanation` | string | Default `''` |
| `variations` | `IVariation[]` | Nested variation subdocuments |

Subdocument `IVariation`:
- `variation`: string (required)
- `description`: string
- `important_details`: string[]
- `template_code`: string
- `other_relevant_details`: string
- `problems`: `IProblem[]` (`name`, `difficulty`, `platform`, `link`, `priority?`, `company_tags?`)

### `userprogresses` (`models/progress.ts`)

Tracks per-user completion state, revision bookmarks, notes, and spaced repetition intervals.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Auto-generated |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `problemId` | string | Problem identifier (subdocument `_id` or problem string), required, indexed |
| `completed` | boolean | Default `false` |
| `completedAt` | Date? | Completion timestamp |
| `notes` | string | Default `''` |
| `revision` | boolean | Default `false` (revision bookmark) |
| `timesRevised` | number | Default `0` |
| `lastRevisedAt` | Date? | Most recent review timestamp |
| `nextReviewAt` | Date? | Target next review date (indexed) |
| `revisionConfidence` | `"struggled" \| "good" \| "mastered"` | Default `"good"` (2d / 7d / 30d intervals) |
| `userNotes` | string | Personal Markdown notes, default `''` |

Indexes:
- `{ userId: 1, problemId: 1 }` unique
- `{ userId: 1, revision: 1, nextReviewAt: 1 }`

### `taxonomies` (`models/taxonomy.ts`)

Admin-managed taxonomy values.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `kind` | `"pattern" \| "bucket" \| "platform" \| "subject" \| "advanced" \| "difficulty"` | Required |
| `name` | string | Required, `maxlength: 80` |
| `slug` | string | Required |
| `order` | number | Default `0` |
| `archived` | boolean | Default `false` |

Indexes: `{ kind: 1, slug: 1 }` (unique), `{ kind: 1, order: 1 }`, `{ kind: 1, archived: 1 }`.

### `groups` (`models/group.ts`)

Concrete Subject and Advanced Topic groups.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `kind` | `"subject" \| "advanced"` | Required |
| `name` | string | Required |
| `slug` | string | Required |
| `body` | string | Default `''` (optional group Markdown overview) |
| `description` | string | Default `''` |
| `order` | number | Default `0` |

Indexes: `{ kind: 1, slug: 1 }` (unique), `{ kind: 1, order: 1 }`.

### `topics` (`models/topic.ts`)

Concept notes attached to a `Group` (created by admins for global subjects/advanced tracks or by users).

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `userId` | Mixed? | Optional author/user identifier |
| `groupId` | Mixed | Required `Group` reference |
| `title` | string | Required |
| `body` | string | Markdown, default `''` |
| `tags` | string[] | |

Indexes: `{ groupId: 1 }`, text `{ title: 'text', body: 'text' }` (`weights: { title: 5, body: 1 }`).

### `problems` (`models/problem.ts`)

Base collection with three Mongoose discriminators keyed by `kind` (`PatternProblem`, `NonStandardProblem`, `CpProblem`).

Base fields:

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `kind` | `"pattern" \| "nonstandard" \| "cp"` | Discriminator key |
| `title` | string | Required |
| `url` | string | Required |
| `difficulty` | `"Easy" \| "Medium" \| "Hard"` | Required |
| `completed` | boolean | Default `false`, indexed |
| `completedAt` | Date? | |
| `notes` | string | Markdown, default `''` |
| `revision` | boolean | Default `false` |
| `userNotes` | string | Markdown, default `''` |
| `tags` | string[] | |

Discriminator additions:
- `pattern`: `{ pattern: string (required), variation?: string (default 'General') }`
- `nonstandard`: `{ bucket: string (required) }`
- `cp`: `{ platform?: string, contest?: string, rating?: number }`

Indexes:
- `{ userId: 1, kind: 1, pattern: 1 }` (partial filter `kind: 'pattern'`)
- `{ userId: 1, kind: 1, bucket: 1 }` (partial filter `kind: 'nonstandard'`)
- `{ userId: 1, kind: 1, platform: 1, contest: 1 }` (partial filter `kind: 'cp'`)
- `{ userId: 1, kind: 1, completed: 1 }`, `{ userId: 1, completedAt: -1 }`, `{ userId: 1, difficulty: 1 }`, `{ userId: 1, tags: 1 }`
- Text index: `{ title: 'text', notes: 'text' }` (`weights: { title: 5, notes: 1 }`)

### `questions` (`models/question.ts`)

Interview Q&A flashcards scoped to a CS `Group` (`subjectId`).

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Auto-generated |
| `userId` | ObjectId? | Ref `User` (optional for system cards) |
| `subjectId` | ObjectId | Ref `Group`, required, indexed |
| `isSystem` | boolean | Default `false`, indexed (`true` = platform curated card) |
| `difficulty` | `"Easy" \| "Medium" \| "Hard"` | Default `"Medium"`, indexed |
| `question` | string | Required |
| `answer` | string | Markdown, default `''` |
| `keyPoints` | string[] | Recall bullets |
| `companyTags` | string[] | Target company tags |
| `tags` | string[] | Concept tags |

Indexes: `{ subjectId: 1, isSystem: 1 }`, `{ userId: 1, subjectId: 1 }`, `{ companyTags: 1 }`, text `{ question: 'text', answer: 'text' }`.

### `userquestionprogresses` (`models/userQuestionProgress.ts`)

Tracks per-user flashcard review history and Leitner spaced repetition intervals.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Auto-generated |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `questionId` | ObjectId | Ref `Question`, required, indexed |
| `subjectId` | ObjectId | Ref `Group`, required, indexed |
| `status` | `"unseen" \| "learning" \| "reviewing" \| "mastered"` | Default `"unseen"`, indexed |
| `confidence` | number | `0–4` (`min: 0, max: 4`, default `0`; 1=1d, 2=3d, 3=7d, 4=21d) |
| `bookmarked` | boolean | Default `false`, indexed |
| `timesReviewed` | number | Default `0` |
| `lastReviewedAt` | Date? | |
| `nextReviewAt` | Date? | Indexed |
| `userNotes` | string | Default `''` |

Indexes: `{ userId: 1, questionId: 1 }` (unique), `{ userId: 1, subjectId: 1, status: 1 }`, `{ userId: 1, subjectId: 1, bookmarked: 1 }`.

### `cheatsheets` (`models/cheatsheet.ts`)

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `userId` | ObjectId | Ref `User`, required |
| `title` | string | Required |
| `slug` | string | Required (unique with `userId`) |
| `body` | string | Markdown, default `''` |
| `subjectId` | ObjectId? | Ref `Group` |
| `tags` | string[] | |

Indexes: `{ userId: 1, slug: 1 }` (unique), `{ userId: 1, tags: 1 }`, text `{ title: 'text', body: 'text' }`.

### `activities` (`models/activity.ts`)

Append-only audit and user activity log written asynchronously via `after()`.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `actorId` | ObjectId | Ref `User`, required |
| `targetUserId` | ObjectId | Ref `User`, required |
| `kind` | string | Required action identifier (e.g. `problem.completed`, `subscription_upgraded`) |
| `entity` | `{ type?: string, id?: ObjectId, title?: string }` | Target entity metadata |
| `metadata` | Mixed | Default `{}` |
| `ip` | string? | Client IP |

Indexes: `{ targetUserId: 1, createdAt: -1 }`, `{ actorId: 1, createdAt: -1 }`, `{ kind: 1, createdAt: -1 }`.

### `invites` (`models/invite.ts`)

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `email` | string | Required, lowercase |
| `name` | string? | |
| `role` | `"user" \| "admin"` | Default `"user"` |
| `tokenHash` | string | Required, unique SHA-256 hash |
| `invitedBy` | ObjectId | Ref `User`, required |
| `status` | `"pending" \| "accepted" \| "revoked" \| "expired"` | Default `"pending"` |
| `sentAt` | Date | Default `Date.now` |
| `expiresAt` | Date | Required |
| `acceptedAt` | Date? | |

Indexes: `{ email: 1, status: 1 }`, `{ tokenHash: 1 }` (unique), `{ expiresAt: 1 }`.

### `assessments` (`models/assessment.ts`)

Curated company Online Assessment definitions stored in collection `'assessments'`.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Auto-generated |
| `title` | string | Required |
| `slug` | string | Required, unique, indexed |
| `company` | string | Required, indexed |
| `role` | string | Required |
| `description` | string | Required |
| `durationMinutes` | number | Required, default `60` |
| `passingScore` | number | Required, default `70` |
| `isProOnly` | boolean | Default `true`, indexed |
| `difficulty` | `"Easy" \| "Medium" \| "Hard"` | Default `"Medium"` |
| `companyInstructions` | string[] | |
| `problems` | `IAssessmentProblem[]` | Nested problem specs |

Subdocument `IAssessmentProblem` (`_id: false`):
- `id`: string (required)
- `title`: string (required)
- `description`: string (required)
- `difficulty`: `"Easy" | "Medium" | "Hard"` (required)
- `score`: number (required, default `50`)
- `patternTag`: string (required)
- `starterCode`: `{ cpp: string, python: string, java: string }`
- `testCases`: `[{ input: string, expectedOutput: string, isHidden: boolean, explanation?: string }]`

### `assessment_submissions` (`models/assessmentSubmission.ts`)

Candidate OA attempts, execution results, biometric/lockdown counters, timeline telemetry, and forensic reports stored in `'assessment_submissions'`.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Auto-generated |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `assessmentId` | ObjectId | Ref `Assessment`, required, indexed |
| `status` | `"in_progress" \| "completed" \| "abandoned"` | Default `"in_progress"`, indexed |
| `startedAt` | Date | Default `Date.now` |
| `submittedAt` | Date? | |
| `timeSpentSeconds` | number | Default `0` |
| `tabSwitchCount` | number | Default `0` |
| `timeAwaySeconds` | number | Default `0` |
| `pasteCount` | number | Default `0` |
| `largePasteDetected` | boolean | Default `false` |
| `pasteAttemptsBlocked` | number | Default `0` |
| `keystrokesCount` | number | Default `0` |
| `cameraEnabled` | boolean | Default `false` |
| `micEnabled` | boolean | Default `false` |
| `faceAbsenceCount` | number | Default `0` |
| `multipleFacesCount` | number | Default `0` |
| `gazeDivertedCount` | number | Default `0` |
| `voiceInterruptionCount` | number | Default `0` |
| `baselineSelfieUrl` | string | Default `''` |
| `cheatingRiskPercentage` | number | Default `0` (`0–100`) |
| `integrityVerdict` | `"clean" \| "suspicious" \| "flagged"` | Default `"clean"` |
| `activityAnalysisNarrative` | string | Default `''` (LLM or deterministic forensic summary, or admin adjudication note) |
| `telemetryTimeline` | `ITelemetryEvent[]` | `{ timestamp, type, details, snapshotUrl? }` |
| `totalScore` | number | Default `0` |
| `maxScore` | number | Default `100` |
| `passed` | boolean | Default `false` |
| `percentile` | number | Default `50` |
| `problemResults` | `IProblemResult[]` | `{ problemId, code, language, passedTestCases, totalTestCases, score, timeSpentSeconds, status }` |
| `patternDiagnostic` | `IPatternDiagnostic[]` | `{ patternTag, verdict: 'mastered' \| 'needs_practice' \| 'failed', recommendation }` |

Index: `{ userId: 1, assessmentId: 1, createdAt: -1 }`.

### `subscription` (`models/subscription.ts`)

User subscription entitlements, billing metadata, and AI credit usage stored in collection `'subscription'`.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `userId` | ObjectId | Ref `User`, required, unique, indexed |
| `plan` | `"free" \| "pro_monthly" \| "pro_annual" \| "oa_pass" \| "campus"` | Default `"free"`, required |
| `status` | `"active" \| "canceled" \| "past_due" \| "expired" \| "trialing"` | Default `"active"`, required |
| `provider` | `"cashfree" \| "mock" \| "manual"` | Default `"cashfree"`, required |
| `customerId` | string | Default `''` (e.g. Cashfree `cf_subscription_id` or userId fallback), indexed |
| `subscriptionId` | string | Default `''` (Cashfree merchant `subscription_id` or `order_id`), indexed |
| `currentPeriodStart` | Date | Default `Date.now` |
| `currentPeriodEnd` | Date | Indexed (defaults +100 years for `free`) |
| `cancelAtPeriodEnd` | boolean | Default `false` |
| `aiCreditsQuota` | number | Default `10` |
| `aiCreditsUsed` | number | Default `0` |
| `metadata` | Mixed | Default `{}` |

Indexes: `{ status: 1 }`, `{ currentPeriodEnd: 1 }`, `{ customerId: 1 }`, `{ subscriptionId: 1 }`.

### `processed_webhook_events` (`models/processedWebhookEvent.ts`)

Replay-protection deduplication log for incoming payment gateway webhooks (`processed_webhook_events`).

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `eventId` | string | Required, unique, indexed (SHA-256 digest of raw request body) |
| `provider` | string | Required (e.g. `"cashfree"`) |
| `eventType` | string | Required (e.g. `"PAYMENT_SUCCESS_WEBHOOK"`, `"SUBSCRIPTION_PAYMENT_SUCCESS"`) |
| `receivedAt` | Date | Default `Date.now`, MongoDB TTL `expires: 7776000` (90 days) |

### `pricing_plans` (`models/pricingPlan.ts`)

Dynamic commercial plan definitions stored in `'pricing_plans'`, overriding fallback defaults in `lib/payments/types.ts` via `getDynamicPlans()`.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Auto-generated |
| `planKey` | `"pro_monthly" \| "pro_annual" \| "oa_pass"` | Required, unique, indexed |
| `name` | string | Required |
| `badge` | string | Default `''` |
| `priceUsd` | number | Required, `min: 0` |
| `priceInr` | number | Required, `min: 0`, default `0` |
| `period` | `"month" \| "year" \| "75_days"` | Required |
| `mode` | `"subscription" \| "payment"` | Cashfree recurring subscription vs one-time order |
| `description` | string | Default `''` |
| `features` | string[] | Default `[]` |
| `aiCredits` | number | Default `100`, `min: 0` |
| `isActive` | boolean | Default `true`, indexed |

### `promo_codes` (`models/promoCode.ts`)

Administrative discount codes stored in `'promo_codes'`.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Auto-generated |
| `code` | string | Required, unique, uppercase, indexed |
| `description` | string | Default `''` |
| `discountType` | `"percentage" \| "fixed"` | Default `"percentage"`, required |
| `discountValue` | number | Required, `min: 0` |
| `applicablePlans` | string[] | Default `["all"]` |
| `maxRedemptions` | number? | Optional cap (`null` = unlimited) |
| `redemptionCount` | number | Default `0`, incremented atomically upon real plan activation |
| `expiresAt` | Date? | Optional expiration |
| `isActive` | boolean | Default `true`, indexed (also compound `{ code: 1, isActive: 1 }`) |
| `createdBy` | ObjectId? | Ref `User` |

### `user_cp_profiles` (`models/userCpProfile.ts`)

Linked multi-platform competitive programming profiles stored in `'user_cp_profiles'`.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `userId` | ObjectId | Ref `User`, required, unique, indexed |
| `codeforces` | `{ handle?, rating, maxRating, rank?, avatar?, lastSyncedAt? }` | Default rating `0` |
| `leetcode` | `{ username?, rating, globalRanking, topPercentage, attendedContestsCount, badge?, lastSyncedAt? }` | Default counts `0` |
| `codechef` | `{ handle?, rating, stars?, globalRank, division?, lastSyncedAt? }` | Default rating `0` |
| `atcoder` | `{ handle?, rating, highestRating, color?, lastSyncedAt? }` | Default rating `0` |
| `compositeScore` | number | Normalized `0–100` score, default `0`, indexed |

### `user_contest_histories` (`models/userContestHistory.ts`)

Individual past contest rating events per user and platform stored in `'user_contest_histories'`.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `platform` | `"codeforces" \| "leetcode" \| "codechef" \| "atcoder"` | Required, indexed |
| `contestId` | string | Required, indexed |
| `contestName` | string | Required |
| `contestUrl` | string | Required |
| `contestDate` | Date | Required, indexed |
| `rank` | number | Required |
| `totalParticipants` | number? | |
| `problemsSolved` | number? | |
| `totalProblems` | number? | |
| `oldRating` | number | Required |
| `newRating` | number | Required |
| `ratingDelta` | number | Required |
| `unsolvedProblems` | `[{ title, url, index?, rating? }]` | Optional upsolve queue |

Indexes: `{ userId: 1, platform: 1, contestId: 1 }` (unique), `{ userId: 1, contestDate: -1 }`, `{ platform: 1, contestDate: -1 }`.

### `contests` (`models/contest.ts`)

Global programming contests indexed in `'contests'`.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `externalId` | string | Required, unique, indexed |
| `platform` | `"leetcode" \| "codeforces" \| "codechef" \| "atcoder" \| "hackerearth"` | Required, indexed |
| `name` | string | Required |
| `url` | string | Required |
| `startTime` | Date | Required, indexed |
| `endTime` | Date | Required |
| `durationSeconds` | number | Required |
| `status` | `"UPCOMING" \| "RUNNING" \| "COMPLETED"` | Default `"UPCOMING"`, indexed |
| `raw` | Mixed? | Upstream payload snapshot |

Indexes: `{ status: 1, startTime: 1 }`, `{ platform: 1, startTime: 1 }`, `{ startTime: 1, endTime: 1 }`.

### `contest_subscriptions` (`models/contestSubscription.ts`)

User alert preferences for upcoming contests stored in `'contest_subscriptions'`.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `userId` | ObjectId | Ref `User`, required, unique, indexed |
| `email` | string | Required, lowercase, indexed |
| `enabled` | boolean | Default `true`, indexed (also `{ enabled: 1, platforms: 1 }`) |
| `platforms` | string[] | `leetcode`, `codeforces`, `codechef`, `atcoder`, `hackerearth` (default excludes `hackerearth`) |
| `leadTimes` | string[] | `"24h" \| "2h" \| "30m"` (default `['2h', '30m']`) |
| `weeklyDigest` | boolean | Default `true` |
| `timezone` | string | Default `'Asia/Kolkata'` |
| `unsubscribeToken` | string | Required, unique, indexed (random 24-byte hex string) |

### `contest_alert_logs` (`models/contestAlertLog.ts`)

Idempotency log preventing duplicate contest reminder emails (`'contest_alert_logs'`).

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `userId` | ObjectId | Ref `User`, required, indexed |
| `contestId` | ObjectId | Ref `Contest`, required, indexed |
| `leadTime` | string | Required (`'24h' \| '2h' \| '30m' \| 'weekly_digest' \| 'test'`) |
| `sentAt` | Date | Default `Date.now` |
| `status` | `"SENT" \| "FAILED"` | Default `"SENT"` |
| `emailId` | string? | Upstream Resend message ID |

Indexes: `{ userId: 1, contestId: 1, leadTime: 1 }` (unique), `{ createdAt: 1 }` (`expireAfterSeconds: 2592000` — 30 days).

### `feedbacks` (`models/feedback.ts`)

User bug reports, feature suggestions, and admin moderation workflow.

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Auto-generated |
| `userId` | ObjectId? | Ref `User` (optional for unauthenticated submissions) |
| `email` | string | Required, lowercase |
| `name` | string? | |
| `type` | `"bug" \| "feedback"` | Required |
| `title` | string | Required |
| `description` | string | Required |
| `category` | string | Default `'other'` |
| `severity` | `"low" \| "medium" \| "high" \| "critical"` | Default `"medium"` |
| `pageUrl` | string? | |
| `userAgent` | string? | |
| `ip` | string? | |
| `status` | `"pending" \| "in_review" \| "resolved" \| "dismissed"` | Default `"pending"` |
| `adminNotes` | string? | Internal admin notes |

Indexes: `{ userId: 1, createdAt: -1 }`, `{ ip: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }`, `{ type: 1, createdAt: -1 }`.
