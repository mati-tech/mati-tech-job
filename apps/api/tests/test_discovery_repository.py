from __future__ import annotations

import asyncio
from datetime import UTC, datetime

import httpx

from app.discovery.repository import FetchableBoard, SupabaseDiscoveryRepository
from app.discovery.sources import BoardConfig, DiscoveredJob

NOW = datetime(2026, 12, 19, 8, 0, tzinfo=UTC)


def job(job_id: str) -> DiscoveredJob:
    return DiscoveredJob(
        source="greenhouse",
        source_job_id=job_id,
        title="Engineer",
        company="Acme",
        location="Frankfurt",
        workplace_type=None,
        description="Build systems",
        canonical_url=f"https://boards.greenhouse.io/acme/jobs/{job_id}",
        published_at=None,
        retrieved_at=NOW,
    )


def test_registry_query_only_returns_approved_supported_boards() -> None:
    seen: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(
            200,
            json=[
                {
                    "id": "board-1",
                    "source_id": "source-1",
                    "identifier": "acme",
                    "company_name": "Acme",
                    "region": "global",
                    "job_sources": {
                        "provider": "greenhouse",
                        "enabled": True,
                        "access_status": "approved",
                        "commercial_use_allowed": True,
                        "retention_days": 30,
                        "rate_limit_per_minute": 30,
                    },
                }
            ],
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            repository = SupabaseDiscoveryRepository(
                supabase_url="https://project.supabase.co", service_role_key="secret", client=client
            )
            return await repository.list_fetchable_boards()

    boards = asyncio.run(run())
    assert len(boards) == 1
    assert boards[0].config == BoardConfig("greenhouse", "acme", "Acme", rate_limit_per_minute=30)
    params = dict(seen[0].url.params)
    assert params["enabled"] == "eq.true"
    assert params["access_review"] == "eq.approved"
    assert params["job_sources.enabled"] == "eq.true"
    assert params["job_sources.commercial_use_allowed"] == "eq.true"
    assert "rate_limit_per_minute" in params["select"]


def test_upsert_is_source_idempotent_and_sets_approved_publication_fields() -> None:
    captured: list[tuple[httpx.Request, bytes]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured.append((request, request.read()))
        return httpx.Response(201)

    board = FetchableBoard(
        id="board-1",
        source_id="source-1",
        config=BoardConfig("greenhouse", "acme", "Acme"),
        retention_days=30,
    )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            repository = SupabaseDiscoveryRepository(
                supabase_url="https://project.supabase.co", service_role_key="secret", client=client
            )
            return await repository.upsert_jobs(
                board=board, jobs=[job("same-id"), job("same-id"), job("second-id")], now=NOW
            )

    count = asyncio.run(run())
    assert count == 2
    request, body = captured[0]
    assert request.method == "POST"
    assert dict(request.url.params)["on_conflict"] == "source_id,external_job_id"
    assert request.headers["Prefer"] == "resolution=merge-duplicates,return=minimal"
    assert b'"source_name":"Greenhouse"' in body
    assert b'"redistribution_allowed":true' in body
    assert b'"is_published":true' in body
    assert b'"listing_status":"active"' in body
    # ATS workplace type does not establish applicant-country eligibility.
    # Leave the new database field untouched so its safe default remains unknown.
    assert b'"remote_eligibility"' not in body
    assert b'"eligible_countries"' not in body
    assert b'"expires_at"' not in body
    assert b'"retention_expires_at":"2027-01-18T08:00:00+00:00"' in body


def test_purge_deletes_only_rows_past_the_source_retention_deadline() -> None:
    seen: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(204)

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            repository = SupabaseDiscoveryRepository(
                supabase_url="https://project.supabase.co", service_role_key="secret", client=client
            )
            await repository.purge_expired_retention(now=NOW)

    asyncio.run(run())
    assert len(seen) == 1
    assert seen[0].method == "DELETE"
    assert dict(seen[0].url.params) == {"retention_expires_at": f"lt.{NOW.isoformat()}"}
    assert seen[0].headers["Prefer"] == "return=minimal"


def test_mark_aged_listings_stale_only_targets_old_active_rows_for_one_board() -> None:
    seen: list[tuple[httpx.Request, bytes]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append((request, request.read()))
        return httpx.Response(204)

    cutoff = datetime(2026, 12, 5, 8, 0, tzinfo=UTC)

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            repository = SupabaseDiscoveryRepository(
                supabase_url="https://project.supabase.co", service_role_key="secret", client=client
            )
            await repository.mark_aged_listings_stale(board_id="board-1", older_than=cutoff)

    asyncio.run(run())
    assert len(seen) == 1
    request, body = seen[0]
    assert request.method == "PATCH"
    assert request.url.path.endswith("/discovered_jobs")
    assert dict(request.url.params) == {
        "employer_board_id": "eq.board-1",
        "listing_status": "eq.active",
        "last_seen_at": f"lt.{cutoff.isoformat()}",
    }
    assert request.headers["Prefer"] == "return=minimal"
    assert body == b'{"listing_status":"stale","is_published":false}'


def test_registry_includes_bundesagentur_but_skips_unimplemented_providers() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json=[
                {
                    "id": "board-ba",
                    "source_id": "source-ba",
                    "identifier": "de-all",
                    "company_name": None,
                    "region": "eu",
                    "job_sources": {
                        "provider": "bundesagentur",
                        "enabled": True,
                        "access_status": "approved",
                        "commercial_use_allowed": True,
                        "retention_days": 30,
                        "rate_limit_per_minute": 20,
                    },
                },
                {
                    "id": "board-sr",
                    "source_id": "source-sr",
                    "identifier": "DeliveryHero",
                    "company_name": "Delivery Hero",
                    "region": "eu",
                    "job_sources": {
                        "provider": "smartrecruiters",
                        "enabled": True,
                        "access_status": "approved",
                        "commercial_use_allowed": True,
                        "retention_days": 30,
                        "rate_limit_per_minute": 10,
                    },
                },
            ],
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            repository = SupabaseDiscoveryRepository(
                supabase_url="https://project.supabase.co", service_role_key="secret", client=client
            )
            return await repository.list_fetchable_boards()

    boards = asyncio.run(run())
    assert [b.config.provider for b in boards] == ["bundesagentur"]
    assert boards[0].config == BoardConfig(
        "bundesagentur", "de-all", region="eu", rate_limit_per_minute=20
    )
