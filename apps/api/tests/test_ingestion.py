import asyncio
from datetime import datetime, timezone
import httpx
import pytest
from app.ingestion.connectors import ConnectorError, GreenhouseConnector, LeverConnector, connector_for
from app.ingestion.models import JobSource

def source(provider="greenhouse",**overrides):
    values={"id":"source-1","provider":provider,"board_token":"example-board","region":"global","company_name":"Example Co","permission_status":"approved","permission_basis":"Written syndication permission","terms_url":"https://example.com/terms","is_enabled":True}; values.update(overrides); return JobSource.model_validate(values)

def test_greenhouse_normalizes_jobs_without_inventing_work_mode():
    async def scenario():
        def handler(request):
            assert request.url.host=="boards-api.greenhouse.io"
            return httpx.Response(200,json={"jobs":[{"id":42,"title":"Backend Engineer","absolute_url":"https://boards.greenhouse.io/example/jobs/42","location":{"name":"Berlin, Germany"},"updated_at":"2026-12-01T12:00:00Z","content":"<p>Build APIs</p>"}]})
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client: jobs=await GreenhouseConnector(client=client).fetch(source())
        assert len(jobs)==1 and jobs[0].source_job_id=="42" and jobs[0].work_mode=="unknown"
        assert jobs[0].source_posted_at==datetime(2026,12,1,12,0,tzinfo=timezone.utc) and jobs[0].description_html=="<p>Build APIs</p>"
    asyncio.run(scenario())

def test_lever_uses_eu_endpoint_and_explicit_workplace_type():
    async def scenario():
        def handler(request):
            assert request.url.host=="api.eu.lever.co"
            return httpx.Response(200,json=[{"id":"abc-123","text":"Platform Engineer","hostedUrl":"https://jobs.lever.co/example/abc-123","createdAt":1796126400000,"workplaceType":"remote","categories":{"location":"Germany"},"description":"<div>Operate infrastructure</div>"}])
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client: jobs=await LeverConnector(client=client).fetch(source("lever",region="eu"))
        assert len(jobs)==1 and jobs[0].work_mode=="remote" and jobs[0].canonical_url.host=="jobs.lever.co"
    asyncio.run(scenario())

def test_invalid_board_token_is_rejected_before_network_request():
    async def scenario():
        async with httpx.AsyncClient(transport=httpx.MockTransport(lambda request: pytest.fail("network must not be called"))) as client:
            with pytest.raises(ConnectorError,match="Invalid ATS board identifier"): await GreenhouseConnector(client=client).fetch(source(board_token="../../private"))
    asyncio.run(scenario())

def test_unapproved_source_cannot_be_activated():
    with pytest.raises(ConnectorError,match="not approved"): connector_for(source(permission_status="pending"))

def test_greenhouse_redirects_are_rejected():
    async def scenario():
        def handler(request): return httpx.Response(302,headers={"Location":"http://169.254.169.254/latest/meta-data"})
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            with pytest.raises(ConnectorError,match="redirect rejected"): await GreenhouseConnector(client=client).fetch(source())
    asyncio.run(scenario())
