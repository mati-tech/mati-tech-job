"""Scheduled, read-only ingestion from configured public ATS job boards.

Only fixed provider API hosts are contacted. Board identifiers are validated,
source configuration requires an explicit public-board permission basis, and
writes go through Supabase PostgREST using a server-side service-role secret.
"""
from __future__ import annotations

import html
import json
import os
import re
import uuid
from datetime import datetime, timezone
from html.parser import HTMLParser
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen


BOARD_PATTERN = re.compile(r"^[A-Za-z0-9._-]{1,120}$")
USER_AGENT = "MatiTechJobDiscovery/1.0 (+https://github.com/mati-tech/mati-tech-job)"
BATCH_SIZE = 100


class TextExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []

    def handle_data(self, data: str) -> None:
        cleaned = " ".join(data.split())
        if cleaned:
            self.parts.append(cleaned)


def plain_text(value: Any) -> str | None:
    if not isinstance(value, str) or not value.strip():
        return None
    parser = TextExtractor()
    parser.feed(html.unescape(value))
    text = " ".join(parser.parts)
    return text[:20000] or None


def parse_datetime(value: Any, *, milliseconds: bool = False) -> str | None:
    if value is None:
        return None
    try:
        if isinstance(value, (int, float)):
            seconds = value / 1000 if milliseconds else value
            parsed = datetime.fromtimestamp(seconds, tz=timezone.utc)
        elif isinstance(value, str):
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
            if parsed.tzinfo is None:
                parsed = parsed.replace(tzinfo=timezone.utc)
        else:
            return None
        return parsed.astimezone(timezone.utc).isoformat()
    except (ValueError, OverflowError, OSError):
        return None


def infer_work_mode(location: str | None) -> str | None:
    value = (location or "").lower()
    if "remote" in value:
        return "remote"
    if "hybrid" in value:
        return "hybrid"
    if any(term in value for term in ("on-site", "onsite", "on site")):
        return "onsite"
    return None


def normalize_job(provider: str, item: dict[str, Any], source: dict[str, str]) -> dict[str, Any] | None:
    if provider == "greenhouse":
        external_id = str(item.get("id") or "").strip()
        title = item.get("title")
        url = item.get("absolute_url")
        location_obj = item.get("location") or {}
        location = location_obj.get("name") if isinstance(location_obj, dict) else None
        description = plain_text(item.get("content"))
        # Greenhouse exposes updated_at, not a reliable original publication date.
        published_at = None
        employment_type = None
        department = None
    elif provider == "lever":
        external_id = str(item.get("id") or "").strip()
        title = item.get("text")
        url = item.get("hostedUrl")
        categories = item.get("categories") or {}
        location = categories.get("location") if isinstance(categories, dict) else None
        employment_type = categories.get("commitment") if isinstance(categories, dict) else None
        department = categories.get("team") if isinstance(categories, dict) else None
        description = plain_text(item.get("descriptionPlain"))
        if not description and isinstance(item.get("lists"), list):
            description = plain_text(" ".join(
                str(section.get("content") or "")
                for section in item["lists"] if isinstance(section, dict)
            ))
        published_at = parse_datetime(item.get("createdAt"), milliseconds=True)
    else:
        raise ValueError(f"Unsupported provider: {provider}")

    if not external_id or not isinstance(title, str) or not title.strip():
        return None
    if not isinstance(url, str) or not url.startswith("https://"):
        return None
    if len(url) > 2048:
        return None

    location_text = str(location).strip()[:500] if location else None
    return {
        "source_key": f"{provider}:{source['board']}",
        "external_id": external_id[:180],
        "title": title.strip()[:300],
        "company": source["company"][:180],
        "original_url": url,
        "location": location_text,
        "work_mode": infer_work_mode(location_text),
        "employment_type": str(employment_type)[:180] if employment_type else None,
        "department": str(department)[:180] if department else None,
        "description": description,
        "published_at": published_at,
        "status": "active",
    }


def validate_sources(raw: str) -> list[dict[str, str]]:
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise ValueError("JOB_DISCOVERY_SOURCES_JSON must be valid JSON") from exc
    if not isinstance(parsed, list):
        raise ValueError("JOB_DISCOVERY_SOURCES_JSON must be a JSON array")

    sources: list[dict[str, str]] = []
    seen: set[str] = set()
    for entry in parsed:
        if not isinstance(entry, dict):
            raise ValueError("Each job source must be an object")
        provider = str(entry.get("provider", "")).lower()
        board = str(entry.get("board", "")).strip()
        company = str(entry.get("company", "")).strip()
        permission = str(entry.get("permission_basis", ""))
        terms_url = str(entry.get("terms_url", "")).strip()
        reviewed_at = str(entry.get("permission_reviewed_at", "")).strip()
        region = str(entry.get("region", "")).strip()
        if provider not in {"greenhouse", "lever"}:
            raise ValueError("Supported providers are greenhouse and lever")
        if not BOARD_PATTERN.fullmatch(board):
            raise ValueError(f"Invalid board identifier for {provider}")
        if not company or len(company) > 180:
            raise ValueError("Every source needs a company name (max 180 characters)")
        if permission != "public_board_api":
            raise ValueError("Every source requires permission_basis=public_board_api")
        if not terms_url.startswith("https://") or len(terms_url) > 2048:
            raise ValueError("Every source requires an HTTPS terms_url")
        try:
            datetime.strptime(reviewed_at, "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError("Every source requires permission_reviewed_at in YYYY-MM-DD format") from exc
        if len(region) > 80:
            raise ValueError("Region must be at most 80 characters")
        key = f"{provider}:{board}"
        if key in seen:
            continue
        seen.add(key)
        sources.append({
            "provider": provider,
            "board": board,
            "company": company,
            "region": region,
            "permission_basis": permission,
            "terms_url": terms_url,
            "permission_reviewed_at": reviewed_at,
        })
    return sources


class SupabaseRest:
    def __init__(self, base_url: str, service_key: str) -> None:
        self.base_url = base_url.rstrip("/")
        self.service_key = service_key

    def request(self, method: str, table: str, *, query: dict[str, str] | None = None,
                body: Any = None, prefer: str | None = None) -> Any:
        url = f"{self.base_url}/rest/v1/{table}"
        if query:
            url += "?" + urlencode(query)
        data = None if body is None else json.dumps(body).encode("utf-8")
        headers = {
            "apikey": self.service_key,
            "Authorization": f"Bearer {self.service_key}",
            "Accept": "application/json",
            "Content-Type": "application/json",
        }
        if prefer:
            headers["Prefer"] = prefer
        request = Request(url, data=data, headers=headers, method=method)
        try:
            with urlopen(request, timeout=30) as response:
                payload = response.read()
                return json.loads(payload.decode("utf-8")) if payload else None
        except HTTPError as exc:
            detail = exc.read(1000).decode("utf-8", errors="replace")
            raise RuntimeError(f"Supabase {table} request failed ({exc.code}): {detail}") from exc
        except (URLError, TimeoutError) as exc:
            raise RuntimeError(f"Supabase {table} request failed: {type(exc).__name__}") from exc

    def upsert(self, table: str, rows: list[dict[str, Any]], conflict: str) -> None:
        if not rows:
            return
        self.request(
            "POST", table, query={"on_conflict": conflict}, body=rows,
            prefer="resolution=merge-duplicates,return=minimal",
        )

    def patch(self, table: str, query: dict[str, str], body: dict[str, Any]) -> Any:
        return self.request("PATCH", table, query=query, body=body, prefer="return=representation")


def fetch_board(source: dict[str, str]) -> list[dict[str, Any]]:
    provider, board = source["provider"], source["board"]
    if provider == "greenhouse":
        url = f"https://boards-api.greenhouse.io/v1/boards/{quote(board, safe='')}/jobs?content=true"
    elif provider == "lever":
        url = f"https://api.lever.co/v0/postings/{quote(board, safe='')}?mode=json"
    else:
        raise ValueError("Unsupported provider")

    request = Request(url, headers={"Accept": "application/json", "User-Agent": USER_AGENT})
    try:
        with urlopen(request, timeout=30) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        raise RuntimeError(f"{provider} board returned HTTP {exc.code}") from exc
    except (URLError, TimeoutError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise RuntimeError(f"{provider} board request failed: {type(exc).__name__}") from exc

    if provider == "greenhouse":
        jobs = payload.get("jobs", []) if isinstance(payload, dict) else []
    else:
        jobs = payload if isinstance(payload, list) else []
    if not isinstance(jobs, list):
        raise RuntimeError(f"{provider} returned an unexpected response")
    return [item for item in jobs if isinstance(item, dict)]


def run_ingestion() -> dict[str, int | str]:
    base_url = os.environ.get("SUPABASE_URL", "").strip()
    service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not base_url.startswith("https://") or not service_key:
        raise RuntimeError("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required")

    sources = validate_sources(os.environ.get("JOB_DISCOVERY_SOURCES_JSON", "[]"))
    db = SupabaseRest(base_url, service_key)
    run_id = str(uuid.uuid4())
    started = datetime.now(timezone.utc)
    started_iso = started.isoformat()
    db.request("POST", "job_ingestion_runs", body={
        "id": run_id, "started_at": started_iso,
        "status": "running", "source_count": len(sources),
    }, prefer="return=minimal")

    fetched_count = upserted_count = expired_count = error_count = 0
    errors: list[str] = []
    for source in sources:
        key = f"{source['provider']}:{source['board']}"
        source_url = (
            f"https://boards.greenhouse.io/{source['board']}"
            if source["provider"] == "greenhouse"
            else f"https://jobs.lever.co/{source['board']}"
        )
        source_row = {
            "source_key": key,
            "provider": source["provider"],
            "board_token": source["board"],
            "company_name": source["company"],
            "region": source["region"] or None,
            "source_url": source_url,
            "permission_basis": source["permission_basis"],
            "terms_url": source["terms_url"],
            "permission_reviewed_at": source["permission_reviewed_at"],
            "enabled": True,
        }
        try:
            db.upsert("job_sources", [source_row], "source_key")
            raw_jobs = fetch_board(source)
            normalized = [
                row for item in raw_jobs
                if (row := normalize_job(source["provider"], item, source)) is not None
            ]
            if raw_jobs and not normalized:
                raise RuntimeError("board returned listings but none matched the supported schema; refusing to expire existing jobs")
            for row in normalized:
                row["last_seen_at"] = started_iso
            fetched_count += len(raw_jobs)
            for offset in range(0, len(normalized), BATCH_SIZE):
                batch = normalized[offset:offset + BATCH_SIZE]
                db.upsert("discovered_jobs", batch, "source_key,external_id")
                upserted_count += len(batch)
            # A source listing absent from a complete public-board response is
            # marked expired only after this source was fetched and normalized.
            expired_rows = db.patch("discovered_jobs", {
                "source_key": f"eq.{key}",
                "last_seen_at": f"lt.{started_iso}",
                "status": "eq.active",
            }, {"status": "expired"})
            expired_count += len(expired_rows or [])
            db.patch("job_sources", {"source_key": f"eq.{key}"}, {
                "last_success_at": datetime.now(timezone.utc).isoformat(),
                "last_error_at": None,
                "last_error": None,
            })
        except Exception as exc:  # isolate failures; other boards still run
            error_count += 1
            safe_error = str(exc).replace(service_key, "[redacted]")[:400]
            errors.append(f"{key}: {safe_error}")
            try:
                db.patch("job_sources", {"source_key": f"eq.{key}"}, {
                    "last_error_at": datetime.now(timezone.utc).isoformat(),
                    "last_error": safe_error,
                })
            except Exception:
                pass

    status = "skipped" if not sources else ("failed" if error_count == len(sources) else ("partial" if error_count else "succeeded"))
    finished_iso = datetime.now(timezone.utc).isoformat()
    db.patch("job_ingestion_runs", {"id": f"eq.{run_id}"}, {
        "finished_at": finished_iso,
        "status": status,
        "fetched_count": fetched_count,
        "upserted_count": upserted_count,
        "expired_count": expired_count,
        "error_count": error_count,
        "error_summary": "\n".join(errors)[:4000] or None,
    })
    return {
        "status": status, "sources": len(sources), "fetched": fetched_count,
        "upserted": upserted_count, "errors": error_count,
    }
