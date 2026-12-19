# Mati-Tech Jobs

A public, multi-user job-search workspace for discovering worldwide IT opportunities, understanding role fit, preparing truthful applications, and tracking progress.

## Product direction

- Worldwide IT/software job discovery with explainable matching.
- Multiple role-specific CVs and immutable document versions.
- Assisted applications with user review and approval.
- Optional automated submission only where a source explicitly permits it.
- Provider-agnostic AI integrations.
- Mobile-first PWA with dark and light themes.

## Architecture

| Layer | Technology |
|---|---|
| Web | Next.js App Router, React, TypeScript, Tailwind CSS |
| API | Python 3.12, FastAPI |
| Data/auth/files | Supabase PostgreSQL, Auth, Storage |
| Hosting | Render |
| Quality | GitHub Actions, TypeScript checks, Pytest, pgTAP |

## Repository layout

- `apps/web` — Next.js frontend.
- `apps/api` — FastAPI backend.
- `supabase/migrations` — versioned PostgreSQL migrations.
- `supabase/tests` — pgTAP database tests.
- `AGENT.md` — project architecture, phases and agent handoff rules.
- `product_spec.md` — product requirements and UX specification.
- `improvement.md` — QA, security and improvement register.
- `render.yaml` — Render Blueprint.

## Run locally

### Web

Requires Node.js 22 or newer.

```bash
cd apps/web
npm install
cp ../../.env.example .env.local
npm run dev
```

Open http://localhost:3000.

### API

Requires Python 3.12.

```bash
cd apps/api
python -m venv .venv
python -m pip install -e ".[dev]"
uvicorn app.main:app --reload
```

Open http://localhost:8000/docs. API health check: http://localhost:8000/health.

### Supabase database tests

Requires the Supabase CLI and Docker.

```bash
supabase start
supabase db reset
supabase test db
```

The database workflow uses an isolated local Supabase stack and does not connect to the hosted development or production project.

## Environment setup

Copy the values from `.env.example` into the appropriate local environment files and Render service settings. Supabase URL and publishable key are required for Supabase integration. Never expose a Supabase service-role/secret key in browser code or a `NEXT_PUBLIC_*` variable.

## Current implementation status — 2026-12-18

- **P2 foundation:** merged in [PR #1](https://github.com/mati-tech/mati-tech-job/pull/1).
- **P3 authentication:** merged in [PR #2](https://github.com/mati-tech/mati-tech-job/pull/2), commit `d25aedbe3155850662a68bc9a794770e757ca9fa`. Email/password sign-in/up, callback handling, request-time session refresh and protected dashboard are implemented.
- **P3 profile data:** merged in [PR #3](https://github.com/mati-tech/mati-tech-job/pull/3), commit `2042ca12d6a3161a3dcad486c1922631f227e968`. Profile, career facts and preferences tables have owner-scoped RLS and pgTAP coverage.
- **P3 profile management UI:** in [draft PR #4](https://github.com/mati-tech/mati-tech-job/pull/4). Editable profile fields, preferences and career-fact management are implemented with authenticated server actions. Fresh CI is pending.
- **Still outstanding:** private CV storage, public Auth HTTP signup coverage, existing-user backfill preservation test, Auth-user deletion cascade test, job ingestion, search/matching and application workflows.
- **Development database:** isolated Supabase project `mati-tech-job-dev` contains the profile schema. Production has not been modified.
- **Deployment:** no production deployment has been performed.

See `AGENT.md` for the phase plan and `improvement.md` for known risks and QA tasks.


## Phase 4 — Profile management (merged)
- PR #4 merged into `main`: https://github.com/mati-tech/mati-tech-job/pull/4
- Merge commit: `669f2d834e9bb45a8a18cb0c55cf88abab145dd1`.
- Features: editable career profile, job-search preferences and add/list/delete career facts using authenticated server actions.
- Facts remain unverified by default; users cannot self-assign verified status through this UI.
- PR #4 CI/browser acceptance was not confirmed by the available workflow lookup; hosted runtime smoke testing remains outstanding.
- No Render service for this repository is provisioned and there is no public live URL yet. The current Blueprint uses paid Starter plans; review cost and approve provisioning before applying it.


## Latest implementation update — 2026-12-19

The current main branch includes the authentication callback fix and the P4 profile-management UI. A personal job-tracker implementation is under review in [PR #10](https://github.com/mati-tech/mati-tech-job/pull/10) (not yet merged or deployed). It adds a private manual job inbox and application-status tracker, backed by a user-scoped tracked_jobs table and RLS. Automatic job-source ingestion, matching, CV storage and application-material generation remain future work.
