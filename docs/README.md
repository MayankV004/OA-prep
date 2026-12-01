# BigO Documentation Index & Architecture Maps

Welcome to the technical documentation for **BigO** (`oa-prep`), a full-stack placement preparation platform, proctored Online Assessment (OA) simulator, and CS interview workbench.

---

## 🧠 Living Engineering Memory & Project Docs

| Document | Scope & Focus |
| --- | --- |
| [`memory.md`](../memory.md) | Living engineering memory: product shape, auth boundaries, repo map, feature pipelines, env vars, and changelog |
| [`README.md`](../README.md) | Top-level quick start, features overview, project commands, and tech stack |
| [`DESIGN.md`](../DESIGN.md) | Design system tokens, typography, editorial surface styling, and Pattern Card anatomy |
| [`PROJECT_OVERVIEW_FOR_RESUME.md`](../PROJECT_OVERVIEW_FOR_RESUME.md) | Technical portfolio brief, verified codebase scale metrics, and architecture highlights |
| [`BIGO_INTERVIEW_PREP.md`](../BIGO_INTERVIEW_PREP.md) | Deep-dive system design & implementation interview Q&A backed by codebase files |

---

## 🗺️ Interactive System Architecture Diagrams

Standalone interactive HTML diagrams under `docs/diagrams/` supporting light/dark modes, pan/zoom, and subsystem tracing:

| Interactive Diagram | Type | Scope & Subsystems | Link |
| --- | --- | --- | --- |
| **System Architecture** | `architecture` | Next.js 16, `proxy.ts`, MongoDB Atlas, Upstash Redis/QStash, Piston/Judge0, Cashfree, Groq/NVIDIA NIM | [Open Diagram](./diagrams/system-architecture.html) |
| **Neural Proctoring Pipeline** | `workflow` | Client BlazeFace (180ms), COCO-SSD (450ms), optical fallback, Web Audio FFT, weighted risk scoring | [Open Diagram](./diagrams/proctoring-pipeline.html) |
| **OA Execution & Grading Sequence** | `sequence` | Monaco IDE, fixed-window limit (`12/min`), harness generation, Piston/Judge0 hidden grading | [Open Diagram](./diagrams/oa-execution-sequence.html) |

---

## 📚 Technical Specifications (`docs/`)

| Document | Focus Area |
| --- | --- |
| [Master Documentation](./MASTER_DOCUMENTATION.md) | Unified engineering, schema, architecture, testing, security, and ADR reference |
| [Product Requirements (PRD)](./PRD.md) | Core functional requirements across DSA, subjects, OAs, proctoring, CP, AI notes, and billing |
| [Architecture](./architecture.md) | Stack summary, request lifecycle, discriminators, caching layers, and directory layout |
| [Tech Stack](./tech-stack.md) | Verified dependency versions from `package.json` and subsystem architecture |
| [API Specification](./api.md) | All `82` `/api/*` route handlers, HTTP methods, auth gates, and GEO endpoints |
| [Database Schema](./schema.md) | All `25` Mongoose models, collection names, discriminators, and indexes |
| [Security Architecture](./security.md) | BetterAuth, OTP flow, `proxy.ts` gates, Cashfree HMAC, rate limits, CSP headers, and XSS containment |
| [Neural Proctoring](./proctoring.md) | BlazeFace, COCO-SSD, optical & FFT algorithms, `storage.ts` helper, and cheating risk formula |
| [Admin Panel](./admin.md) | SuperAdmin console, billing KPIs, assessment authoring, proctoring adjudication, and CMS routes |
| [Monetization & Billing](./monetization.md) | Plan catalog (`pro_monthly`, `pro_annual`, `oa_pass`), promo engine, Cashfree flow, and roadmap |
| [Cashfree Migration Plan](./cashfree-migration-plan.md) | Completed migration record from Stripe to Cashfree PG & Subscriptions |
| [Scalability Plan](./scalability.md) | Implemented optimizations (Redis, QStash, `after()`, pooling) vs modeled 2,000 DAU targets and backlog |
| [Engineering Metrics](./metrics.md) | Observed repository scale, Vitest suite results (`10` files / `40` tests), and operational parameters |
| [Setup Guide](./setup.md) | Local development installation, Docker runner setup, npm seeding scripts, and environment variables |
| [Deployment Guide](./deployment.md) | Vercel, MongoDB Atlas, Upstash, Cashfree webhooks, Cloudflare R2, and GitHub Actions crons |
| [Production Audit](./production-audit.md) | 20-point launch readiness checklist, mobile/SEO/legal checks, and verification commands |
| [Platform Novelty](./novelity.md) | Product differentiation concepts and future roadmap notes |
