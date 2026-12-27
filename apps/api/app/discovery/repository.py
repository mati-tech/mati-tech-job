"""Supabase service-role repository for shared discovery ingestion.

This module is worker-only. Never import it from browser-facing code or expose
its service-role credential through an API response.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any

import httpx

from app.discovery.sources import BoardConfig, DiscoveredJob


@dataclass(frozen=True)
class FetchableBoard:
    id: str
    source_id: str
    config: BoardConfig
    retention_days: int | None


class SupabaseDiscoveryRepository:
    def __init__(
        self,
        *,
        supabase_url: str,
        service_role_key: str,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        if not supabase_url.startswith("https://"):
            raise ValueError("SUPABASE_URL must be an HTTPS URL")
        if not service_role_key.strip():
            raise ValueError("SUPABASE_SERVICE_ROLE_KEY is required")
        self.base_url = supabase_url.rstrip("/") + "/rest/v1"
        self.client = client or httpx.AsyncClient(
            timeout=httpx.Timeout(20.0, connect=5.0),
            follow_redirects=False,
            headers={
                "apikey": service_role_key,
                "Authorization": f"Bearer {service_role_key}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
        )
        self._owns_client = client is None

    async def close(self) -> None:
        if self._owns_client:
            await self.client.aclose()

    async def list_fetchable_boards(self) -> list[FetchableBoard]:
        response = await self.client.get(
            f"{self.base_url}/employer_boards",
            params={
                "select": (
                    "id,source_id,identifier,company_name,region,"
                    "job_sources!inner(provider,enabled,access_status,"
                    "commercial_use_allowed,retention_days,rate_limit_per_minute)"
                ),
                "enabled": "eq.true",
                "access_review": "eq.approved",
                "access_reviewed_at": "not.is.null",
                "last_verified_at": "not.is.null",
                "job_sources.enabled": "eq.true",
                "job_sources.access_status": "eq.approved",
                "job_sources.commercial_use_allowed": "eq.true",
            },
        )
        response.raise_for_status()
        payload = response.json()
        if not isinstance(payload, list):
            raise RuntimeError("Supabase returned an invalid employer-board response")

        boards: list[FetchableBoard] = []
        for row in payload:
            source = row.get("job_sources")
            if isinstance(source, list):
                source = source[0] if source else None
            if not isinstance(source, dict):
                continue
            provider = source.get("provider")
            # Safety allowlist: only providers whose fetch path is implemented and
            # cleared for aggregation actually run, even if a board row is enabled.
            if provider not in ("greenhouse", "lever", "bundesagentur", "arbeitnow"):
                continue
            config = BoardConfig(
                provider=provider,
                identifier=row["identifier"],
                company=row.get("company_name"),
                region=row.get("region") or "global",
                rate_limit_per_minute=source.get("rate_limit_per_minute"),
            )
            boards.append(
                FetchableBoard(
                    id=row["id"],
                    source_id=row["source_id"],
                    config=config,
                    retention_days=source.get("retention_days"),
                )
            )
        return boards

    async def upsert_jobs(
        self,
        *,
        board: FetchableBoard,
        jobs: list[DiscoveredJob],
        now: datetime,
    ) -> int:
        # Collapse duplicate IDs within one provider response before bulk upsert;
        # PostgreSQL rejects a single INSERT that affects one conflict row twice.
        unique: dict[str, DiscoveredJob] = {}
        for job in jobs:
            if job.source_job_id:
                unique[job.source_job_id] = job
        if not unique:
            return 0

        retention_expires_at = (
            now + timedelta(days=board.retention_days) if board.retention_days is not None else None
        )
        rows: list[dict[str, Any]] = []
        for job in unique.values():
            workplace = job.workplace_type
            if workplace not in ("remote", "hybrid", "onsite"):
                workplace = "unspecified" if workplace else None
            rows.append(
                {
                    "source_id": board.source_id,
                    "source_name": board.config.provider.title(),
                    "employer_board_id": board.id,
                    "external_job_id": job.source_job_id,
                    "title": job.title[:180],
                    "company_name": job.company[:180],
                    "location": job.location[:240] if job.location else None,
                    "workplace_type": workplace,
                    "description": job.description,
                    "canonical_url": job.canonical_url,
                    "published_at": job.published_at.isoformat() if job.published_at else None,
                    "retrieved_at": now.isoformat(),
                    "last_seen_at": now.isoformat(),
                    # Source retention is a storage deadline, not the vacancy closing date.
                    "retention_expires_at": (
                        retention_expires_at.isoformat() if retention_expires_at else None
                    ),
                    "listing_status": "active",
                    # This query only returns a source and board whose commercial
                    # redistribution permissions have both been explicitly approved.
                    "redistribution_allowed": True,
                    "is_published": True,
                }
            )

        response = await self.client.post(
            f"{self.base_url}/discovered_jobs",
            params={"on_conflict": "source_id,external_job_id"},
            headers={"Prefer": "resolution=merge-duplicates,return=minimal"},
            json=rows,
        )
        response.raise_for_status()
        return len(rows)

    async def purge_expired_retention(self, *, now: datetime) -> None:
        """Delete listings whose approved source retention window has elapsed."""
        response = await self.client.delete(
            f"{self.base_url}/discovered_jobs",
            params={"retention_expires_at": f"lt.{now.isoformat()}"},
            headers={"Prefer": "return=minimal"},
        )
        response.raise_for_status()

    async def mark_aged_listings_stale(
        self,
        *,
        board_id: str,
        older_than: datetime,
    ) -> None:
        response = await self.client.patch(
            f"{self.base_url}/discovered_jobs",
            params={
                "employer_board_id": f"eq.{board_id}",
                "listing_status": "eq.active",
                "last_seen_at": f"lt.{older_than.isoformat()}",
            },
            headers={"Prefer": "return=minimal"},
            json={"listing_status": "stale", "is_published": False},
        )
        response.raise_for_status()
