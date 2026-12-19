import asyncio
from datetime import datetime, timezone

import httpx
import pytest

from app.discovery.sources import (
    BoardConfig,
    SourceFetchError,
    fetch_board_jobs,
)


def test_greenhouse_jobs_are_normalized() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.host == "boards-api.greenhouse.io"
        return httpx.Response(
            200,
            json={
                "jobs": [
                    {
                        "id": 42,
                        "title": "Backend Engineer",
                        "company_name": "Example Ltd",
                        "location": {"name": "Remote - Europe"},
                        "absolute_url": "https://boards.greenhouse.io/example/jobs/42",
                        "updated_at": "2026-12-18T10:00:00Z",
                        "content": "<p>Build APIs</p>",
                    }
                ]
            },
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("greenhouse", "example"), client)

    jobs = asyncio.run(run())

    assert len(jobs) == 1
    assert jobs[0].source_job_id == "42"
    assert jobs[0].title == "Backend Engineer"
    assert jobs[0].company == "Example Ltd"
    assert jobs[0].location == "Remote - Europe"
    assert jobs[0].canonical_url.endswith("/42")
    assert jobs[0].published_at == datetime(2026, 12, 18, 10, tzinfo=timezone.utc)


def test_lever_jobs_are_normalized_and_timestamp_converted() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json=[
                {
                    "id": "job-7",
                    "text": "Platform Engineer",
                    "categories": {"location": "Berlin", "team": "Platform"},
                    "workplaceType": "hybrid",
                    "descriptionPlain": "Own infrastructure",
                    "hostedUrl": "https://jobs.lever.co/example/job-7",
                    "createdAt": 1797588000000,
                }
            ],
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("lever", "example"), client)

    jobs = asyncio.run(run())

    assert len(jobs) == 1
    assert jobs[0].company == "example"
    assert jobs[0].workplace_type == "hybrid"
    assert jobs[0].location == "Berlin"
    assert jobs[0].published_at is not None


def test_rejects_untrusted_apply_urls() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "jobs": [
                    {
                        "id": 1,
                        "title": "Role",
                        "absolute_url": "https://evil.example/apply",
                    }
                ]
            },
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("greenhouse", "example"), client)

    with pytest.raises(SourceFetchError):
        asyncio.run(run())


def test_board_identifier_is_validated() -> None:
    with pytest.raises(ValueError):
        BoardConfig("greenhouse", "../other-board")  # type: ignore[arg-type]
