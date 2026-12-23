"""Register the curated starter employer boards as DISABLED, review-required rows.

This script is a thin, auditable wrapper around ``app.discovery.registry_cli``.
It reads ``docs/starter-boards.json`` and, for each source and board, builds the
exact same disabled-by-default payloads the CLI uses, so it inherits the CLI's
core guarantee: **it cannot enable or approve anything.** Enabling a board is a
separate owner action after an access/reuse review (AGENT.md rule 3, AUD-002).

Modes (safe by default):

  # 1. Dry run (default): print what WOULD be registered. Touches nothing.
  python -m scripts.seed_starter_boards

  # 2. Verify tokens are live against the provider's public API. No Supabase.
  #    (Needs network access to boards-api.greenhouse.io / api.lever.co.)
  python -m scripts.seed_starter_boards --verify

  # 3. Apply: register sources + boards as DISABLED rows in Supabase.
  #    Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.
  #    Add --only-verified to register only boards confirmed live this run.
  python -m scripts.seed_starter_boards --apply [--verify] [--only-verified]

Run from ``apps/api``. The data file path can be overridden with --file.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from typing import Any

import httpx

from app.discovery.registry_cli import (
    RegistryClient,
    board_payload,
    source_payload,
)

DEFAULT_DATA_FILE = Path(__file__).resolve().parents[3] / "docs" / "starter-boards.json"

GREENHOUSE_BOARD_META = "https://boards-api.greenhouse.io/v1/boards/{identifier}"
LEVER_POSTINGS = "https://api.lever.co/v0/postings/{identifier}?mode=json&limit=1"
LEVER_POSTINGS_EU = "https://api.eu.lever.co/v0/postings/{identifier}?mode=json&limit=1"


def load_data(path: Path) -> dict[str, Any]:
    with path.open(encoding="utf-8") as handle:
        data = json.load(handle)
    if not isinstance(data, dict) or "sources" not in data or "boards" not in data:
        raise ValueError("Data file must contain 'sources' and 'boards' keys")
    return data


def verify_token(client: httpx.Client, provider: str, identifier: str, region: str) -> str:
    """Return 'live', 'empty', or a short failure reason. Read-only."""
    try:
        if provider == "greenhouse":
            resp = client.get(GREENHOUSE_BOARD_META.format(identifier=identifier))
            if resp.status_code == 404:
                return "not-found"
            resp.raise_for_status()
            # Board exists. Check it has at least one job.
            jobs = client.get(
                GREENHOUSE_BOARD_META.format(identifier=identifier) + "/jobs?content=false"
            )
            jobs.raise_for_status()
            payload = jobs.json()
            total = 0
            if isinstance(payload, dict):
                total = len(payload.get("jobs", []) or [])
            return "live" if total > 0 else "empty"
        if provider == "lever":
            url = (LEVER_POSTINGS_EU if region == "eu" else LEVER_POSTINGS).format(
                identifier=identifier
            )
            resp = client.get(url)
            if resp.status_code == 404:
                return "not-found"
            resp.raise_for_status()
            payload = resp.json()
            if not isinstance(payload, list):
                return "unexpected-payload"
            return "live" if payload else "empty"
        return "unsupported-provider"
    except httpx.HTTPError as exc:
        return f"http-error:{type(exc).__name__}"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--file", type=Path, default=DEFAULT_DATA_FILE)
    parser.add_argument(
        "--verify",
        action="store_true",
        help="Check each board token against the provider's public API (read-only).",
    )
    parser.add_argument(
        "--apply",
        action="store_true",
        help="Register sources and boards as DISABLED rows in Supabase.",
    )
    parser.add_argument(
        "--only-verified",
        action="store_true",
        help="With --apply, register only boards confirmed 'live' in this run.",
    )
    parser.add_argument(
        "--include-candidates",
        action="store_true",
        help="Also process boards marked status='candidate' (default: verified only).",
    )
    args = parser.parse_args(argv)

    try:
        data = load_data(args.file)
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(f"Could not read data file: {exc}", file=sys.stderr)
        return 1

    boards = [b for b in data["boards"] if args.include_candidates or b.get("status") == "verified"]
    print(f"Data file: {args.file}")
    print(f"Sources: {len(data['sources'])}  Boards to process: {len(boards)}")
    print("Mode: " + ("APPLY (writes disabled rows)" if args.apply else "DRY RUN"))
    print("-" * 60)

    verification: dict[str, str] = {}
    if args.verify:
        with httpx.Client(
            timeout=httpx.Timeout(20.0, connect=5.0),
            follow_redirects=False,
            headers={"User-Agent": "MatiTechJobDiscovery/0.1 (+registry seed verify)"},
        ) as client:
            for board in boards:
                key = f"{board['provider']}:{board['identifier']}"
                result = verify_token(
                    client, board["provider"], board["identifier"], board.get("region", "global")
                )
                verification[key] = result
                print(f"  verify {key:40s} -> {result}")
        print("-" * 60)

    if not args.apply:
        print("Dry run complete. No source or board was registered.")
        if not args.verify:
            print("Tip: add --verify to check tokens, or --apply to register disabled rows.")
        return 0

    supabase_url = os.getenv("SUPABASE_URL", "")
    service_role_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    try:
        registry = RegistryClient(supabase_url=supabase_url, service_role_key=service_role_key)
    except ValueError as exc:
        print(f"Cannot apply: {exc}", file=sys.stderr)
        return 1

    registered_boards = 0
    try:
        # Register sources first (idempotent-ish: a duplicate provider will error,
        # which is fine — the board step looks the source up by provider).
        for src in data["sources"]:
            try:
                payload = source_payload(
                    src["provider"],
                    official_docs_url=src["official_docs_url"],
                    terms_url=src["terms_url"],
                    rate_limit_per_minute=int(src.get("rate_limit_per_minute", 30)),
                    retention_days=src.get("retention_days"),
                )
                registry.add_source(payload)
                print(f"  source {src['provider']}: registered (disabled)")
            except (httpx.HTTPError, ValueError, RuntimeError) as exc:
                print(f"  source {src['provider']}: skipped ({exc})")

        for board in boards:
            key = f"{board['provider']}:{board['identifier']}"
            if args.only_verified and verification.get(key) != "live":
                print(f"  board  {key}: skipped (not verified live)")
                continue
            try:
                payload = board_payload(
                    source_id=registry.source_id(board["provider"]),
                    identifier=board["identifier"],
                    company_name=board["company_name"],
                    official_careers_url=board["careers_url"],
                    evidence_url=board["evidence_url"],
                    discovery_method="manual",
                    region=board.get("region", "global"),
                )
                registry.add_board(payload)
                registered_boards += 1
                print(f"  board  {key}: registered (DISABLED, review required)")
            except (httpx.HTTPError, ValueError, RuntimeError) as exc:
                print(f"  board  {key}: skipped ({exc})")
    finally:
        registry.close()

    print("-" * 60)
    print(f"Done. {registered_boards} board(s) registered as DISABLED, review-required.")
    print("No board is enabled. Enabling is a separate owner decision after review.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
