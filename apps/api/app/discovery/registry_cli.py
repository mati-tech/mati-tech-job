"""Safe, disabled-by-default tooling for the employer discovery registry.

Examples:
  python -m app.discovery.registry_cli add-source greenhouse \
    --official-docs-url https://developers.greenhouse.io/job-board.html \
    --terms-url https://www.greenhouse.com/terms
  python -m app.discovery.registry_cli add-board greenhouse acme \
    --company-name "Acme Ltd" --careers-url https://acme.example/careers \
    --evidence-url https://acme.example/careers

This CLI can register candidates only. It cannot approve or enable sources or boards.
"""

from __future__ import annotations

import argparse
import os
import re
import sys
from typing import Any
from urllib.parse import urlparse

import httpx

PROVIDERS = ("greenhouse", "lever")
DISCOVERY_METHODS = ("manual", "employer_submission", "partner_feed")
BOARD_IDENTIFIER = re.compile(r"^[A-Za-z0-9._-]{1,120}$")


def validate_https_url(value: str, field_name: str) -> str:
    parsed = urlparse(value)
    if (
        parsed.scheme != "https"
        or not parsed.hostname
        or parsed.username is not None
        or parsed.password is not None
    ):
        raise ValueError(f"{field_name} must be an absolute HTTPS URL")
    return value


def source_payload(
    provider: str,
    *,
    official_docs_url: str,
    terms_url: str,
    rate_limit_per_minute: int,
    retention_days: int | None,
) -> dict[str, Any]:
    if provider not in PROVIDERS:
        raise ValueError("Unsupported provider")
    if rate_limit_per_minute < 1:
        raise ValueError("rate_limit_per_minute must be positive")
    if retention_days is not None and retention_days < 1:
        raise ValueError("retention_days must be positive")
    return {
        "provider": provider,
        "official_docs_url": validate_https_url(official_docs_url, "official_docs_url"),
        "terms_url": validate_https_url(terms_url, "terms_url"),
        "access_method": "official_api",
        "access_status": "review_required",
        "commercial_use_allowed": False,
        "attribution_required": False,
        "retention_days": retention_days,
        "rate_limit_per_minute": rate_limit_per_minute,
        "enabled": False,
    }


def board_payload(
    *,
    source_id: str,
    identifier: str,
    company_name: str,
    official_careers_url: str,
    evidence_url: str,
    discovery_method: str,
    region: str,
) -> dict[str, Any]:
    if not source_id.strip():
        raise ValueError("A registered source is required")
    if not BOARD_IDENTIFIER.fullmatch(identifier):
        raise ValueError("Invalid ATS board identifier")
    if not company_name.strip() or len(company_name.strip()) > 180:
        raise ValueError("company_name must contain 1 to 180 characters")
    if discovery_method not in DISCOVERY_METHODS:
        raise ValueError("Unsupported discovery method")
    if region not in ("global", "eu"):
        raise ValueError("region must be global or eu")
    return {
        "source_id": source_id,
        "identifier": identifier,
        "company_name": company_name.strip(),
        "official_careers_url": validate_https_url(
            official_careers_url, "official_careers_url"
        ),
        "evidence_url": validate_https_url(evidence_url, "evidence_url"),
        "discovery_method": discovery_method,
        "access_review": "review_required",
        "enabled": False,
        "region": region,
    }


class RegistryClient:
    def __init__(
        self,
        *,
        supabase_url: str,
        service_role_key: str,
        client: httpx.Client | None = None,
    ) -> None:
        parsed = urlparse(supabase_url)
        if (
            parsed.scheme != "https"
            or not parsed.hostname
            or parsed.username is not None
            or parsed.password is not None
        ):
            raise ValueError("SUPABASE_URL must be an absolute HTTPS URL")
        if not service_role_key.strip():
            raise ValueError("SUPABASE_SERVICE_ROLE_KEY is required")
        self.base_url = supabase_url.rstrip("/") + "/rest/v1"
        self.client = client or httpx.Client(
            timeout=httpx.Timeout(15.0, connect=5.0),
            follow_redirects=False,
            headers={
                "apikey": service_role_key,
                "Authorization": f"Bearer {service_role_key}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
        )
        self._owns_client = client is None

    def close(self) -> None:
        if self._owns_client:
            self.client.close()

    def add_source(self, payload: dict[str, Any]) -> dict[str, Any]:
        response = self.client.post(
            f"{self.base_url}/job_sources",
            headers={"Prefer": "return=representation"},
            json=payload,
        )
        response.raise_for_status()
        rows = response.json()
        if not isinstance(rows, list) or len(rows) != 1 or not isinstance(rows[0], dict):
            raise RuntimeError("Supabase did not return the created source")
        return rows[0]

    def source_id(self, provider: str) -> str:
        response = self.client.get(
            f"{self.base_url}/job_sources",
            params={"select": "id", "provider": f"eq.{provider}"},
        )
        response.raise_for_status()
        rows = response.json()
        if not isinstance(rows, list) or len(rows) != 1 or not isinstance(rows[0], dict):
            raise ValueError("Source not found; add the provider source first")
        source_id = rows[0].get("id")
        if not isinstance(source_id, str) or not source_id:
            raise RuntimeError("Supabase returned an invalid source identifier")
        return source_id

    def add_board(self, payload: dict[str, Any]) -> dict[str, Any]:
        response = self.client.post(
            f"{self.base_url}/employer_boards",
            headers={"Prefer": "return=representation"},
            json=payload,
        )
        response.raise_for_status()
        rows = response.json()
        if not isinstance(rows, list) or len(rows) != 1 or not isinstance(rows[0], dict):
            raise RuntimeError("Supabase did not return the created employer board")
        return rows[0]


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Register disabled job-source candidates.")
    commands = parser.add_subparsers(dest="command", required=True)

    source = commands.add_parser("add-source", help="Register a provider as review-required.")
    source.add_argument("provider", choices=PROVIDERS)
    source.add_argument("--official-docs-url", required=True)
    source.add_argument("--terms-url", required=True)
    source.add_argument("--rate-limit-per-minute", type=int, default=30)
    source.add_argument("--retention-days", type=int)

    board = commands.add_parser("add-board", help="Register an employer board as disabled.")
    board.add_argument("provider", choices=PROVIDERS)
    board.add_argument("identifier")
    board.add_argument("--company-name", required=True)
    board.add_argument("--careers-url", required=True)
    board.add_argument("--evidence-url", required=True)
    board.add_argument("--discovery-method", choices=DISCOVERY_METHODS, default="manual")
    board.add_argument("--region", choices=("global", "eu"), default="global")
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    supabase_url = os.getenv("SUPABASE_URL", "")
    service_role_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    try:
        registry = RegistryClient(
            supabase_url=supabase_url,
            service_role_key=service_role_key,
        )
    except ValueError as exc:
        parser.error(str(exc))

    try:
        if args.command == "add-source":
            payload = source_payload(
                args.provider,
                official_docs_url=args.official_docs_url,
                terms_url=args.terms_url,
                rate_limit_per_minute=args.rate_limit_per_minute,
                retention_days=args.retention_days,
            )
            record = registry.add_source(payload)
            print(f"Registered source {record.get('provider')} (disabled; review required).")
        else:
            payload = board_payload(
                source_id=registry.source_id(args.provider),
                identifier=args.identifier,
                company_name=args.company_name,
                official_careers_url=args.careers_url,
                evidence_url=args.evidence_url,
                discovery_method=args.discovery_method,
                region=args.region,
            )
            record = registry.add_board(payload)
            print(
                f"Registered board {record.get('company_name')} "
                               "(disabled; review required)."
            )
    except (ValueError, httpx.HTTPError, RuntimeError) as exc:
        print(f"Registry operation failed: {exc}", file=sys.stderr)
        return 1
    finally:
        registry.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
