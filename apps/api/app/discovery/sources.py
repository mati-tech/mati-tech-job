from __future__ import annotations

import asyncio
import json
import re
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any, Literal
from urllib.parse import quote

import httpx

Provider = Literal["greenhouse", "lever"]


@dataclass(frozen=True)
class BoardConfig:
    provider: Provider
    identifier: str
    company: str | None = None
    region: Literal["global", "eu"] = "global"
    rate_limit_per_minute: int | None = None

    def __post_init__(self) -> None:
        if not re.fullmatch(r"[A-Za-z0-9._-]{1,120}", self.identifier):
            raise ValueError("Invalid ATS board identifier")
        if self.rate_limit_per_minute is not None and self.rate_limit_per_minute < 1:
            raise ValueError("rate_limit_per_minute must be positive")


@dataclass(frozen=True)
class DiscoveredJob:
    source: str
    source_job_id: str
    title: str
    company: str
    location: str | None
    workplace_type: str | None
    description: str | None
    canonical_url: str
    published_at: datetime | None
    retrieved_at: datetime


class SourceFetchError(RuntimeError):
    """A source could not be queried safely or returned an invalid response."""


USER_AGENT = "MatiTechJobDiscovery/0.1 (+https://github.com/mati-tech/mati-tech-job)"
TIMEOUT = httpx.Timeout(20.0, connect=5.0)
_REQUEST_NEXT_ALLOWED: dict[str, float] = {}


def _text(value: Any) -> str | None:
    if value is None:
        return None
    result = str(value).strip()
    return result or None


def _date(value: Any, *, milliseconds: bool = False) -> datetime | None:
    if value is None:
        return None
    try:
        if isinstance(value, (int, float)):
            stamp = float(value) / (1000 if milliseconds else 1)
            return datetime.fromtimestamp(stamp, tz=UTC)
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        return parsed.replace(tzinfo=UTC) if parsed.tzinfo is None else parsed
    except (ValueError, TypeError, OverflowError):
        return None


def _safe_url(value: Any, allowed_hosts: set[str]) -> str:
    from urllib.parse import urlparse

    url = _text(value)
    try:
        parsed = urlparse(url or "")
        port = parsed.port
    except ValueError as exc:
        raise SourceFetchError("Source returned a malformed job URL") from exc
    if (
        parsed.scheme != "https"
        or parsed.hostname not in allowed_hosts
        or parsed.username is not None
        or parsed.password is not None
        or port not in (None, 443)
    ):
        raise SourceFetchError("Source returned a non-HTTPS or unexpected job URL")
    return url or ""


def parse_remoteok_feed(payload: Any) -> list[DiscoveredJob]:
    """Normalize a Remote OK public-feed payload without activating ingestion.

    The API response starts with a legal/attribution object, followed by job
    records. The caller must display Remote OK attribution and link to each
    original listing before any use of these records. This parser deliberately
    leaves applicant-country eligibility unset: remote does not mean worldwide.
    """
    if not isinstance(payload, list):
        raise SourceFetchError("Remote OK returned an unexpected payload")

    jobs: list[DiscoveredJob] = []
    retrieved_at = datetime.now(UTC)
    for item in payload:
        if not isinstance(item, dict) or "legal" in item:
            continue

        source_job_id = _text(item.get("id"))
        if source_job_id is None:
            # Ignore feed metadata/empty rows, but never create synthetic IDs.
            continue

        url = _safe_url(item.get("url"), {"remoteok.com", "www.remoteok.com"})
        title = _text(item.get("position"))
        company = _text(item.get("company"))
        if title is None or company is None:
            continue

        location = _text(item.get("location"))
        tags = item.get("tags")
        tag_text = (
            ", ".join(str(tag).strip() for tag in tags if str(tag).strip())
            if isinstance(tags, list)
            else ""
        )
        description = _text(item.get("description"))
        if tag_text:
            description = f"{description or ''}\nTags: {tag_text}".strip()

        jobs.append(
            DiscoveredJob(
                source="remoteok",
                source_job_id=source_job_id,
                title=title,
                company=company,
                location=location,
                workplace_type="remote",
                description=description,
                canonical_url=url,
                published_at=_date(item.get("date")),
                retrieved_at=retrieved_at,
            )
        )
    return jobs


REMOTEOK_FEED_URL = "https://remoteok.com/api"
REMOTEOK_MAX_RESPONSE_BYTES = 8 * 1024 * 1024


async def fetch_remoteok_jobs(
    client: httpx.AsyncClient | None = None,
    *,
    enabled: bool = False,
) -> list[DiscoveredJob]:
    """Fetch Remote OK only after an explicit per-call opt-in.

    This adapter is intentionally not wired into the discovery worker. The
    default is disabled, and callers must separately ensure the source's
    display, attribution, retention and reuse terms have been approved.
    """
    if not enabled:
        raise SourceFetchError("Remote OK feed access is disabled; explicit opt-in required")

    owns_client = client is None
    http = client or httpx.AsyncClient(
        timeout=TIMEOUT,
        follow_redirects=False,
    )
    # Apply identifying and content-negotiation headers on the request itself so
    # they are sent regardless of whether the caller injected the client. Setting
    # them only as client defaults would silently drop them for an injected client.
    request_headers = {
        "User-Agent": USER_AGENT,
        "Accept": "application/json",
    }
    try:
        body = bytearray()
        async with http.stream("GET", REMOTEOK_FEED_URL, headers=request_headers) as response:
            if response.history or response.url.host not in {"remoteok.com", "www.remoteok.com"}:
                raise SourceFetchError("Remote OK feed redirected outside the approved host")
            if response.url.scheme != "https":
                raise SourceFetchError("Remote OK feed must use HTTPS")
            response.raise_for_status()
            content_type = response.headers.get("content-type", "").casefold()
            if "json" not in content_type:
                raise SourceFetchError("Remote OK returned a non-JSON response")
            declared_size = response.headers.get("content-length")
            if declared_size is not None:
                try:
                    if int(declared_size) > REMOTEOK_MAX_RESPONSE_BYTES:
                        raise SourceFetchError("Remote OK response exceeded the size limit")
                except ValueError as exc:
                    raise SourceFetchError("Remote OK returned an invalid content length") from exc
            async for chunk in response.aiter_bytes():
                body.extend(chunk)
                if len(body) > REMOTEOK_MAX_RESPONSE_BYTES:
                    raise SourceFetchError("Remote OK response exceeded the size limit")

        try:
            payload = json.loads(body)
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise SourceFetchError("Remote OK returned invalid JSON") from exc
        return parse_remoteok_feed(payload)
    except httpx.HTTPError as exc:
        raise SourceFetchError("Remote OK feed request failed") from exc
    finally:
        if owns_client:
            await http.aclose()


async def _get(
    http: httpx.AsyncClient,
    endpoint: str,
    *,
    params: dict[str, str | int],
    board: BoardConfig,
) -> httpx.Response:
    """Issue a provider request while honoring its configured requests-per-minute cap.

    The worker scans boards serially, and the shared provider key preserves pacing
    between boards as well as between pages of a paginated response.
    """
    limit = board.rate_limit_per_minute
    if limit is not None:
        key = f"{board.provider}:{board.region if board.provider == 'lever' else 'global'}"
        loop = asyncio.get_running_loop()
        now = loop.time()
        next_allowed = _REQUEST_NEXT_ALLOWED.get(key, now)
        delay = max(0.0, next_allowed - now)
        if delay:
            await asyncio.sleep(delay)
        _REQUEST_NEXT_ALLOWED[key] = max(loop.time(), next_allowed) + 60.0 / limit
    return await http.get(endpoint, params=params)


def _lever_workplace_type(value: Any) -> str | None:
    workplace = _text(value)
    if workplace is None or workplace.casefold() == "unspecified":
        return None
    normalized = workplace.casefold()
    if normalized in ("on-site", "onsite"):
        return "onsite"
    if normalized in ("remote", "hybrid"):
        return normalized
    return workplace


async def fetch_board_jobs(
    board: BoardConfig,
    client: httpx.AsyncClient | None = None,
) -> list[DiscoveredJob]:
    """Fetch only public, published listings from an explicitly configured ATS board.

    Board identifiers must come from a vetted employer career-page registry. This
    function does not discover companies, crawl arbitrary URLs, or submit applications.
    """
    owns_client = client is None
    http = client or httpx.AsyncClient(
        timeout=TIMEOUT,
        follow_redirects=False,
        headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
    )
    try:
        if board.provider == "greenhouse":
            endpoint = (
                "https://boards-api.greenhouse.io/v1/boards/"
                f"{quote(board.identifier, safe='')}/jobs"
            )
            response = await _get(http, endpoint, params={"content": "true"}, board=board)
            if response.status_code == 404:
                raise SourceFetchError(
                    "Greenhouse board not found; check the employer board identifier"
                )
            response.raise_for_status()
            payload = response.json()
            items = payload.get("jobs", []) if isinstance(payload, dict) else None
            if not isinstance(items, list):
                raise SourceFetchError("Greenhouse returned an unexpected payload")
            return [_greenhouse_job(item, board) for item in items if isinstance(item, dict)]

        if board.provider == "lever":
            host = "api.eu.lever.co" if board.region == "eu" else "api.lever.co"
            endpoint = f"https://{host}/v0/postings/{quote(board.identifier, safe='')}"
            jobs: list[DiscoveredJob] = []
            skip = 0
            while skip < 10_000:
                response = await _get(
                    http,
                    endpoint,
                    params={"mode": "json", "skip": skip, "limit": 100},
                    board=board,
                )
                if response.status_code == 404:
                    raise SourceFetchError(
                        "Lever board not found; check the employer board identifier"
                    )
                response.raise_for_status()
                payload = response.json()
                if not isinstance(payload, list):
                    raise SourceFetchError("Lever returned an unexpected payload")
                for item in payload:
                    if isinstance(item, dict):
                        jobs.append(_lever_job(item, board, host))
                if len(payload) < 100:
                    break
                skip += len(payload)
            return jobs

        raise SourceFetchError("Unsupported job source")
    except (httpx.HTTPError, ValueError) as exc:
        raise SourceFetchError(f"{board.provider} source request failed") from exc
    finally:
        if owns_client:
            await http.aclose()


def _greenhouse_job(item: dict[str, Any], board: BoardConfig) -> DiscoveredJob:
    location = item.get("location")
    location_name = location.get("name") if isinstance(location, dict) else None
    return DiscoveredJob(
        source="greenhouse",
        source_job_id=str(item.get("id", "")),
        title=_text(item.get("title")) or "Untitled role",
        company=board.company or _text(item.get("company_name")) or board.identifier,
        location=_text(location_name),
        workplace_type=None,
        description=_text(item.get("content")),
        canonical_url=_safe_url(
            item.get("absolute_url"),
            {"boards.greenhouse.io", "job-boards.greenhouse.io"},
        ),
        published_at=_date(item.get("first_published") or item.get("updated_at")),
        retrieved_at=datetime.now(UTC),
    )


def _lever_job(item: dict[str, Any], board: BoardConfig, api_host: str) -> DiscoveredJob:
    categories = item.get("categories")
    categories = categories if isinstance(categories, dict) else {}
    location = categories.get("location")
    return DiscoveredJob(
        source="lever",
        source_job_id=str(item.get("id", "")),
        title=_text(item.get("text")) or "Untitled role",
        company=board.company or board.identifier,
        location=_text(location),
        workplace_type=_lever_workplace_type(item.get("workplaceType")),
        description=_text(item.get("descriptionPlain")),
        canonical_url=_safe_url(
            item.get("hostedUrl"),
            {"jobs.lever.co", "jobs.eu.lever.co"},
        ),
        published_at=_date(item.get("createdAt"), milliseconds=True),
        retrieved_at=datetime.now(UTC),
    )
