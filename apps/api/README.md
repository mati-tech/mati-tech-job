# Mati-Tech Jobs API and discovery worker

Python 3.12 package with two parts:

| Part | Entry point | Purpose |
|---|---|---|
| FastAPI web service | `app/main.py` → `uvicorn app.main:app` | Only `/health` and `/api/v1` today. Deployed on Render (free). Any future endpoint must verify the Supabase JWT and must not trust a client-supplied user ID. |
| Discovery package | `app/discovery/` → `python -m app.discovery.worker` | Fetches approved employer boards (Greenhouse, Lever) and upserts shared listings. See [`app/discovery/README.md`](app/discovery/README.md). |

## Setup

```bash
cd apps/api
python -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
```

## Run

```bash
uvicorn app.main:app --reload      # http://localhost:8000/docs, /health
```

## Test

```bash
python -m pytest
```

Tests mock HTTP with `httpx.MockTransport` and never reach the network or a real database. Keep it that way: new connector or repository code needs mocked tests.

## Environment

| Variable | Needed by |
|---|---|
| `WEB_ORIGIN` | FastAPI CORS (comma-separated origins) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | discovery worker; the web app also uses the service-role key server-side for private CV upload/delete operations (secret; never commit) |
| `DISCOVERY_STALE_AFTER_DAYS` (default 14), `LOG_LEVEL` | discovery worker |

Pin dependency versions in `pyproject.toml`. Python is restricted to `>=3.12,<3.13`.
