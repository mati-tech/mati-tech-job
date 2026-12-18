import asyncio
import re
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from typing import Any
from urllib.parse import quote
import httpx
from app.ingestion.models import JobPosting, JobSource
_TOKEN = re.compile(r"^[A-Za-z0-9_-]{1,80}$")
_USER_AGENT = "MatiTechJobIndexer/0.1 (+https://github.com/mati-tech/mati-tech-job)"
class ConnectorError(RuntimeError):
    pass
def _token(value: str) -> str:
    if not _TOKEN.fullmatch(value):
        raise ConnectorError("Invalid ATS board identifier")
    return quote(value, safe="")
def _text(value: Any) -> str | None:
    return value.strip() if isinstance(value, str) and value.strip() else None
def _work_mode(*values: str | None) -> str:
    text = " ".join(value or "" for value in values).casefold()
    if "hybrid" in text: return "hybrid"
    if "remote" in text: return "remote"
    if "on-site" in text or "onsite" in text or "on site" in text: return "onsite"
    return "unknown"
def _date(value: Any, *, milliseconds: bool = False) -> datetime | None:
    try:
        if isinstance(value, (int, float)):
            return datetime.fromtimestamp(value / 1000 if milliseconds else value, tz=timezone.utc)
        if isinstance(value, str) and value:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
            return parsed.replace(tzinfo=timezone.utc) if parsed.tzinfo is None else parsed
    except (ValueError, OverflowError, OSError): return None
    return None
class PublicAtsConnector:
    def __init__(self, client: httpx.AsyncClient | None = None, max_retries: int = 2):
        self.client = client or httpx.AsyncClient(timeout=15.0, follow_redirects=False)
        self._owns_client = client is None
        self.max_retries = max_retries
    async def close(self) -> None:
        if self._owns_client: await self.client.aclose()
    async def _get_json(self, url: str) -> Any:
        for attempt in range(self.max_retries + 1):
            try:
                response = await self.client.get(url, headers={"Accept":"application/json","User-Agent":_USER_AGENT})
            except httpx.HTTPError as exc:
                if attempt >= self.max_retries: raise ConnectorError("ATS request failed") from exc
                await asyncio.sleep(0.5 * (2**attempt)); continue
            if response.status_code == 429 or response.status_code >= 500:
                if attempt >= self.max_retries: raise ConnectorError(f"ATS returned HTTP {response.status_code}")
                retry_after = response.headers.get("Retry-After", "")
                try: delay = min(max(float(retry_after),0.0),10.0)
                except ValueError:
                    try: delay = min(max((parsedate_to_datetime(retry_after)-datetime.now(timezone.utc)).total_seconds(),0.0),10.0)
                    except (TypeError,ValueError,OverflowError): delay = 0.5 * (2**attempt)
                await asyncio.sleep(delay); continue
            if response.is_redirect: raise ConnectorError("ATS redirect rejected")
            response.raise_for_status()
            try: return response.json()
            except ValueError as exc: raise ConnectorError("ATS returned invalid JSON") from exc
        raise ConnectorError("ATS request failed")
    async def fetch(self, source: JobSource) -> list[JobPosting]: raise NotImplementedError
class GreenhouseConnector(PublicAtsConnector):
    async def fetch(self, source: JobSource) -> list[JobPosting]:
        board = _token(source.board_token)
        payload = await self._get_json(f"https://boards-api.greenhouse.io/v1/boards/{board}/jobs?content=true")
        items = payload.get("jobs",[]) if isinstance(payload,dict) else []
        result=[]
        for item in items:
            if not isinstance(item,dict) or not item.get("id") or not _text(item.get("title")): continue
            location=item.get("location"); loc=_text(location.get("name")) if isinstance(location,dict) else None
            url=_text(item.get("absolute_url"))
            if not url or not url.startswith("https://"): continue
            result.append(JobPosting(source_job_id=str(item["id"]),title=_text(item.get("title")) or "",company_name=source.company_name,canonical_url=url,location_text=loc,work_mode=_work_mode(loc),description_html=_text(item.get("content")),source_posted_at=_date(item.get("updated_at")),raw_payload=item))
        return result
class LeverConnector(PublicAtsConnector):
    async def fetch(self, source: JobSource) -> list[JobPosting]:
        site=_token(source.board_token); host="api.eu.lever.co" if source.region=="eu" else "api.lever.co"
        payload=await self._get_json(f"https://{host}/v0/postings/{site}?mode=json")
        if not isinstance(payload,list): raise ConnectorError("Lever returned an unexpected payload")
        result=[]
        for item in payload:
            if not isinstance(item,dict) or not item.get("id") or not _text(item.get("text")): continue
            cats=item.get("categories") if isinstance(item.get("categories"),dict) else {}
            loc=_text(cats.get("location")); url=_text(item.get("hostedUrl"))
            if not url or not url.startswith("https://"): continue
            result.append(JobPosting(source_job_id=str(item["id"]),title=_text(item.get("text")) or "",company_name=source.company_name,canonical_url=url,location_text=loc,work_mode=_work_mode(_text(item.get("workplaceType")),loc),description_html=_text(item.get("description")),source_posted_at=_date(item.get("createdAt"),milliseconds=True),raw_payload=item))
        return result
def connector_for(source: JobSource) -> PublicAtsConnector:
    if not source.is_enabled or source.permission_status!="approved" or not source.permission_basis or not source.terms_url:
        raise ConnectorError("Source is not approved and enabled for ingestion")
    if source.provider=="greenhouse": return GreenhouseConnector()
    if source.provider=="lever": return LeverConnector()
    raise ConnectorError("Unsupported ATS provider")
