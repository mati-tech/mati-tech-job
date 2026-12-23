# Mati-Tech Jobs

A multi-user job-search workspace for IT/software roles: discover jobs from permitted sources, understand fit, keep truthful profile facts and CVs, and track applications. It is a personal assistant, not a mass-application bot.

> **Project progress:** see [PROJECT_STATUS.md](PROJECT_STATUS.md) for the concise progress snapshot, completed work, open release gates and operating guardrails.
>
> **AI agents and contributors:** start with [`AGENT.md`](AGENT.md). It has the current state, rules, commands and the prioritised task backlog.

## Status (2026-12-23)

| Works on `main` | In progress / gated | Remaining work |
|---|---|---|
| Email/password auth; private profile, career facts, preferences and guided completeness checklist (PR #34) | | Live employer-board ingestion after source review |
| Discover UI, Greenhouse/Lever connectors, shared storage, one-shot worker, explainable matching (PR #26) and evidence-only profile skill mentions (PR #62) | GitHub Actions discovery workflow merged (PR #49), disabled by default | Reviewed/approved employer boards and scheduled ingestion |
| Safe registry CLI (PR #27); new sources and boards remain disabled pending review | CV retention decision documented: keep until user-initiated deletion; no automatic expiry | Malware scanning, backup/restore and access-token expiry verification |
| Private CV library, UUIDv4 validation, browser lifecycle/isolation, authenticated JSON account export and password-confirmed account deletion with verified CV cleanup (PRs #24, #29, #30, #32, #35) | | AI-assisted application materials and application workflow |
| Vacancy intake: paste vacancy text, review literal email addresses with source excerpts, and explicitly save a selected contact in private tracker notes (PRs #78–#79 merged) | Dedicated owner-scoped contact records and pgTAP isolation tests |
| Manual job tracker, search, filters, append-only status history, private preparation notes, next actions and follow-up overview (PRs #25, #40–#42, #45) | Hosted T-18 schema applied and verified on development; migration-history timestamp mismatch remains documented in `supabase/README.md` | Broader accessibility coverage and production release review |
| Workspace action-feedback polish (PR #89, open): shared pending buttons for sign-in and authenticated workspace actions, action-specific progress labels, disabled/aria-busy states and consistent keyboard/hover/pressed feedback | | |
| Core Playwright suite: signup, profile, tracker, CV lifecycle, export, account deletion, discovery safety/responsive checks, evidence-only skill mentions (PR #62), keyboard-operable match explanation (PR #66) and cross-account isolation; PR #53 adds CV upload validation cases | T-18 planning UI can use the hosted development schema; PR #45 fallback remains for environments without the fields | Production deployment and release/privacy review |

The development preview runs on Render's free tier at https://mati-tech-jobs-web-4brd.onrender.com (it sleeps when idle). Supabase development data is in `mati-tech-job-dev`; the discovery registry is currently empty, so the Discover UI does not yet have live employer-board listings. The GitHub Actions discovery workflow is present but its job is gated off unless an owner explicitly sets `JOB_DISCOVERY_ENABLED=true` and configures repository secrets; no source or board is enabled. There is no production deployment. Render auto-deploys from `main`; no manual deployment is part of the workflow.

## Career profiles, role-specific CVs and daily discovery

The intended next product journey is to turn a user's verified career history into a reusable evidence profile, map that evidence to relevant role families, maintain truthful role-specific CV versions, and surface suitable vacancies from approved sources.

### Career-path and CV workflow

- Use the [Mati-Tech Academy](https://github.com/mati-tech/mati-tech-academy) curriculum as a **role and skill taxonomy**: it can help organize target paths and identify relevant skills or learning topics.
- Treat Academy course availability, course content, and a user's personal completion as three different things. A course appearing in the Academy is **not** evidence that a user completed it or has the skill.
- Build a source-backed career profile from information the user explicitly supplies: employment, projects, education, credentials, languages, skills, and course completions. Preserve provenance and distinguish verified, user-entered, and unknown facts.
- Generate role-specific CV drafts only from that evidence. Never invent employers, dates, responsibilities, outcomes, technologies, certificates, language levels, or eligibility. Flag missing evidence instead of filling gaps.
- Organize CVs by role family and version, keep the original document unchanged, and let the user review and edit every draft before saving it as a CV.
- The number of role variants must follow the actual, useful role families supported by the evidence. Do not pad the library with near-duplicate CVs merely to hit a target count.

### Application tracker URL identity

The tracker keeps the original employer URL for display and application use, while PostgreSQL maintains a separate normalized identity for per-user duplicate detection. The identity ignores URL fragments and common tracking parameters (including `utm_*`, Greenhouse/Lever source tags and common click/referral IDs), treats the scheme and host as case-insensitive, and preserves path case and meaningful query parameters. This avoids treating distinct case-sensitive paths as the same vacancy while preventing tracking-only URL variants from being saved twice. The database trigger applies the same rule to manual tracker saves and Discover saves; the original URL is not rewritten.

### Daily job discovery

- The target experience is a daily refresh of relevant opportunities, with source, original employer link, freshness, location/work mode, and an explainable match breakdown.
- Discover compares the visible listing text with skills explicitly entered in the user's private profile and shows exact mentions only. An absent mention is never presented as a missing skill or qualification.
- Listings with the same normalized company, title and location but different canonical URLs are flagged as possible reposts; they remain separate and are never automatically hidden or merged (PR #63).
- Discovery must use only official APIs, licensed feeds, or employer ATS endpoints whose access and reuse have been reviewed. Public visibility alone is not permission to ingest or republish a listing.
- Keep unknown requirements unknown. Do not infer work authorization, sponsorship, language level, salary, or seniority when the listing or profile does not establish them.
- Treat remote workplace type and applicant-country eligibility as separate facts. A `remote` label is not proof of worldwide hiring. The T-32 schema stores `unknown` by default; only a dated source URL can support `worldwide` or `restricted`, and restricted listings carry an explicit country allow-list. Eligibility evidence is displayed separately from work authorization.
- Daily discovery may run automatically only after the owner has reviewed and enabled the relevant sources/boards and explicitly enabled the schedule. It must remain safe to pause.
- Job discovery and CV drafting do not authorize an application. **Every employer application submission and employer communication requires the user's explicit approval for that specific action.**


### How job discovery and matching are intended to work

The discovery pipeline separates **finding vacancies**, **checking their quality and eligibility**, and **matching them to a candidate**. A relevant title or keyword is not enough to call a vacancy suitable.

1. **Expand career paths into search concepts.** The Academy's 77 paths provide the role taxonomy. Each path can be associated with related job titles, skill concepts, seniority levels and employment types. For example, a backend path may cover Backend Engineer, API Developer and relevant Software Engineer vacancies. Search expansion improves recall; it does not itself establish a match.
2. **Collect from reviewed sources.** The source registry is the allow-list for employer career boards and ATS feeds. Connectors may retrieve published vacancies only where access and intended reuse have been reviewed. Candidate sources stay disabled until that review and owner approval are complete. Public visibility or technical API access alone is not permission to aggregate, retain or republish job data.
3. **Normalize each listing.** Map provider-specific fields into a common record: employer, title, description, original application URL, location, remote/work mode, employment type, salary (when supplied), publication/update dates and source provenance. Preserve the original employer link and do not invent missing fields.
4. **Verify and quality-check.** Check source identity, application destination, freshness and available vacancy status. Record uncertainty explicitly. A returned API record or reachable page alone does not prove that a role is still accepting applications. Possible reposts are flagged conservatively; listings remain separate and visible.
5. **Apply eligibility gates before ranking.** Evaluate whether the role is open, its work mode and location are compatible, the employer accepts applicants from the candidate's country, and mandatory requirements are established. Remote does not mean worldwide. Unknown work authorization, sponsorship, language, salary or seniority must remain unknown rather than being guessed.
6. **Calculate an explainable match.** Compare job requirements and responsibilities with the candidate's explicitly supplied profile facts and relevant career paths. The existing baseline matching is explainable and unknown-aware. Future scoring can combine skill compatibility, responsibilities, experience/seniority, career-path relevance and work preferences, but weights must be validated before being treated as production policy. Missing profile evidence is not proof that a candidate lacks a skill.
7. **Present results and support follow-through.** Show the employer/source, original application link, freshness, location/eligibility details, match reasons and unresolved questions. Candidates can save opportunities to the private tracker and manage application status. Discovery never submits an application or contacts an employer.

#### Search cadence and operating modes

- **Scheduled discovery:** the intended experience is a daily refresh, but it can run only after the relevant sources/boards have been reviewed and enabled and the owner has explicitly enabled the schedule.
- **Manual discovery:** a user-triggered search can run when the product's approved source configuration supports it; it must use the same source, permission, verification and eligibility rules.
- **Re-verification:** recent listings should be checked for closure or changes, with older listings periodically rechecked. Stale or unverifiable vacancies should be labelled accordingly rather than presented as confirmed open roles.

The target coverage includes international remote roles and Germany-based opportunities, across relevant career paths and junior, graduate, internship, mid-level and senior opportunities, plus full-time, part-time and contract work. Actual geographic coverage depends on each employer's documented country eligibility and the approved source inventory.

The following is a **proposed conceptual scoring breakdown, not a deployed set of weights**: skills, role responsibilities, experience/seniority, career-path relevance and work preferences. Eligibility checks should not be hidden inside a score: an ineligible or unverified role must be clearly identified regardless of its apparent skill match.

### Implementation boundary

The CV library, profile foundation, discovery connectors, ingestion worker, Discover UI, and baseline matching exist. Hosted development currently has eight owner-approved Greenhouse boards and 11 listings loaded from cached snapshots; continuous freshness is not yet verified, and the scheduled GitHub Actions workflow remains disabled by default. A missing hosted eligibility schema was applied on 2026-12-23; all 11 existing listings remain eligibility-unknown until evidence is collected. AI-assisted CV tailoring/application materials are not implemented. This README describes the intended workflow and verified development state, not production readiness. See [AGENT.md](AGENT.md) and [PROJECT_STATUS.md](PROJECT_STATUS.md) for release gates.

Remote workplace type and applicant-country eligibility are separate. A `remote` label does not mean worldwide hiring: listings default to `unknown`, and `worldwide` / `restricted` states require dated HTTPS evidence; restricted listings require an explicit eligible-country list. Discover shows the recorded evidence rather than inferring visa, work authorization or sponsorship.

Role, seniority and country comparisons use normalized whole-phrase boundaries rather than substring matches, avoiding false positives such as `Java` matching `JavaScript`; punctuation-sensitive terms such as `C++` and `C#` remain distinct.

## Web security

The Next.js response layer sets baseline browser security headers: MIME sniffing protection, clickjacking protection, strict-origin referrer handling, disabled unused camera/microphone/geolocation APIs, and HSTS for HTTPS. A Content Security Policy is intentionally not claimed until inline assets and Supabase authentication flows are audited.

## Stack

| Layer | Technology |
|---|---|
| Web | Next.js 16 (App Router, server actions), React 19, TypeScript, Tailwind CSS 4 |
| API / worker | Python 3.12, FastAPI, httpx |
| Data / auth | Supabase PostgreSQL + Auth, Row Level Security, pgTAP tests |
| Hosting | Render (web + API, free plan), Supabase project `mati-tech-job-dev` |
| CI | GitHub Actions: web lint/unit/typecheck/build, API lint/pytest, local-Supabase migrations + pgTAP, and Playwright browser smoke tests (T-11 core suite merged) |

## Project handoff and priorities

The current engineering state and contributor rules are in [AGENT.md](AGENT.md). The ranked blockers, recommended sequence and acceptance criteria for the next coding agent are in [docs/NEXT_AGENT_HANDOFF.md](docs/NEXT_AGENT_HANDOFF.md); tracked gaps are in [improvement.md](improvement.md).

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
| `docs/PATH_TO_USEFUL.md` | Shortest realistic route from empty Discover to real, usable job listings |
| `docs/starter-boards.json` | Curated starter employer boards (Germany / EU-remote / junior-friendly), verified vs candidate |
| `docs/discovery-activation-runbook.md` | How to see real jobs: local demo and the hosted dev activation sequence |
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


### Browser security headers

The Next.js web app sends baseline response headers for MIME-sniffing protection, clickjacking protection, strict-origin referrer handling, disabled unused camera/microphone/geolocation permissions, and HSTS on HTTPS deployments. Playwright asserts the exact values. Content Security Policy (CSP) is intentionally not claimed or enabled until inline asset and Supabase authentication flows receive a dedicated compatibility audit.


### Vacancy expiry versus source data retention

A source's retention_days is a data-storage limit, not a vacancy closing date. Discovery stores that deadline separately as retention_expires_at; expires_at remains unknown unless an employer-provided closing date is available. The worker purges shared listing rows after their retention deadline, while saved personal tracker records remain and lose only their optional discovered-listing reference. The migration is code-reviewed and tested locally; hosted application remains separately gated.


### UI update in progress
PR [#89](https://github.com/mati-tech/mati-tech-job/pull/89) adds immediate submit feedback and a visual refinement pass for workspace cards, forms and responsive layouts. It is not yet merged or deployed; see `PROJECT_STATUS.md` for verification state.
