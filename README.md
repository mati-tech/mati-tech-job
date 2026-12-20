# Mati-Tech Jobs

A multi-user job-search workspace for IT/software roles: discover jobs from permitted sources, understand fit, keep truthful profile facts and CVs, and track applications. It is a personal assistant, not a mass-application bot.

> **Project progress:** see [PROJECT_STATUS.md](PROJECT_STATUS.md) for the concise progress snapshot, completed work, open release gates and operating guardrails.
>
> **AI agents and contributors:** start with [`AGENT.md`](AGENT.md). It has the current state, rules, commands and the prioritised task backlog.

## Status (2026-12-20)

| Works on `main` | In progress / gated | Remaining work |
|---|---|---|
| Email/password auth; private profile, career facts, preferences and guided completeness checklist (PR #34) | | Live employer-board ingestion after source review |
| Discover UI, Greenhouse/Lever connectors, shared storage, one-shot worker and explainable matching (PR #26) | GitHub Actions discovery workflow merged (PR #49), disabled by default | Reviewed/approved employer boards and scheduled ingestion |
| Safe registry CLI (PR #27); new sources and boards remain disabled pending review | CV retention decision documented: keep until user-initiated deletion; no automatic expiry | Malware scanning, backup/restore and access-token expiry verification |
| Private CV library, UUIDv4 validation, browser lifecycle/isolation, authenticated JSON account export and password-confirmed account deletion with verified CV cleanup (PRs #24, #29, #30, #32, #35) | | AI-assisted application materials and application workflow |
| Manual job tracker, search, filters, append-only status history, private preparation notes, next actions and follow-up overview (PRs #25, #40–#42, #45) | Hosted T-18 schema applied and verified on development; migration-history timestamp mismatch remains documented in `supabase/README.md` | Broader accessibility coverage and production release review |
| Core Playwright suite: signup, profile, tracker, CV lifecycle, export, account deletion, discovery safety/responsive checks and cross-account isolation; PR #53 adds CV upload validation cases | T-18 planning UI can use the hosted development schema; PR #45 fallback remains for environments without the fields | Production deployment and release/privacy review |

The development preview runs on Render's free tier at https://mati-tech-jobs-web-4brd.onrender.com (it sleeps when idle). Supabase development data is in `mati-tech-job-dev`; the discovery registry is currently empty, so the Discover UI does not yet have live employer-board listings. The GitHub Actions discovery workflow is present but its job is gated off unless an owner explicitly sets `JOB_DISCOVERY_ENABLED=true` and configures repository secrets; no source or board is enabled. There is no production deployment. Render auto-deploys from `main`; no manual deployment is part of the workflow.

## Stack

| Layer | Technology |
|---|---|
| Web | Next.js 16 (App Router, server actions), React 19, TypeScript, Tailwind CSS 4 |
| API / worker | Python 3.12, FastAPI, httpx |
| Data / auth | Supabase PostgreSQL + Auth, Row Level Security, pgTAP tests |
| Hosting | Render (web + API, free plan), Supabase project `mati-tech-job-dev` |
| CI | GitHub Actions: web lint/unit/typecheck/build, API lint/pytest, local-Supabase migrations + pgTAP, and Playwright browser smoke tests (T-11 core suite merged) |

## Repository layout

| Path | What |
|---|---|
| `apps/web` | Next.js frontend |
| `apps/api` | FastAPI service and `app/discovery` (connectors, registry, worker) |
| `supabase/migrations`, `supabase/tests` | SQL migrations and pgTAP tests |
| `AGENT.md` | State, rules, backlog: **read first** |
| `PROJECT_STATUS.md` | Concise project progress tracker |
| `improvement.md` | Findings and test checklists |
| `product_spec.md` | Product and UX specification |
| `docs/CHANGELOG.md` | One line per merged PR |

## Run locally

**Web** (Node.js 22+):

```bash
cd apps/web
npm ci
cp ../../.env.example .env.local   # fill in Supabase URL + publishable key
npm run dev                         # http://localhost:3000
```

**API** (Python 3.12):

```bash
cd apps/api
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\\Scripts\\Activate.ps1
python -m pip install -e ".[dev]"
uvicorn app.main:app --reload       # http://localhost:8000/docs
```

**Database tests** (Docker + Supabase CLI):

```bash
supabase start
supabase db reset
supabase test db
```

These use an isolated local stack and never touch the hosted project.

## Checks (same as CI)

```bash
cd apps/web && npm ci && npm run lint && npm run test:unit && npm run typecheck && npm run build
cd apps/api && python -m pip install -e ".[dev]" && ruff check . && ruff format --check . && python -m pytest
supabase db reset && supabase test db
cd apps/web && npm install --no-save @playwright/test@1.55.0 && npx playwright install chromium && npm run test:e2e
```

## Environment

See `.env.example` and the table in `AGENT.md` §4. Supabase URL and publishable key are public by design. The **service-role key** is required by the discovery worker and, server-side only, the private CV upload/delete actions. Never put it in browser code, in a `NEXT_PUBLIC_*` variable, or in Git. The Render web service needs this secret configured before CV uploads/deletes can work.
