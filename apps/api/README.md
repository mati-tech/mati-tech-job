# Mati-Tech Jobs API

FastAPI service and server-side job ingestion worker for the Mati-Tech Jobs platform.

## Local development

Requires Python 3.12.

```bash
cd apps/api
python -m venv .venv
python -m pip install -e ".[dev]"
uvicorn app.main:app --reload
```

- Health check: http://localhost:8000/health
- API root: http://localhost:8000/api/v1
- OpenAPI docs: http://localhost:8000/docs

## Ingestion worker

The worker is separate from public API routes. It requires server-only `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` environment variables and runs with `python -m app.ingestion.cli`.

Only source rows with `permission_status=approved` and `is_enabled=true` are loaded. Approval requires a documented permission basis and HTTPS terms URL. Greenhouse and Lever adapters use documented read-only public job-board/postings endpoints; they do not call application submission endpoints. Public endpoint availability is not a redistribution licence. Keep sources disabled until applicable rights and retention rules are reviewed and recorded.

The worker uses bounded retry/backoff, rejects redirects, validates board identifiers, isolates per-source failures and upserts by the unique (source, provider job ID) key. Descriptions and raw provider payloads are untrusted external input; sanitize HTML before display.

## Tests

Run `python -m pytest`. Tests use mocked HTTP responses and do not contact live job boards or Supabase. The hosted database migration is not applied by API tests.
