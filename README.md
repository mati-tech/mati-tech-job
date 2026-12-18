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
- **P3 authentication and profile data:** merged in [PR #2](https://github.com/mati-tech/mati-tech-job/pull/2) and [PR #3](https://github.com/mati-tech/mati-tech-job/pull/3). Email/password auth, request-time session refresh, protected dashboard, profile/facts/preferences schema and owner-scoped RLS are implemented.
- **P3 profile management UI:** merged in [PR #4](https://github.com/mati-tech/mati-tech-job/pull/4). Profile fields, preferences and career-fact CRUD are implemented with authenticated server actions. PR #4 CI and database tests passed (runs 50372912176 and 50372912175).
- **P4 ingestion:** implementation in progress on `feat/p4-job-ingestion`: permission-gated Greenhouse/Lever read-only adapters, normalized job model, shared catalogue migration, deduplicating upsert, worker CLI, mocked tests and proposed six-hour Render cron. No boards are pre-approved or enabled.
- **P4 remaining:** CI/pgTAP verification, explicit source-specific permission evidence, development migration application, worker schedule deployment and stale-job closure. User-facing search is P5.
- **Still outstanding:** private CV storage, public Auth HTTP signup coverage, existing-user backfill preservation, Auth-user deletion cascade, matching and application workflows.
- **Development database:** isolated Supabase project `mati-tech-job-dev` contains the P3 profile schema. P4 migration is in the feature branch and has not been applied to the hosted project.
- **Deployment:** no production deployment has been performed.

See `AGENT.md` for the phase plan and `improvement.md` for known risks and QA tasks.
