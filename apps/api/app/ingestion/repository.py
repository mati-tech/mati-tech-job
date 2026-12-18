from datetime import datetime, timezone
from typing import Any
import httpx
from app.ingestion.models import JobPosting, JobSource
class SupabaseJobRepository:
    """Server-only PostgREST repository. Never construct this in browser code."""
    def __init__(self,url:str,service_role_key:str,client:httpx.AsyncClient|None=None):
        if not url.startswith("https://") or not service_role_key: raise ValueError("A Supabase HTTPS URL and server secret are required")
        self.base_url=url.rstrip("/"); self.client=client or httpx.AsyncClient(timeout=20.0,follow_redirects=False); self._owns_client=client is None
        self.headers={"apikey":service_role_key,"Authorization":f"Bearer {service_role_key}","Content-Type":"application/json"}
    async def close(self):
        if self._owns_client: await self.client.aclose()
    async def load_enabled_sources(self)->list[JobSource]:
        r=await self.client.get(f"{self.base_url}/rest/v1/job_sources",params={"select":"id,provider,board_token,region,company_name,permission_status,permission_basis,terms_url,is_enabled","is_enabled":"eq.true","permission_status":"eq.approved"},headers=self.headers); r.raise_for_status()
        return [JobSource.model_validate(row) for row in r.json()]
    async def upsert_jobs(self,source_id:str,jobs:list[JobPosting])->int:
        if not jobs:return 0
        rows:list[dict[str,Any]]=[]
        for job in jobs:
            rows.append({"source_id":source_id,"source_job_id":job.source_job_id,"company_name":job.company_name,"title":job.title,"canonical_url":str(job.canonical_url),"location_text":job.location_text,"work_mode":job.work_mode,"description_html":job.description_html,"source_posted_at":job.source_posted_at.isoformat() if job.source_posted_at else None,"last_seen_at":datetime.now(timezone.utc).isoformat(),"status":"open","raw_payload":job.raw_payload})
        r=await self.client.post(f"{self.base_url}/rest/v1/jobs",params={"on_conflict":"source_id,source_job_id"},headers={**self.headers,"Prefer":"resolution=merge-duplicates,return=minimal"},json=rows); r.raise_for_status(); return len(rows)
    async def update_source_status(self,source_id:str,status:str,error:str|None=None)->None:
        r=await self.client.patch(f"{self.base_url}/rest/v1/job_sources",params={"id":f"eq.{source_id}"},headers={**self.headers,"Prefer":"return=minimal"},json={"last_sync_at":datetime.now(timezone.utc).isoformat(),"last_sync_status":status,"last_sync_error":error[:300] if error else None}); r.raise_for_status()
