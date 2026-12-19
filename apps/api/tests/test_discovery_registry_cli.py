from __future__ import annotations

import json

import httpx
import pytest

from app.discovery.registry_cli import (
    RegistryClient,
    board_payload,
    source_payload,
)


def test_source_payload_is_disabled_and_requires_https_provenance() -> None:
    payload = source_payload(
        "greenhouse",
        official_docs_url="https://developers.greenhouse.io/job-board.html",
        terms_url="https://greenhouse.io/terms",
        rate_limit_per_minute=20,
        retention_days=30,
    )

    assert payload["enabled"] is False
    assert payload["access_status"] == "review_required"
    assert payload["commercial_use_allowed"] is False
    assert payload["official_docs_url"].startswith("https://")
    assert payload["terms_url"].startswith("https://")


@pytest.mark.parametrize("url", ["http://example.test/careers", "//example.test/careers", ""])
def test_source_payload_rejects_non_https_terms(url: str) -> None:
    with pytest.raises(ValueError, match="HTTPS"):
        source_payload(
            "lever",
            official_docs_url="https://api.lever.co/",
            terms_url=url,
            rate_limit_per_minute=20,
            retention_days=None,
        )


def test_source_payload_rejects_invalid_limits() -> None:
    with pytest.raises(ValueError, match="positive"):
        source_payload(
            "greenhouse",
            official_docs_url="https://example.test/docs",
            terms_url="https://example.test/terms",
            rate_limit_per_minute=0,
            retention_days=None,
        )


def test_board_payload_is_disabled_and_review_required() -> None:
    payload = board_payload(
        source_id="source-123",
        identifier="acme",
        company_name=" Acme Ltd ",
        official_careers_url="https://acme.example/careers",
        evidence_url="https://acme.example/careers",
        discovery_method="manual",
        region="global",
    )

    assert payload["company_name"] == "Acme Ltd"
    assert payload["enabled"] is False
    assert payload["access_review"] == "review_required"


def test_board_payload_rejects_invalid_identifier_and_http_evidence() -> None:
    with pytest.raises(ValueError, match="identifier"):
        board_payload(
            source_id="source-123",
            identifier="bad token",
            company_name="Acme",
            official_careers_url="https://acme.example/careers",
            evidence_url="https://acme.example/careers",
            discovery_method="manual",
            region="global",
        )
    with pytest.raises(ValueError, match="HTTPS"):
        board_payload(
            source_id="source-123",
            identifier="acme",
            company_name="Acme",
            official_careers_url="https://acme.example/careers",
            evidence_url="http://acme.example/careers",
            discovery_method="manual",
            region="global",
        )


def test_registry_client_posts_disabled_source_and_board() -> None:
    requests: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        if request.method == "POST" and request.url.path.endswith("/job_sources"):
            return httpx.Response(201, json=[{"id": "source-123", "provider": "greenhouse"}])
        if request.method == "GET" and request.url.path.endswith("/job_sources"):
            return httpx.Response(200, json=[{"id": "source-123"}])
        if request.method == "POST" and request.url.path.endswith("/employer_boards"):
            return httpx.Response(201, json=[{"id": "board-123", "company_name": "Acme Ltd"}])
        return httpx.Response(404)

    http = httpx.Client(transport=httpx.MockTransport(handler))
    registry = RegistryClient(
        supabase_url="https://project.supabase.co",
        service_role_key="test-service-role-key",
        client=http,
    )
    try:
        source = registry.add_source(
            source_payload(
                "greenhouse",
                official_docs_url="https://example.test/docs",
                terms_url="https://example.test/terms",
                rate_limit_per_minute=10,
                retention_days=None,
            )
        )
        source_id = registry.source_id("greenhouse")
        board = registry.add_board(
            board_payload(
                source_id=source_id,
                identifier="acme",
                company_name="Acme Ltd",
                official_careers_url="https://acme.example/careers",
                evidence_url="https://acme.example/careers",
                discovery_method="manual",
                region="global",
            )
        )
    finally:
        registry.close()
        http.close()

    assert source["id"] == "source-123"
    assert board["id"] == "board-123"
    source_post = next(
        request
        for request in requests
        if request.method == "POST" and request.url.path.endswith("/job_sources")
    )
    board_post = next(
        request
        for request in requests
        if request.method == "POST" and request.url.path.endswith("/employer_boards")
    )
    assert json.loads(source_post.content)["enabled"] is False
    assert json.loads(board_post.content)["enabled"] is False
    assert json.loads(board_post.content)["access_review"] == "review_required"


def test_registry_client_rejects_invalid_supabase_url() -> None:
    with pytest.raises(ValueError, match="HTTPS"):
        RegistryClient(supabase_url="http://project.supabase.co", service_role_key="key")
