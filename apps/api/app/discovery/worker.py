"""Run one permission-aware job discovery ingestion pass.

Run with: python -m app.discovery.worker
The process is intentionally one-shot so a scheduler can invoke it safely.
"""

from __future__ import annotations

import asyncio
import logging
import os
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Protocol

from app.discovery.repository import FetchableBoard, SupabaseDiscoveryRepository
from app.discovery.sources import DiscoveredJob, fetch_board_jobs

logger = logging.getLogger("mati.discovery")
Fetcher = Callable[..., Awaitable[list[DiscoveredJob]]]


class DiscoveryRepository(Protocol):
    async def list_fetchable_boards(self) -> list[FetchableBoard]: ...

    async def upsert_jobs(
        self, *, board: FetchableBoard, jobs: list[DiscoveredJob], now: datetime
    ) -> int: ...

    async def mark_aged_listings_stale(self, *, board_id: str, older_than: datetime) -> None: ...

    async def purge_expired_retention(self, *, now: datetime) -> None: ...


@dataclass(frozen=True)
class BoardScanResult:
    board_id: str
    provider: str
    fetched: int
    upserted: int
    stale_cutoff: datetime
    error: str | None = None


@dataclass(frozen=True)
class DiscoveryRunResult:
    boards_seen: int
    boards_succeeded: int
    boards_failed: int
    jobs_upserted: int
    scans: tuple[BoardScanResult, ...]


async def run_discovery_once(
    repository: DiscoveryRepository,
    *,
    fetcher: Fetcher = fetch_board_jobs,
    now: datetime | None = None,
    stale_after_days: int = 14,
) -> DiscoveryRunResult:
    if stale_after_days < 1:
        raise ValueError("stale_after_days must be at least one")
    run_time = now or datetime.now(UTC)
    if run_time.utcoffset() is None:
        raise ValueError("now must be timezone-aware")

    # Enforce recorded source retention even when scans fail or no board is enabled.
    await repository.purge_expired_retention(now=run_time)
    boards = await repository.list_fetchable_boards()
    if not boards:
        raise RuntimeError("No approved employer boards are configured; discovery did not run")
    scans: list[BoardScanResult] = []
    for board in boards:
        try:
            jobs = await fetcher(board.config)
        except Exception as exc:
            logger.warning(
                "Discovery source failed; existing listings left unchanged",
                extra={"board_id": board.id, "provider": board.config.provider},
                exc_info=exc,
            )
            scans.append(
                BoardScanResult(
                    board_id=board.id,
                    provider=board.config.provider,
                    fetched=0,
                    upserted=0,
                    stale_cutoff=run_time - timedelta(days=stale_after_days),
                    error=type(exc).__name__,
                )
            )
            continue

        upserted = await repository.upsert_jobs(board=board, jobs=jobs, now=run_time)
        # Reconciliation only follows a successful complete fetch. We age listings
        # rather than immediately removing them when one scan omits a result.
        cutoff = run_time - timedelta(days=stale_after_days)
        await repository.mark_aged_listings_stale(
            board_id=board.id,
            older_than=cutoff,
        )
        scans.append(
            BoardScanResult(
                board_id=board.id,
                provider=board.config.provider,
                fetched=len(jobs),
                upserted=upserted,
                stale_cutoff=cutoff,
            )
        )

    succeeded = sum(scan.error is None for scan in scans)
    return DiscoveryRunResult(
        boards_seen=len(boards),
        boards_succeeded=succeeded,
        boards_failed=len(scans) - succeeded,
        jobs_upserted=sum(scan.upserted for scan in scans),
        scans=tuple(scans),
    )


async def _main() -> None:
    logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
    supabase_url = os.environ["SUPABASE_URL"]
    service_role_key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    stale_after_days = int(os.getenv("DISCOVERY_STALE_AFTER_DAYS", "14"))
    repository = SupabaseDiscoveryRepository(
        supabase_url=supabase_url,
        service_role_key=service_role_key,
    )
    try:
        result = await run_discovery_once(
            repository,
            stale_after_days=stale_after_days,
        )
        logger.info(
            "Discovery pass complete",
            extra={
                "boards_seen": result.boards_seen,
                "boards_succeeded": result.boards_succeeded,
                "boards_failed": result.boards_failed,
                "jobs_upserted": result.jobs_upserted,
            },
        )
        # Tolerate partial failures: a few flaky or mis-tokened boards must not
        # fail the whole run (and lose the jobs the healthy boards returned). Only
        # a total wipe-out is treated as a run failure.
        if result.boards_seen and result.boards_succeeded == 0:
            raise RuntimeError("All discovery board scans failed")
        if result.boards_failed:
            logger.warning(
                "%d of %d discovery board scan(s) failed; continuing with the rest",
                result.boards_failed,
                result.boards_seen,
            )
    finally:
        await repository.close()


if __name__ == "__main__":
    asyncio.run(_main())
