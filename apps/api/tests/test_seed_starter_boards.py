"""Tests for the starter-board seed script.

These prove the two properties that matter for safety and correctness:
1. The curated data file parses and every board carries the fields the
   registry requires, with valid providers/regions and HTTPS URLs.
2. The payloads the seed path builds are always disabled and review-required,
   so running the seed can never enable or approve a board.

Network is mocked; no real provider or Supabase request is made.
"""

from __future__ import annotations

import json
from pathlib import Path

import httpx

from app.discovery.registry_cli import board_payload, source_payload
from scripts.seed_starter_boards import (
    DEFAULT_DATA_FILE,
    load_data,
    verify_token,
)

VALID_PROVIDERS = {"greenhouse", "lever"}
VALID_REGIONS = {"global", "eu"}


def test_data_file_exists_and_parses() -> None:
    data = load_data(DEFAULT_DATA_FILE)
    assert data["sources"], "at least one source expected"
    assert data["boards"], "at least one board expected"


def test_every_board_has_required_fields_and_valid_enums() -> None:
    data = load_data(DEFAULT_DATA_FILE)
    for board in data["boards"]:
        for field in (
            "provider",
            "identifier",
            "company_name",
            "careers_url",
            "evidence_url",
            "status",
        ):
            assert board.get(field), f"{board.get('identifier')} missing {field}"
        assert board["provider"] in VALID_PROVIDERS
        assert board.get("region", "global") in VALID_REGIONS
        assert board["careers_url"].startswith("https://")
        assert board["evidence_url"].startswith("https://")
        assert board["status"] in {"verified", "candidate"}


def test_at_least_one_verified_board_present() -> None:
    data = load_data(DEFAULT_DATA_FILE)
    verified = [b for b in data["boards"] if b.get("status") == "verified"]
    assert len(verified) >= 1


def test_seed_board_payloads_are_disabled_and_review_required() -> None:
    """The core safety guarantee: seeding cannot enable or approve anything."""
    data = load_data(DEFAULT_DATA_FILE)
    for board in data["boards"]:
        payload = board_payload(
            source_id="source-123",
            identifier=board["identifier"],
            company_name=board["company_name"],
            official_careers_url=board["careers_url"],
            evidence_url=board["evidence_url"],
            discovery_method="manual",
            region=board.get("region", "global"),
        )
        assert payload["enabled"] is False
        assert payload["access_review"] == "review_required"


def test_seed_source_payloads_are_disabled_and_non_commercial() -> None:
    data = load_data(DEFAULT_DATA_FILE)
    for src in data["sources"]:
        payload = source_payload(
            src["provider"],
            official_docs_url=src["official_docs_url"],
            terms_url=src["terms_url"],
            rate_limit_per_minute=int(src.get("rate_limit_per_minute", 30)),
            retention_days=src.get("retention_days"),
        )
        assert payload["enabled"] is False
        assert payload["access_status"] == "review_required"
        assert payload["commercial_use_allowed"] is False


def _client(handler) -> httpx.Client:
    return httpx.Client(transport=httpx.MockTransport(handler))


def test_verify_greenhouse_live_when_board_has_jobs() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("/jobs"):
            return httpx.Response(200, json={"jobs": [{"id": 1}], "meta": {"total": 1}})
        return httpx.Response(200, json={"name": "Example"})

    with _client(handler) as client:
        assert verify_token(client, "greenhouse", "example", "global") == "live"


def test_verify_greenhouse_empty_when_no_jobs() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("/jobs"):
            return httpx.Response(200, json={"jobs": [], "meta": {"total": 0}})
        return httpx.Response(200, json={"name": "Example"})

    with _client(handler) as client:
        assert verify_token(client, "greenhouse", "example", "global") == "empty"


def test_verify_greenhouse_not_found() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(404, json={"error": "not found"})

    with _client(handler) as client:
        assert verify_token(client, "greenhouse", "missing", "global") == "not-found"


def test_verify_lever_live_uses_eu_host_for_eu_region() -> None:
    seen_hosts: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen_hosts.append(request.url.host)
        return httpx.Response(200, json=[{"id": "a"}])

    with _client(handler) as client:
        assert verify_token(client, "lever", "example", "eu") == "live"
    assert seen_hosts == ["api.eu.lever.co"]


def test_verify_lever_empty() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=[])

    with _client(handler) as client:
        assert verify_token(client, "lever", "example", "global") == "empty"


def test_default_data_file_path_points_at_repo_doc() -> None:
    assert isinstance(DEFAULT_DATA_FILE, Path)
    assert DEFAULT_DATA_FILE.name == "starter-boards.json"
    # Guard against an accidental relative/shifted path in future edits.
    assert "docs" in DEFAULT_DATA_FILE.parts


def test_data_file_is_valid_json_utf8() -> None:
    raw = DEFAULT_DATA_FILE.read_text(encoding="utf-8")
    parsed = json.loads(raw)
    assert "boards" in parsed
