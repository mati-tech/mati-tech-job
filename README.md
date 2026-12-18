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
| Quality | GitHub Actions, TypeScript checks, Pytest |

## Repository layout

- `apps/web` — Next.js frontend.
- `apps/api` — FastAPI backend.
- `AGENT.md` — project architecture, phases and agent handoff rules.
- `product_spec.md` — product requirements and UX specification.
- `improvement.md` — QA, security and improvement register.
- `render.yaml` — Render Blueprint for web and API services.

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

## Environment setup

Copy the values from `.env.example` into the appropriate local environment files and Render service settings. Supabase URL and publishable key are required for Supabase integration. Never expose a Supabase service-role/secret key in browser code or a `NEXT_PUBLIC_*` variable.

## Current implementation status

The P2 foundation is merged into `main` through PR #1 (merge commit `654faaff94cc99733eafeaf3e521a865c798c539`). It includes the responsive dashboard shell, theme toggle, illustrative non-live job cards, Supabase SSR client factories, FastAPI health endpoints, API tests, CI workflow and Render Blueprint. The PR #1 web and API CI jobs passed. Initial Supabase email authentication is proposed in open draft PR #2, but its latest CI run failed during the Next.js production build; that work is not merged. Live Supabase configuration, database schema/RLS, job sources, real matching, CV storage and application workflows remain unimplemented.

See `AGENT.md` for the phase plan and `improvement.md` for known risks and QA tasks.


### Latest GitHub status — 2026-12-18

- **Merged:** [PR #1 — P2 foundation](https://github.com/mati-tech/mati-tech-job/pull/1), commit `654faaff94cc99733eafeaf3e521a865c798c539`.
- **Open draft:** [PR #2 — P3 Supabase authentication](https://github.com/mati-tech/mati-tech-job/pull/2). Its latest CI run (`50280306539`) passed API tests and web typecheck but failed the web production build.
- **Not deployed:** no Render production deployment has been run.
- **Not configured:** no Supabase project has been selected or modified.


## Current implementation status

- **P2 foundation:** merged in PR #1.
- **P3 authentication:** merged in PR #2; email/password sign-in/up, callback handling, request-time session refresh and protected dashboard are implemented.
- **P3 profile data:** merged in PR #3; profile, career facts and job preferences tables have owner-scoped RLS, signup trigger/backfill and pgTAP coverage.
- **P3 profile management UI:** in draft PR #4; editable profile fields, preferences and career-fact management are implemented with authenticated server actions. CI is pending.
- **Still outstanding:** private CV storage, additional Auth lifecycle tests (public signup, backfill preservation, user-deletion cascade), job ingestion, search/matching and application workflows.

See `AGENT.md` for the phase plan and `improvement.md` for known risks and QA tasks.

### Latest GitHub status — 2026-12-18

- **Merged:** [PR #1 — P2 foundation](https://github.com/mati-tech/mati-tech-job/pull/1).
- **Merged:** [PR #2 — P3 Supabase authentication](https://github.com/mati-tech/mati-tech-job/pull/2), commit `d25aedbe3155850662a68bc9a794770e757ca9fa`.
- **Merged:** [PR #3 — P3 profile schema and RLS](https://github.com/mati-tech/mati-tech-job/pull/3), commit `2042ca12d6a3161a3dcad486c1922631f227e968`.
- **Open draft:** [PR #4 — Profile management UI](https://github.com/mati-tech/mati-tech-job/pull/4); awaiting CI verification.
- **Deployment:** no production deployment has been performed.
- **Development database:** isolated Supabase project `mati-tech-job-dev` contains the profile schema; production remains untouched.
