# Mati-Tech Jobs

A multi-user job-search workspace for IT/software roles: discover jobs from permitted sources, understand fit, keep truthful profile facts and CVs, and track applications. It is a personal assistant, not a mass-application bot.

> **AI agents and contributors:** start with [`AGENT.md`](AGENT.md). It has the current state, rules, commands and the prioritised task backlog.

## Status (2026-12-19)

| Works today | In review | Not built yet |
|---|---|---|
| Email/password sign-up and sign-in | | Scheduled discovery, matching |
| Vetted employer-board registry, shared job storage, one-shot ingestion worker | Discover page merged; hosted migrations and source approvals remain pending | |
| Private profile, career facts, job preferences | Private CV library implementation in review; hosted migration and web secret remain pending | AI drafting, application materials |
| Reproducible npm installs, ESLint and Ruff CI | | |
| Manual job tracker with statuses, search and filters | | Frontend unit tests and E2E tests |
| Greenhouse and Lever read connectors, including 404 handling and pacing | | |

The development preview runs on Render's free tier at https://mati-tech-jobs-web-4brd.onrender.com (it sleeps when idle). There is no production deployment.

## Stack

| Layer | Technology |
|---|---|
| Web | Next.js 16 (App Router, server actions), React 19, TypeScript, Tailwind CSS 4 |
| API / worker | Python 3.12, FastAPI, httpx |
| Data / auth | Supabase PostgreSQL + Auth, Row Level Security, pgTAP tests |
| Hosting | Render (web + API, free plan), Supabase project `mati-tech-job-dev` |
| CI | GitHub Actions: web typecheck/build, API pytest, local-Supabase migrations + pgTAP |

## Repository layout

| Path | What |
|---|---|
| `apps/web` | Next.js frontend |
| `apps/api` | FastAPI service and `app/discovery` (connectors, registry, worker) |
| `supabase/migrations`, `supabase/tests` | SQL migrations and pgTAP tests |
| `AGENT.md` | State, rules, backlog: **read first** |
| `improvement.md` | Findings and test checklists |
| `product_spec.md` | Product and UX specification |
| `docs/CHANGELOG.md` | One line per merged PR |
| `render.yaml` | Render Blueprint |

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
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\Activate.ps1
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
cd apps/web && npm ci && npm run lint && npm run typecheck && npm run build
cd apps/api && python -m pip install -e ".[dev]" && ruff check . && ruff format --check . && python -m pytest
supabase db reset && supabase test db
```

## Environment

See `.env.example` and the table in `AGENT.md` §4. Supabase URL and publishable key are public by design. The **service-role key** is required by the discovery worker and, server-side only, the private CV upload/delete actions. Never put it in browser code, in a `NEXT_PUBLIC_*` variable, or in Git. The Render web service needs this secret configured before CV uploads/deletes can work.
