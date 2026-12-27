from __future__ import annotations

import asyncio
import json
import os
import re
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any, Literal
from urllib.parse import quote

import httpx

Provider = Literal[
    "greenhouse", "lever", "ashby", "smartrecruiters", "personio", "bundesagentur", "arbeitnow"
]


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


_HTML_TAG_RE = re.compile(r"<[^>]+>")
_INLINE_WS_RE = re.compile(r"[ \t\r\f\v]+")


def _strip_html(value: Any) -> str | None:
    """Reduce an HTML fragment to readable plain text (tags removed, entities decoded)."""
    import html as _html

    text = _text(value)
    if text is None:
        return None
    cleaned = _HTML_TAG_RE.sub(" ", text)
    cleaned = _html.unescape(cleaned)
    cleaned = _INLINE_WS_RE.sub(" ", cleaned)
    cleaned = re.sub(r" *\n *", "\n", cleaned)
    return cleaned.strip() or None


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
    headers: dict[str, str] | None = None,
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
    return await http.get(endpoint, params=params, headers=headers)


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

        if board.provider == "ashby":
            endpoint = (
                f"https://api.ashbyhq.com/posting-api/job-board/{quote(board.identifier, safe='')}"
            )
            response = await _get(
                http, endpoint, params={"includeCompensation": "false"}, board=board
            )
            if response.status_code == 404:
                raise SourceFetchError("Ashby board not found; check the employer job-board name")
            response.raise_for_status()
            payload = response.json()
            items = payload.get("jobs", []) if isinstance(payload, dict) else None
            if not isinstance(items, list):
                raise SourceFetchError("Ashby returned an unexpected payload")
            return [
                _ashby_job(item, board)
                for item in items
                if isinstance(item, dict) and item.get("isListed", True)
            ]

        if board.provider == "smartrecruiters":
            base = (
                "https://api.smartrecruiters.com/v1/companies/"
                f"{quote(board.identifier, safe='')}/postings"
            )
            jobs = []
            offset = 0
            while offset < 10_000:
                response = await _get(
                    http, base, params={"limit": 100, "offset": offset}, board=board
                )
                if response.status_code == 404:
                    raise SourceFetchError(
                        "SmartRecruiters company not found; check the company identifier"
                    )
                response.raise_for_status()
                payload = response.json()
                content = payload.get("content") if isinstance(payload, dict) else None
                if not isinstance(content, list):
                    raise SourceFetchError("SmartRecruiters returned an unexpected payload")
                for item in content:
                    if isinstance(item, dict):
                        job = await _smartrecruiters_job(http, item, board)
                        if job is not None:
                            jobs.append(job)
                total = payload.get("totalFound")
                offset += len(content)
                if not content or (isinstance(total, int) and offset >= total):
                    break
            return jobs

        if board.provider == "personio":
            host = f"{board.identifier}.jobs.personio.de"
            endpoint = f"https://{host}/xml"
            response = await _get(http, endpoint, params={"language": "en"}, board=board)
            if response.status_code == 404:
                raise SourceFetchError("Personio board not found; check the company subdomain")
            response.raise_for_status()
            return _parse_personio_xml(response.text, board, host)

        if board.provider == "bundesagentur":
            return await _bundesagentur_jobs(http, board)

        if board.provider == "arbeitnow":
            return await _arbeitnow_jobs(http, board)

        raise SourceFetchError("Unsupported job source")
    except (httpx.HTTPError, ValueError) as exc:
        raise SourceFetchError(f"{board.provider} source request failed") from exc
    finally:
        if owns_client:
            await http.aclose()


_GREENHOUSE_HOSTS = {"boards.greenhouse.io", "job-boards.greenhouse.io"}


def _greenhouse_canonical(item: dict[str, Any], board: BoardConfig) -> str:
    """Canonical apply URL for a Greenhouse job.

    Prefer the employer-provided ``absolute_url`` when it is on a Greenhouse host.
    Many employers point it at their own careers domain instead; rather than drop
    the whole board, fall back to the canonical Greenhouse board URL built from the
    board token and job id, which is always valid and on a trusted host (so we
    never store an untrusted apply domain).
    """
    try:
        return _safe_url(item.get("absolute_url"), _GREENHOUSE_HOSTS)
    except SourceFetchError:
        job_id = quote(str(item.get("id", "")), safe="")
        identifier = quote(board.identifier, safe="")
        return _safe_url(
            f"https://boards.greenhouse.io/{identifier}/jobs/{job_id}",
            _GREENHOUSE_HOSTS,
        )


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
        canonical_url=_greenhouse_canonical(item, board),
        published_at=_date(item.get("first_published") or item.get("updated_at")),
        retrieved_at=datetime.now(UTC),
    )


def _ashby_job(item: dict[str, Any], board: BoardConfig) -> DiscoveredJob:
    workplace_type = "remote" if item.get("isRemote") is True else None
    return DiscoveredJob(
        source="ashby",
        source_job_id=str(item.get("id", "")),
        title=_text(item.get("title")) or "Untitled role",
        company=board.company or _text(item.get("companyName")) or board.identifier,
        location=_text(item.get("location")),
        workplace_type=workplace_type,
        description=_text(item.get("descriptionPlain")) or _strip_html(item.get("descriptionHtml")),
        canonical_url=_safe_url(item.get("jobUrl"), {"jobs.ashbyhq.com"}),
        published_at=_date(item.get("publishedAt")),
        retrieved_at=datetime.now(UTC),
    )


async def _smartrecruiters_job(
    http: httpx.AsyncClient, item: dict[str, Any], board: BoardConfig
) -> DiscoveredJob | None:
    posting_id = _text(item.get("id"))
    if posting_id is None:
        return None

    location = item.get("location") if isinstance(item.get("location"), dict) else {}
    location_parts = [location.get("city"), location.get("region"), location.get("country")]
    location_text = ", ".join(p for p in (_text(x) for x in location_parts) if p) or None
    workplace_type = "remote" if location.get("remote") is True else None

    company_obj = item.get("company") if isinstance(item.get("company"), dict) else {}
    company = board.company or _text(company_obj.get("name")) or board.identifier

    description: str | None = None
    canonical: Any = None
    detail_endpoint = (
        "https://api.smartrecruiters.com/v1/companies/"
        f"{quote(board.identifier, safe='')}/postings/{quote(posting_id, safe='')}"
    )
    detail_response = await _get(http, detail_endpoint, params={}, board=board)
    if detail_response.status_code == 200:
        detail = detail_response.json()
        if isinstance(detail, dict):
            canonical = detail.get("postingUrl") or detail.get("applyUrl")
            job_ad = detail.get("jobAd") if isinstance(detail.get("jobAd"), dict) else {}
            sections = job_ad.get("sections") if isinstance(job_ad.get("sections"), dict) else {}
            parts: list[str] = []
            section_keys = (
                "companyDescription",
                "jobDescription",
                "qualifications",
                "additionalInformation",
            )
            for key in section_keys:
                section = sections.get(key) if isinstance(sections.get(key), dict) else {}
                text = _strip_html(section.get("text"))
                if text:
                    parts.append(text)
            description = "\n\n".join(parts) or None

    if canonical is None:
        # Never fall back to the API ref as a public link; drop rather than mislead.
        return None

    return DiscoveredJob(
        source="smartrecruiters",
        source_job_id=posting_id,
        title=_text(item.get("name")) or "Untitled role",
        company=company,
        location=location_text,
        workplace_type=workplace_type,
        description=description,
        canonical_url=_safe_url(
            canonical, {"jobs.smartrecruiters.com", "careers.smartrecruiters.com"}
        ),
        published_at=_date(item.get("releasedDate")),
        retrieved_at=datetime.now(UTC),
    )


def _parse_personio_xml(xml_text: str, board: BoardConfig, host: str) -> list[DiscoveredJob]:
    import xml.etree.ElementTree as ET

    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError as exc:
        raise SourceFetchError("Personio returned invalid XML") from exc

    jobs: list[DiscoveredJob] = []
    retrieved_at = datetime.now(UTC)
    for position in root.iter("position"):
        posting_id = _text(position.findtext("id"))
        if posting_id is None:
            continue

        parts: list[str] = []
        descriptions = position.find("jobDescriptions")
        if descriptions is not None:
            for description in descriptions.findall("jobDescription"):
                name = _text(description.findtext("name"))
                value = _strip_html(description.findtext("value"))
                if value:
                    parts.append(f"{name}: {value}" if name else value)

        jobs.append(
            DiscoveredJob(
                source="personio",
                source_job_id=posting_id,
                title=_text(position.findtext("name")) or "Untitled role",
                company=board.company or board.identifier,
                location=_text(position.findtext("office")),
                workplace_type=None,
                description="\n\n".join(parts) or None,
                canonical_url=_safe_url(f"https://{host}/job/{quote(posting_id, safe='')}", {host}),
                published_at=_date(position.findtext("createdAt")),
                retrieved_at=retrieved_at,
            )
        )
    return jobs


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


# --- Bundesagentur für Arbeit (German Federal Employment Agency) ---------------
# Germany's public labour-market job board, covering every sector (healthcare,
# trades, retail, education, hospitality, …) that the ATS feeds miss. It has no
# official public API; this uses the community-documented read-only search
# interface with the publicly known app client id. Only a title/company/location
# summary plus a link back to the official listing is stored (no full
# description), listings are refreshed on every run, and the source stays gated
# by the registry (disabled until an owner enables it).

_BUNDESAGENTUR_TOKEN_URL = "https://rest.arbeitsagentur.de/oauth/gettoken_pc"
_BUNDESAGENTUR_ENDPOINT = "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v4/app/jobs"
# Public client credentials of the official Arbeitsagentur app (widely documented;
# overridable via env). The agency publishes no third-party API, so this community
# OAuth client-credentials flow is the documented access path. These are not secret.
_BUNDESAGENTUR_CLIENT_ID = os.getenv(
    "BUNDESAGENTUR_CLIENT_ID", "c003a37f-024f-462a-b36d-b001be4cd24a"
)
_BUNDESAGENTUR_CLIENT_SECRET = os.getenv(
    "BUNDESAGENTUR_CLIENT_SECRET", "32a39620-32b3-4307-9aa1-511e3d7f48a8"
)
_BUNDESAGENTUR_HOST = "www.arbeitsagentur.de"
_BUNDESAGENTUR_PAGE_SIZE = 100
_BUNDESAGENTUR_MAX_PAGES = 10  # cap volume: up to ~1000 fresh postings per query per run
_BUNDESAGENTUR_FRESH_DAYS = 7  # only recently published postings

# Each registry "board" identifier selects a search slice. The whole market
# ("de-all") already spans every field; "de-remote" narrows to home-office roles.
_BUNDESAGENTUR_QUERIES: dict[str, dict[str, str | int]] = {
    "de-all": {},
    "de-remote": {"arbeitszeit": "ho"},
}


async def _bundesagentur_token(http: httpx.AsyncClient) -> str:
    response = await http.post(
        _BUNDESAGENTUR_TOKEN_URL,
        data={
            "client_id": _BUNDESAGENTUR_CLIENT_ID,
            "client_secret": _BUNDESAGENTUR_CLIENT_SECRET,
            "grant_type": "client_credentials",
        },
        headers={"Accept": "application/json"},
    )
    response.raise_for_status()
    payload = response.json()
    token = _text(payload.get("access_token")) if isinstance(payload, dict) else None
    if token is None:
        raise SourceFetchError("Bundesagentur token response had no access_token")
    return token


async def _bundesagentur_jobs(http: httpx.AsyncClient, board: BoardConfig) -> list[DiscoveredJob]:
    slice_params = _BUNDESAGENTUR_QUERIES.get(board.identifier)
    if slice_params is None:
        raise SourceFetchError(
            "Unknown Bundesagentur query; expected one of: "
            + ", ".join(sorted(_BUNDESAGENTUR_QUERIES))
        )
    remote_only = board.identifier == "de-remote"
    token = await _bundesagentur_token(http)
    jobs: list[DiscoveredJob] = []
    seen: set[str] = set()
    for page in range(1, _BUNDESAGENTUR_MAX_PAGES + 1):
        params: dict[str, str | int] = {
            "page": page,
            "size": _BUNDESAGENTUR_PAGE_SIZE,
            "veroeffentlichtseit": _BUNDESAGENTUR_FRESH_DAYS,
            **slice_params,
        }
        response = await _get(
            http,
            _BUNDESAGENTUR_ENDPOINT,
            params=params,
            board=board,
            headers={"OAuthAccessToken": token},
        )
        if response.status_code == 404:
            raise SourceFetchError("Bundesagentur search endpoint not found")
        response.raise_for_status()
        payload = response.json()
        items = payload.get("stellenangebote") if isinstance(payload, dict) else None
        if not isinstance(items, list):
            raise SourceFetchError("Bundesagentur returned an unexpected payload")
        for item in items:
            if not isinstance(item, dict):
                continue
            job = _bundesagentur_job(item, remote_only=remote_only)
            if job is not None and job.source_job_id not in seen:
                seen.add(job.source_job_id)
                jobs.append(job)
        if len(items) < _BUNDESAGENTUR_PAGE_SIZE:
            break
    return jobs


def _bundesagentur_job(item: dict[str, Any], *, remote_only: bool) -> DiscoveredJob | None:
    refnr = _text(item.get("refnr"))
    if refnr is None:
        return None
    place = item.get("arbeitsort")
    place = place if isinstance(place, dict) else {}
    location = _text(place.get("ort"))
    region = _text(place.get("region"))
    if location and region and region not in location:
        location = f"{location}, {region}"
    elif location is None:
        location = region
    return DiscoveredJob(
        source="bundesagentur",
        source_job_id=refnr,
        title=_text(item.get("titel")) or _text(item.get("beruf")) or "Untitled role",
        company=_text(item.get("arbeitgeber")) or "Undisclosed employer",
        location=location,
        workplace_type="remote" if remote_only else None,
        description=None,  # search results carry no full description; store none (ToS-safe)
        canonical_url=_safe_url(
            f"https://{_BUNDESAGENTUR_HOST}/jobsuche/jobdetail/{quote(refnr, safe='')}",
            {_BUNDESAGENTUR_HOST},
        ),
        published_at=_date(item.get("aktuelleVeroeffentlichungsdatum")),
        retrieved_at=datetime.now(UTC),
    )


# --- Arbeitnow (free, open EU/remote job-board aggregator) ---------------------
# Free, no-key public API aggregating German/EU and remote roles from several
# ATS/job-board systems (incl. Join, Teamtailor, Recruitee, Comeet) beyond the
# ones we read directly. Broadens coverage and remote/visa reach; stores a
# link back to the Arbeitnow listing. Gated by the registry like every source.

_ARBEITNOW_ENDPOINT = "https://www.arbeitnow.com/api/job-board-api"
_ARBEITNOW_HOSTS = {"www.arbeitnow.com", "arbeitnow.com"}
_ARBEITNOW_PAGE_SIZE = 100
_ARBEITNOW_MAX_PAGES = 10  # cap volume per run

# Board identifiers: "all" takes everything; "remote" keeps only remote roles.
_ARBEITNOW_QUERIES = {"all", "remote"}


async def _arbeitnow_jobs(http: httpx.AsyncClient, board: BoardConfig) -> list[DiscoveredJob]:
    if board.identifier not in _ARBEITNOW_QUERIES:
        raise SourceFetchError(
            "Unknown Arbeitnow query; expected one of: " + ", ".join(sorted(_ARBEITNOW_QUERIES))
        )
    remote_only = board.identifier == "remote"
    jobs: list[DiscoveredJob] = []
    seen: set[str] = set()
    for page in range(1, _ARBEITNOW_MAX_PAGES + 1):
        response = await _get(http, _ARBEITNOW_ENDPOINT, params={"page": page}, board=board)
        response.raise_for_status()
        payload = response.json()
        items = payload.get("data") if isinstance(payload, dict) else None
        if not isinstance(items, list):
            raise SourceFetchError("Arbeitnow returned an unexpected payload")
        if not items:
            break
        for item in items:
            if not isinstance(item, dict):
                continue
            job = _arbeitnow_job(item, remote_only=remote_only)
            if job is not None and job.source_job_id not in seen:
                seen.add(job.source_job_id)
                jobs.append(job)
        if len(items) < _ARBEITNOW_PAGE_SIZE:
            break
    return jobs


def _arbeitnow_job(item: dict[str, Any], *, remote_only: bool) -> DiscoveredJob | None:
    slug = _text(item.get("slug"))
    url = _text(item.get("url"))
    if slug is None or url is None:
        return None
    is_remote = bool(item.get("remote"))
    if remote_only and not is_remote:
        return None
    # The feed occasionally carries an entry whose url points off the Arbeitnow
    # domain; skip just that entry rather than letting it abort the whole board.
    try:
        canonical_url = _safe_url(url, _ARBEITNOW_HOSTS)
    except SourceFetchError:
        return None
    published: datetime | None = None
    created = item.get("created_at")
    if isinstance(created, (int, float)):
        try:
            published = datetime.fromtimestamp(int(created), tz=UTC)
        except (OverflowError, OSError, ValueError):
            published = None
    return DiscoveredJob(
        source="arbeitnow",
        source_job_id=slug,
        title=_text(item.get("title")) or "Untitled role",
        company=_text(item.get("company_name")) or "Undisclosed employer",
        location=_text(item.get("location")),
        workplace_type="remote" if is_remote else None,
        description=_text(item.get("description")),
        canonical_url=canonical_url,
        published_at=published,
        retrieved_at=datetime.now(UTC),
    )
