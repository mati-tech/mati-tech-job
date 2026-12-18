from datetime import datetime
from typing import Any, Literal
from pydantic import BaseModel, ConfigDict, HttpUrl
WorkMode = Literal["remote", "hybrid", "onsite", "unknown"]
class JobPosting(BaseModel):
    model_config = ConfigDict(extra="forbid")
    source_job_id: str
    title: str
    company_name: str
    canonical_url: HttpUrl
    location_text: str | None = None
    work_mode: WorkMode = "unknown"
    description_html: str | None = None
    source_posted_at: datetime | None = None
    raw_payload: dict[str, Any]
class JobSource(BaseModel):
    id: str
    provider: Literal["greenhouse", "lever"]
    board_token: str
    region: Literal["global", "eu"] = "global"
    company_name: str
    permission_status: Literal["pending", "approved", "rejected"]
    permission_basis: str | None = None
    terms_url: HttpUrl | None = None
    is_enabled: bool = False
class IngestionSummary(BaseModel):
    sources_seen: int
    sources_succeeded: int
    sources_failed: int
    jobs_received: int
    jobs_upserted: int
