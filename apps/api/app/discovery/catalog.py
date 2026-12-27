"""Source capability catalogue.

A provider being listed here does not imply redistribution rights. Only sources
whose access and commercial reuse terms have been reviewed may be activated.
"""

from dataclasses import dataclass
from typing import Literal

AccessStatus = Literal["implemented", "permission_review", "credentials_required", "planned"]


@dataclass(frozen=True)
class SourceCapability:
    provider: str
    access_method: str
    status: AccessStatus
    board_identifier_required: bool
    notes: str


SOURCE_CATALOG = (
    SourceCapability(
        provider="greenhouse",
        access_method="official public job-board JSON API",
        status="implemented",
        board_identifier_required=True,
        notes=(
            "Per-employer board token; public read endpoint. "
            "Review redistribution terms before public republication."
        ),
    ),
    SourceCapability(
        provider="lever",
        access_method="official public postings API",
        status="implemented",
        board_identifier_required=True,
        notes=(
            "Per-employer site identifier; supports global and EU API hosts. "
            "Review redistribution terms before public republication."
        ),
    ),
    SourceCapability(
        provider="remoteok",
        access_method="public JSON feed",
        status="permission_review",
        board_identifier_required=False,
        notes=(
            "A deterministic normalizer is available for fixture-backed testing. "
            "Before activation, verify current feed terms, required Remote OK "
            "attribution and follow links, authenticated-product display rights, "
            "retention, and country-eligibility handling. No feed polling is enabled."
        ),
    ),
    SourceCapability(
        provider="ashby",
        access_method="public job-posting API / partner feed",
        status="permission_review",
        board_identifier_required=True,
        notes=(
            "Do not activate aggregation until provider permission or "
            "partner-feed terms are confirmed."
        ),
    ),
    SourceCapability(
        provider="smartrecruiters",
        access_method="official Posting API",
        status="permission_review",
        board_identifier_required=True,
        notes="Company identifier and permitted third-party reuse need review.",
    ),
    SourceCapability(
        provider="workable",
        access_method="career-site widget / partner API",
        status="permission_review",
        board_identifier_required=True,
        notes="Use only employer-authorized or documented partner access; no HTML scraping.",
    ),
    SourceCapability(
        provider="recruitee",
        access_method="career-site API / feed",
        status="permission_review",
        board_identifier_required=True,
        notes="Confirm applicable API terms and commercial reuse rights.",
    ),
    SourceCapability(
        provider="personio",
        access_method="career-page XML / API",
        status="permission_review",
        board_identifier_required=True,
        notes="Confirm customer authorization and feed terms before aggregation.",
    ),
    SourceCapability(
        provider="job_aggregators",
        access_method="licensed provider APIs",
        status="credentials_required",
        board_identifier_required=False,
        notes=(
            "Adzuna, Jooble, Careerjet, Talent.com and others require "
            "provider-specific credentials, contracts, attribution and reuse review."
        ),
    ),
    SourceCapability(
        provider="specialist_and_remote_boards",
        access_method="official APIs, feeds or partner integrations",
        status="permission_review",
        board_identifier_required=False,
        notes=(
            "Remote, technology, regional and specialist boards are onboarded "
            "individually after access and licence review."
        ),
    ),
    SourceCapability(
        provider="government_services",
        access_method="official public-sector APIs or feeds",
        status="permission_review",
        board_identifier_required=False,
        notes="Integrate country by country, respecting API eligibility and reuse conditions.",
    ),
    SourceCapability(
        provider="arbeitnow",
        access_method="Arbeitnow free public job-board API (no key)",
        status="implemented",
        board_identifier_required=True,
        notes=(
            "Free, open EU/remote aggregator (Join, Teamtailor, Recruitee, Comeet, …) "
            "broadening coverage beyond the ATSs we read directly. Query 'boards' "
            "(all, remote). Commercial use at scale should be arranged with Arbeitnow; "
            "stores a link back to the Arbeitnow listing."
        ),
    ),
    SourceCapability(
        provider="bundesagentur",
        access_method="German Federal Employment Agency job-search (community-documented)",
        status="implemented",
        board_identifier_required=True,
        notes=(
            "Cross-industry German public labour-market listings (healthcare, trades, "
            "retail, education, …). Query 'boards' (de-all, de-remote) rather than "
            "per-employer tokens. Unofficial API using the public app client id, so it "
            "may change without notice; stores a title/company/location summary plus a "
            "link back to the official listing (no full description). Enable per owner "
            "decision; keep the source gated until then."
        ),
    ),
)


def list_source_capabilities() -> list[dict[str, str | bool]]:
    return [
        {
            "provider": source.provider,
            "access_method": source.access_method,
            "status": source.status,
            "board_identifier_required": source.board_identifier_required,
            "notes": source.notes,
        }
        for source in SOURCE_CATALOG
    ]
