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

## Current implementation status — 2026-12-19

- **Foundation and authentication:** merged into `main`. Email/password authentication, confirmation callback handling, session refresh and protected dashboard access are implemented. The deployed callback redirect fix uses the configured public site URL rather than an internal proxy origin.
- **Profile data and management:** profile, career facts and preferences are persisted in Supabase with owner-scoped RLS. The profile management UI is merged.
- **Development deployment:** Render frontend and API services are provisioned on the free tier. The frontend is available at https://mati-tech-jobs-web-4brd.onrender.com. The authentication callback fix is deployed. Free-tier sleeping and resource limits apply.
- **Personal job tracker:** [PR #10](https://github.com/mati-tech/mati-tech-job/pull/10) is merged. Its `tracked_jobs` migration is applied to the hosted development Supabase project; the feature has not been deployed.
- **Still outstanding:** private CV storage, Auth lifecycle edge-case tests, automatic job-source ingestion, explainable matching, application-material generation and full application workflows.
- **Deployment boundary:** the current Render deployment is a development/staging environment, not a claim of production readiness. Do not apply pending migrations or deploy release changes without explicit approval.

See `AGENT.md` for architecture and handoff rules, and `improvement.md` for QA, security and improvement tracking.

## Latest implementation update — 2026-12-19

The current main branch includes working authentication, the P4 profile-management UI, and the deployed authentication callback redirect fix. The development frontend is https://mati-tech-jobs-web-4brd.onrender.com.

The personal job tracker in [PR #10](https://github.com/mati-tech/mati-tech-job/pull/10) is merged to `main`. Its migration is applied to hosted development Supabase (project `mati-tech-job-dev`); the feature is not deployed. It adds a private manual job inbox and application-status tracker, backed by a user-scoped `tracked_jobs` table and RLS. Automatic job-source ingestion, matching, CV storage and application-material generation remain future work.


## PR #10 verification update — 2026-12-19

The final PR #10 head `bc244e4b48d0841a353d9778113071164c3f23d8` passed frontend/API CI and both isolated Supabase migration/pgTAP workflows. PR #10 was squash-merged as `b052351ee9ddc9e23be72fb658d1c3224252cb44`. The hosted development migration was applied and catalog-verified; browser acceptance remains outstanding and the feature is not deployed.


## P6 — Scheduled public job discovery (implementation PR)

Branch `feat/scheduled-job-discovery` adds a daily GitHub Actions workflow (06:15 UTC), a trusted Python ingestion worker, Greenhouse and Lever public-board adapters, a shared discovered-job catalogue, run/source observability, and an authenticated discovery page with save-to-private-tracker actions.

The schedule is gated by repository variable `JOB_DISCOVERY_ENABLED=true`. It also requires repository secret `SUPABASE_URL`, secret `SUPABASE_SERVICE_ROLE_KEY`, and variable `JOB_DISCOVERY_SOURCES_JSON`. No board sources are configured by default. Source-specific terms and permitted reuse must be reviewed before adding each employer board. The worker only performs read-only GET requests; it does not submit applications.

The new migration is `supabase/migrations/20261219120000_scheduled_job_discovery.sql`. It creates `job_sources`, `job_ingestion_runs`, and `discovered_jobs`. Authenticated users can read the shared public listing catalogue; only trusted server-side service-role automation can write it. Private user tracking continues to use `tracked_jobs`.

The worker is scheduled through GitHub Actions rather than a Render Cron service to avoid adding a separate Render cron-service charge. The migration has not been applied to hosted Supabase, the workflow has not been enabled, and no Render deployment has been performed.