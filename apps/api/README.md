# Mati-Tech Jobs API

FastAPI service for the Mati-Tech Jobs platform.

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

The current API is a foundation only. Authentication, database access and product endpoints are added in later phases.
