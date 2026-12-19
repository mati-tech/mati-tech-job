"""Vetted employer-board registry.

The registry is deliberately data-driven and starts empty. Entries must be backed
by an official employer careers page and an explicit reuse/access review before
they can be used by the ingestion connectors.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import datetime
from typing import Literal
from urllib.parse import urlparse

from app.discovery.sources import BoardConfig, Provider

AccessReview = Literal["approved", "review_required", "denied"]
DiscoveryMethod = Literal["manual", "employer_submission", "partner_feed"]


def _https_url(value: str, field_name: str) -> None:
    parsed = urlparse(value)
    if (
        parsed.scheme != "https"
        or not parsed.hostname
        or parsed.username is not None
        or parsed.password is not None
    ):
        raise ValueError(f"{field_name} must be an absolute HTTPS URL")


@dataclass(frozen=True)
class EmployerBoard:
    provider: Provider
    identifier: str
    company_name: str
    official_careers_url: str
    evidence_url: str
    discovery_method: DiscoveryMethod
    discovered_at: datetime
    last_verified_at: datetime | None = None
    access_review: AccessReview = "review_required"
    access_reviewed_at: datetime | None = None
    reviewer: str | None = None
    enabled: bool = False
    region: Literal["global", "eu"] = "global"

    def __post_init__(self) -> None:
        # Reuse the connector's strict board-token validation.
        BoardConfig(self.provider, self.identifier, self.company_name, self.region)
        if not self.company_name.strip():
            raise ValueError("Company name is required")
        _https_url(self.official_careers_url, "official_careers_url")
        _https_url(self.evidence_url, "evidence_url")
        for field_name in ("discovered_at", "last_verified_at", "access_reviewed_at"):
            value = getattr(self, field_name)
            if value is not None and value.utcoffset() is None:
                raise ValueError(f"{field_name} must be timezone-aware")
        if self.enabled and not self.is_fetchable:
            raise ValueError("A board can only be enabled after verification and access approval")

    @property
    def is_fetchable(self) -> bool:
        return bool(
            self.access_review == "approved"
            and self.access_reviewed_at is not None
            and self.last_verified_at is not None
            and self.evidence_url
        )

    def to_board_config(self) -> BoardConfig:
        if not self.enabled or not self.is_fetchable:
            raise ValueError("Employer board is not approved for fetching")
        return BoardConfig(
            provider=self.provider,
            identifier=self.identifier,
            company=self.company_name,
            region=self.region,
        )


def validate_registry(entries: Iterable[EmployerBoard]) -> tuple[EmployerBoard, ...]:
    """Validate uniqueness and return an immutable, deterministic registry."""
    result = tuple(entries)
    seen: set[tuple[str, str]] = set()
    for entry in result:
        key = (entry.provider, entry.identifier.casefold())
        if key in seen:
            raise ValueError(f"Duplicate employer board: {entry.provider}/{entry.identifier}")
        seen.add(key)
    return tuple(
        sorted(
            result,
            key=lambda item: (
                item.company_name.casefold(),
                item.provider,
                item.identifier,
            ),
        )
    )


# No companies are pre-authorized by default. Add entries only with source
# provenance and a completed access/reuse review.
EMPLOYER_BOARDS: tuple[EmployerBoard, ...] = ()


def list_employer_boards(
    entries: Iterable[EmployerBoard] = EMPLOYER_BOARDS,
) -> tuple[EmployerBoard, ...]:
    return validate_registry(entries)


def list_fetchable_board_configs(
    entries: Iterable[EmployerBoard] = EMPLOYER_BOARDS,
) -> tuple[BoardConfig, ...]:
    return tuple(
        entry.to_board_config()
        for entry in validate_registry(entries)
        if entry.enabled and entry.is_fetchable
    )
