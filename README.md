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

The initial foundation includes the responsive dashboard shell, theme toggle, illustrative non-live job cards, Supabase SSR client factories, FastAPI health endpoints, basic API tests, CI workflow and Render Blueprint. P3 adds email/password sign-up and sign-in, email confirmation callback, session refresh proxy, protected dashboard and sign-out. The Supabase project has not yet been selected/configured, so authentication has not been end-to-end tested. Database schema/RLS, live job sources, real matching, CV storage and application workflows are not implemented yet.

See `AGENT.md` for the phase plan and `improvement.md` for known risks and QA tasks.
