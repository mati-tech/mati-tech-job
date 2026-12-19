# Mati-Tech Jobs API

FastAPI service and scheduled public job-board ingestion worker for the Mati-Tech Jobs platform.

## Local development

Requires Python 3.12.

```bash
cd apps/api
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
python -m pip install -e ".[dev]"
uvicorn app.main:app --reload
```

- Health check: http://localhost:8000/health
- API root: http://localhost:8000/api/v1
- OpenAPI docs: http://localhost:8000/docs

## Tests

```bash
python -m pytest
```

## Scheduled public job discovery

The worker is run daily by `.github/workflows/job-discovery.yml` at 06:15 UTC. It uses GitHub Actions rather than a Render Cron service, avoiding an additional Render cron-service charge. The workflow is disabled until repository variables and secrets are configured.

Required GitHub repository configuration:

- Secret `SUPABASE_URL`: the hosted development Supabase project URL.
- Secret `SUPABASE_SERVICE_ROLE_KEY`: the project service-role key. Store only as a GitHub Actions secret; never commit it or expose it to the browser.
- Variable `JOB_DISCOVERY_ENABLED`: set to `true` only after the migration is applied and source configuration has been reviewed.
- Variable `JOB_DISCOVERY_SOURCES_JSON`: JSON array of approved public employer-board sources.

Example shape (replace placeholders with employer board identifiers after reviewing each source's terms):

```json
[
  {
    "provider": "greenhouse",
    "board": "employer-board-token",
    "company": "Employer name",
    "region": "GB",
    "permission_basis": "public_board_api",
    "terms_url": "https://employer.example/terms",
    "permission_reviewed_at": "2026-12-19"
  },
  {
    "provider": "lever",
    "board": "employer-site-token",
    "company": "Employer name",
    "region": "EU",
    "permission_basis": "public_board_api",
    "terms_url": "https://employer.example/terms",
    "permission_reviewed_at": "2026-12-19"
  }
]
```

Supported adapters currently read published job listings from the Greenhouse Job Board API and Lever Postings API. Each source is a company-specific public board; this is not a global search API. Every configured source must include an HTTPS terms URL and the date the owner reviewed permission for the intended reuse. The worker makes read-only GET requests, does not submit applications, validates board identifiers, normalizes public fields, upserts by source/job ID, records run health, and marks jobs absent from a successfully fetched complete board response as expired. A failed board does not stop other boards.

Run locally from `apps/api` after configuring the three environment values:

```bash
python -m app.discovery.run
```

The worker writes using the service-role key. It must only run in trusted server-side automation. The discovered catalogue is readable by authenticated users; source configuration and ingestion run records are not exposed to client roles. Personal saved jobs remain in the owner-scoped `tracked_jobs` table.

The schedule is UTC and runs daily. No source is configured by default, so no vacancies are collected until approved board identifiers are added.