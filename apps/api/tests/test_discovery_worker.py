from __future__ import annotations

import asyncio
from datetime import UTC, datetime, timedelta

from app.discovery.repository import FetchableBoard
from app.discovery.sources import BoardConfig, DiscoveredJob, SourceFetchError
from app.discovery.worker import run_discovery_once

NOW = datetime(2026, 12, 19, 8, 0, tzinfo=UTC)
BOARD = FetchableBoard(
    id="board-1",
    source_id="source-1",
    config=BoardConfig("greenhouse", "acme", "Acme"),
    retention_days=30,
)
JOB = DiscoveredJob(
    source="greenhouse",
    source_job_id="job-1",
    title="Engineer",
    company="Acme",
    location="Frankfurt",
    workplace_type=None,
    description="Role description",
    canonical_url="https://boards.greenhouse.io/acme/jobs/1",
    published_at=NOW - timedelta(days=1),
    retrieved_at=NOW,
)


class FakeRepository:
    def __init__(self, boards: list[FetchableBoard] | None = None) -> None:
        self.boards = [BOARD] if boards is None else boards
        self.upserts: list[tuple[str, list[DiscoveredJob], datetime]] = []
        self.stale_calls: list[tuple[str, datetime]] = []
        self.retention_purge_calls: list[datetime] = []

    async def list_fetchable_boards(self) -> list[FetchableBoard]:
        return self.boards

    async def upsert_jobs(self, *, board, jobs, now) -> int:
        self.upserts.append((board.id, jobs, now))
        return len({job.source_job_id for job in jobs})

    async def mark_aged_listings_stale(self, *, board_id, older_than) -> None:
        self.stale_calls.append((board_id, older_than))

    async def purge_expired_retention(self, *, now) -> None:
        self.retention_purge_calls.append(now)


def test_success_upserts_and_reconciles_aged_listings() -> None:
    repository = FakeRepository()

    async def fetcher(config):
        return [JOB, JOB]

    result = asyncio.run(
        run_discovery_once(repository, fetcher=fetcher, now=NOW, stale_after_days=10)
    )

    assert result.boards_seen == 1
    assert result.boards_succeeded == 1
    assert result.boards_failed == 0
    assert result.jobs_upserted == 1
    assert repository.upserts == [("board-1", [JOB, JOB], NOW)]
    assert repository.stale_calls == [("board-1", NOW - timedelta(days=10))]
    assert repository.retention_purge_calls == [NOW]


def test_failed_fetch_does_not_upsert_or_mark_existing_jobs_stale() -> None:
    repository = FakeRepository()

    async def fetcher(config):
        raise SourceFetchError("provider unavailable")

    result = asyncio.run(run_discovery_once(repository, fetcher=fetcher, now=NOW))

    assert result.boards_failed == 1
    assert result.jobs_upserted == 0
    assert result.scans[0].error == "SourceFetchError"
    assert repository.upserts == []
    assert repository.stale_calls == []
    assert repository.retention_purge_calls == [NOW]
    assert repository.retention_purge_calls == [NOW]
    assert repository.retention_purge_calls == [NOW]


def test_stale_cutoff_must_be_positive() -> None:
    repository = FakeRepository()

    try:
        asyncio.run(run_discovery_once(repository, now=NOW, stale_after_days=0))
    except ValueError as exc:
        assert "at least one" in str(exc)
    else:
        raise AssertionError("Expected invalid stale threshold to fail")


def test_empty_registry_fails_instead_of_reporting_successful_empty_run() -> None:
    repository = FakeRepository(boards=[])

    try:
        asyncio.run(run_discovery_once(repository, now=NOW))
    except RuntimeError as exc:
        assert "No approved employer boards are configured" in str(exc)
    else:
        raise AssertionError("Expected an empty registry to fail clearly")

    assert repository.upserts == []
    assert repository.stale_calls == []
