import asyncio
from datetime import UTC, datetime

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
    assert jobs[0].published_at == datetime(2026, 12, 18, 10, tzinfo=UTC)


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


def test_untrusted_apply_url_falls_back_to_greenhouse_host() -> None:
    # An employer absolute_url on a non-Greenhouse host must never be stored as-is;
    # the job falls back to the canonical Greenhouse board URL rather than failing
    # the whole board scan.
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

    jobs = asyncio.run(run())
    assert len(jobs) == 1
    assert jobs[0].canonical_url == "https://boards.greenhouse.io/example/jobs/1"
    assert "evil.example" not in jobs[0].canonical_url


def test_greenhouse_custom_career_domain_is_accepted_via_fallback() -> None:
    # Boards like N26/HelloFresh point absolute_url at their own careers domain.
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "jobs": [
                    {
                        "id": 777,
                        "title": "Finance Manager",
                        "absolute_url": "https://n26.com/en-eu/careers/positions/777",
                        "location": {"name": "Berlin"},
                    }
                ]
            },
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("greenhouse", "n26"), client)

    jobs = asyncio.run(run())
    assert len(jobs) == 1
    assert jobs[0].canonical_url == "https://boards.greenhouse.io/n26/jobs/777"
    assert jobs[0].title == "Finance Manager"


def test_board_identifier_is_validated() -> None:
    with pytest.raises(ValueError):
        BoardConfig("greenhouse", "../other-board")  # type: ignore[arg-type]


def test_greenhouse_404_is_reported_as_a_board_error() -> None:
    async def run():
        async with httpx.AsyncClient(
            transport=httpx.MockTransport(lambda request: httpx.Response(404))
        ) as client:
            return await fetch_board_jobs(BoardConfig("greenhouse", "missing-board"), client)

    with pytest.raises(SourceFetchError, match="board not found"):
        asyncio.run(run())


@pytest.mark.parametrize(
    ("provider_value", "expected"),
    [
        ("on-site", "onsite"),
        ("onsite", "onsite"),
        ("remote", "remote"),
        ("hybrid", "hybrid"),
        ("unspecified", None),
    ],
)
def test_lever_workplace_type_uses_database_enum_values(provider_value, expected) -> None:
    from app.discovery.sources import _lever_workplace_type

    assert _lever_workplace_type(provider_value) == expected


def test_lever_pagination_honors_source_request_rate_limit(monkeypatch) -> None:
    from app.discovery import sources

    sources._REQUEST_NEXT_ALLOWED.clear()
    delays: list[float] = []

    async def record_sleep(delay: float) -> None:
        delays.append(delay)

    monkeypatch.setattr(sources.asyncio, "sleep", record_sleep)

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.params.get("skip") == "0":
            return httpx.Response(
                200,
                json=[
                    {
                        "id": f"job-{index}",
                        "text": "Engineer",
                        "hostedUrl": f"https://jobs.lever.co/example/job-{index}",
                    }
                    for index in range(100)
                ],
            )
        return httpx.Response(200, json=[])

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(
                BoardConfig("lever", "rate-limit-test", rate_limit_per_minute=6000),
                client,
            )

    jobs = asyncio.run(run())
    assert len(jobs) == 100
    assert len(delays) == 1
    assert delays[0] > 0


def test_remoteok_feed_normalizes_jobs_and_skips_legal_header() -> None:
    from app.discovery.sources import parse_remoteok_feed

    jobs = parse_remoteok_feed(
        [
            {"legal": "Please credit Remote OK and link to each original job."},
            {
                "id": 123,
                "position": "Python Backend Engineer",
                "company": "Example GmbH",
                "location": "Germany / Europe",
                "date": "2026-12-20T09:30:00+00:00",
                "url": "https://remoteok.com/remote-jobs/python-backend-engineer-123",
                "description": "Build reliable APIs.",
                "tags": ["python", "backend"],
            },
        ]
    )

    assert len(jobs) == 1
    assert jobs[0].source == "remoteok"
    assert jobs[0].source_job_id == "123"
    assert jobs[0].title == "Python Backend Engineer"
    assert jobs[0].company == "Example GmbH"
    assert jobs[0].location == "Germany / Europe"
    assert jobs[0].workplace_type == "remote"
    assert "Build reliable APIs.\nTags: python, backend" == jobs[0].description
    assert jobs[0].canonical_url.endswith("-123")
    assert jobs[0].published_at == datetime(2026, 12, 20, 9, 30, tzinfo=UTC)


@pytest.mark.parametrize(
    "url",
    [
        "http://remoteok.com/remote-jobs/123",
        "https://evil.example/remote-jobs/123",
        "https://remoteok.com.evil.example/remote-jobs/123",
        "https://user@remoteok.com/remote-jobs/123",
        "https://remoteok.com:8443/remote-jobs/123",
        "https://remoteok.com:invalid/remote-jobs/123",
    ],
)
def test_remoteok_feed_rejects_untrusted_listing_urls(url: str) -> None:
    from app.discovery.sources import parse_remoteok_feed

    with pytest.raises(SourceFetchError):
        parse_remoteok_feed([{"id": 1, "position": "Engineer", "company": "Example", "url": url}])


def test_remoteok_feed_rejects_non_list_payload() -> None:
    from app.discovery.sources import parse_remoteok_feed

    with pytest.raises(SourceFetchError, match="unexpected payload"):
        parse_remoteok_feed({"jobs": []})


def test_remoteok_fetch_is_disabled_by_default_without_network_request() -> None:
    from app.discovery.sources import fetch_remoteok_jobs

    def unexpected_request(request: httpx.Request) -> httpx.Response:
        raise AssertionError("disabled feed client must not make a request")

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(unexpected_request)) as client:
            return await fetch_remoteok_jobs(client)

    with pytest.raises(SourceFetchError, match="disabled"):
        asyncio.run(run())


def test_remoteok_fetches_json_only_after_explicit_opt_in() -> None:
    from app.discovery.sources import fetch_remoteok_jobs

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.method == "GET"
        assert request.url == "https://remoteok.com/api"
        assert request.headers["accept"] == "application/json"
        return httpx.Response(
            200,
            headers={"content-type": "application/json"},
            json=[
                {"legal": "Credit Remote OK and link original listings."},
                {
                    "id": "feed-1",
                    "position": "Python Engineer",
                    "company": "Example",
                    "url": "https://remoteok.com/remote-jobs/python-engineer-feed-1",
                },
            ],
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_remoteok_jobs(client, enabled=True)

    jobs = asyncio.run(run())
    assert len(jobs) == 1
    assert jobs[0].source_job_id == "feed-1"
    assert jobs[0].canonical_url == ("https://remoteok.com/remote-jobs/python-engineer-feed-1")


@pytest.mark.parametrize(
    ("response", "message"),
    [
        (
            httpx.Response(200, headers={"content-type": "text/html"}, text="<html>login</html>"),
            "non-JSON",
        ),
        (
            httpx.Response(302, headers={"location": "https://evil.example/api"}),
            "request failed",
        ),
        (
            httpx.Response(
                200,
                headers={
                    "content-type": "application/json",
                    "content-length": str(8 * 1024 * 1024 + 1),
                },
                content=b"[]",
            ),
            "size limit",
        ),
        (
            httpx.Response(
                200,
                headers={"content-type": "application/json"},
                content=b"{not-json",
            ),
            "invalid JSON",
        ),
    ],
)
def test_remoteok_fetch_rejects_bad_http_responses(response, message: str) -> None:
    from app.discovery.sources import fetch_remoteok_jobs

    async def run():
        async with httpx.AsyncClient(
            transport=httpx.MockTransport(lambda request: response)
        ) as client:
            return await fetch_remoteok_jobs(client, enabled=True)

    with pytest.raises(SourceFetchError, match=message):
        asyncio.run(run())


def test_ashby_jobs_are_normalized() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.host == "api.ashbyhq.com"
        return httpx.Response(
            200,
            json={
                "jobs": [
                    {
                        "id": "ab-1",
                        "title": "Customer Success Manager",
                        "location": "Berlin, Germany",
                        "isRemote": True,
                        "isListed": True,
                        "descriptionPlain": "Own the customer relationship.",
                        "jobUrl": "https://jobs.ashbyhq.com/example/ab-1",
                        "publishedAt": "2026-12-01T08:00:00Z",
                    },
                    {
                        "id": "ab-2",
                        "title": "Hidden role",
                        "isListed": False,
                        "jobUrl": "https://jobs.ashbyhq.com/example/ab-2",
                    },
                ]
            },
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("ashby", "example"), client)

    jobs = asyncio.run(run())
    assert len(jobs) == 1
    assert jobs[0].source == "ashby"
    assert jobs[0].source_job_id == "ab-1"
    assert jobs[0].title == "Customer Success Manager"
    assert jobs[0].location == "Berlin, Germany"
    assert jobs[0].workplace_type == "remote"
    assert jobs[0].description == "Own the customer relationship."
    assert jobs[0].canonical_url.endswith("/ab-1")
    assert jobs[0].published_at == datetime(2026, 12, 1, 8, tzinfo=UTC)


def test_ashby_rejects_untrusted_job_url() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={"jobs": [{"id": "x", "title": "Role", "jobUrl": "https://evil.example/x"}]},
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("ashby", "example"), client)

    with pytest.raises(SourceFetchError):
        asyncio.run(run())


def test_smartrecruiters_jobs_are_normalized_with_detail_description() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.host == "api.smartrecruiters.com"
        if request.url.path.endswith("/postings"):
            return httpx.Response(
                200,
                json={
                    "totalFound": 1,
                    "content": [
                        {
                            "id": "sr-1",
                            "name": "Accounts Payable Specialist",
                            "releasedDate": "2026-11-20T00:00:00.000Z",
                            "location": {"city": "Berlin", "country": "Germany", "remote": False},
                            "company": {"name": "Example AG"},
                        }
                    ],
                },
            )
        return httpx.Response(
            200,
            json={
                "postingUrl": "https://jobs.smartrecruiters.com/Example/sr-1-accounts-payable",
                "jobAd": {
                    "sections": {
                        "jobDescription": {"text": "<p>Process invoices.</p>"},
                        "qualifications": {"text": "<ul><li>Excel</li><li>Accounting</li></ul>"},
                    }
                },
            },
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("smartrecruiters", "Example"), client)

    jobs = asyncio.run(run())
    assert len(jobs) == 1
    assert jobs[0].source == "smartrecruiters"
    assert jobs[0].source_job_id == "sr-1"
    assert jobs[0].title == "Accounts Payable Specialist"
    assert jobs[0].company == "Example AG"
    assert jobs[0].location == "Berlin, Germany"
    assert "Process invoices" in jobs[0].description
    assert "Excel" in jobs[0].description
    assert jobs[0].canonical_url.startswith("https://jobs.smartrecruiters.com/")


def test_smartrecruiters_drops_posting_without_public_url() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("/postings"):
            return httpx.Response(
                200,
                json={"totalFound": 1, "content": [{"id": "sr-9", "name": "Role"}]},
            )
        return httpx.Response(200, json={"jobAd": {"sections": {}}})

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("smartrecruiters", "Example"), client)

    assert asyncio.run(run()) == []


def test_personio_xml_is_parsed() -> None:
    xml = """<?xml version="1.0" encoding="utf-8"?>
    <workzag-jobs>
      <position>
        <id>7788</id>
        <office>Munich</office>
        <department>People</department>
        <name>HR Generalist</name>
        <jobDescriptions>
          <jobDescription>
            <name>Role</name>
            <value><![CDATA[<p>Own onboarding &amp; payroll.</p>]]></value>
          </jobDescription>
          <jobDescription>
            <name>You</name>
            <value><![CDATA[<p>Recruiting experience.</p>]]></value>
          </jobDescription>
        </jobDescriptions>
        <employmentType>permanent</employmentType>
        <schedule>full-time</schedule>
        <createdAt>2026-11-15T10:00:00+00:00</createdAt>
      </position>
    </workzag-jobs>"""

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.host == "example.jobs.personio.de"
        return httpx.Response(200, text=xml, headers={"content-type": "text/xml"})

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("personio", "example"), client)

    jobs = asyncio.run(run())
    assert len(jobs) == 1
    assert jobs[0].source == "personio"
    assert jobs[0].source_job_id == "7788"
    assert jobs[0].title == "HR Generalist"
    assert jobs[0].location == "Munich"
    assert "onboarding & payroll" in jobs[0].description
    assert "Recruiting experience." in jobs[0].description
    assert jobs[0].canonical_url == "https://example.jobs.personio.de/job/7788"
    assert jobs[0].published_at == datetime(2026, 11, 15, 10, tzinfo=UTC)


def test_personio_invalid_xml_is_reported() -> None:
    async def run():
        async with httpx.AsyncClient(
            transport=httpx.MockTransport(lambda request: httpx.Response(200, text="<not-xml"))
        ) as client:
            return await fetch_board_jobs(BoardConfig("personio", "example"), client)

    with pytest.raises(SourceFetchError):
        asyncio.run(run())


def test_bundesagentur_jobs_are_normalized() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("gettoken_pc"):
            assert request.method == "POST"
            return httpx.Response(200, json={"access_token": "tok-123"})
        assert request.headers.get("OAuthAccessToken") == "tok-123"
        return httpx.Response(
            200,
            json={
                "stellenangebote": [
                    {
                        "refnr": "10000-1234567890-S",
                        "titel": "Gesundheits- und Krankenpfleger (m/w/d)",
                        "arbeitgeber": "Klinikum Berlin",
                        "arbeitsort": {"ort": "Berlin", "region": "Berlin"},
                        "aktuelleVeroeffentlichungsdatum": "2026-12-20",
                    },
                    {
                        "refnr": "10000-9999999999-S",
                        "beruf": "Verkäufer",
                        "arbeitgeber": "Handels GmbH",
                        "arbeitsort": {"ort": "München", "region": "Bayern"},
                        "aktuelleVeroeffentlichungsdatum": "2026-12-21",
                    },
                ]
            },
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("bundesagentur", "de-all"), client)

    jobs = asyncio.run(run())
    assert [job.title for job in jobs] == [
        "Gesundheits- und Krankenpfleger (m/w/d)",
        "Verkäufer",  # falls back to 'beruf' when 'titel' is absent
    ]
    first = jobs[0]
    assert first.source == "bundesagentur"
    assert first.source_job_id == "10000-1234567890-S"
    assert first.company == "Klinikum Berlin"
    assert first.location == "Berlin"  # region folded only when it differs from the city
    assert jobs[1].location == "München, Bayern"
    assert (
        first.canonical_url == "https://www.arbeitsagentur.de/jobsuche/jobdetail/10000-1234567890-S"
    )
    assert first.workplace_type is None  # de-all does not assert a work mode
    assert first.description is None  # search payload carries no full description
    assert first.published_at == datetime(2026, 12, 20, tzinfo=UTC)


def test_bundesagentur_remote_board_filters_and_flags_remote() -> None:
    seen_params: dict[str, str] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("gettoken_pc"):
            return httpx.Response(200, json={"access_token": "tok-xyz"})
        seen_params.update(request.url.params)
        return httpx.Response(
            200,
            json={
                "stellenangebote": [
                    {
                        "refnr": "abc-1",
                        "titel": "Remote Steuerfachangestellter",
                        "arbeitgeber": "Kanzlei Online",
                        "arbeitsort": {"ort": "Hamburg"},
                        "aktuelleVeroeffentlichungsdatum": "2026-12-22",
                    }
                ]
            },
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("bundesagentur", "de-remote"), client)

    jobs = asyncio.run(run())
    assert seen_params.get("arbeitszeit") == "ho"
    assert seen_params.get("veroeffentlichtseit") == "7"
    assert jobs[0].workplace_type == "remote"


def test_bundesagentur_unknown_query_is_rejected() -> None:
    async def run():
        async with httpx.AsyncClient(
            transport=httpx.MockTransport(lambda request: httpx.Response(200, json={}))
        ) as client:
            return await fetch_board_jobs(BoardConfig("bundesagentur", "de-unknown"), client)

    with pytest.raises(SourceFetchError, match="Unknown Bundesagentur query"):
        asyncio.run(run())


def test_arbeitnow_jobs_are_normalized() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/api/job-board-api"
        return httpx.Response(
            200,
            json={
                "data": [
                    {
                        "slug": "pflegefachkraft-berlin-123",
                        "title": "Pflegefachkraft (m/w/d)",
                        "company_name": "Pflegedienst Berlin",
                        "location": "Berlin",
                        "remote": False,
                        "description": "<p>Wir suchen Verstärkung.</p>",
                        "url": "https://www.arbeitnow.com/jobs/pflegefachkraft-berlin-123",
                        "created_at": 1798360239,
                    }
                ]
            },
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("arbeitnow", "all"), client)

    jobs = asyncio.run(run())
    assert len(jobs) == 1
    job = jobs[0]
    assert job.source == "arbeitnow"
    assert job.source_job_id == "pflegefachkraft-berlin-123"
    assert job.title == "Pflegefachkraft (m/w/d)"
    assert job.company == "Pflegedienst Berlin"
    assert job.location == "Berlin"
    assert job.workplace_type is None
    assert job.canonical_url == "https://www.arbeitnow.com/jobs/pflegefachkraft-berlin-123"
    assert job.published_at == datetime(2026, 12, 27, 8, 30, 39, tzinfo=UTC)


def test_arbeitnow_remote_board_keeps_only_remote() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "data": [
                    {
                        "slug": "onsite-1",
                        "title": "Onsite Role",
                        "company_name": "ACME",
                        "location": "Munich",
                        "remote": False,
                        "url": "https://www.arbeitnow.com/jobs/onsite-1",
                        "created_at": 1798360239,
                    },
                    {
                        "slug": "remote-1",
                        "title": "Remote Role",
                        "company_name": "ACME",
                        "location": "Europe",
                        "remote": True,
                        "url": "https://www.arbeitnow.com/jobs/remote-1",
                        "created_at": 1798360239,
                    },
                ]
            },
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("arbeitnow", "remote"), client)

    jobs = asyncio.run(run())
    assert [j.source_job_id for j in jobs] == ["remote-1"]
    assert jobs[0].workplace_type == "remote"


def test_arbeitnow_skips_untrusted_listing_url_without_aborting_board() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "data": [
                    {
                        "slug": "evil-1",
                        "title": "Role",
                        "company_name": "ACME",
                        "location": "Berlin",
                        "remote": False,
                        "url": "https://evil.example/jobs/evil-1",
                        "created_at": 1798360239,
                    },
                    {
                        "slug": "good-1",
                        "title": "Good Role",
                        "company_name": "ACME",
                        "location": "Berlin",
                        "remote": False,
                        "url": "https://www.arbeitnow.com/jobs/good-1",
                        "created_at": 1798360239,
                    },
                ]
            },
        )

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await fetch_board_jobs(BoardConfig("arbeitnow", "all"), client)

    # The off-host entry is skipped; the valid one is still ingested.
    jobs = asyncio.run(run())
    assert [j.source_job_id for j in jobs] == ["good-1"]


def test_arbeitnow_unknown_query_is_rejected() -> None:
    async def run():
        async with httpx.AsyncClient(
            transport=httpx.MockTransport(lambda request: httpx.Response(200, json={"data": []}))
        ) as client:
            return await fetch_board_jobs(BoardConfig("arbeitnow", "bogus"), client)

    with pytest.raises(SourceFetchError, match="Unknown Arbeitnow query"):
        asyncio.run(run())
