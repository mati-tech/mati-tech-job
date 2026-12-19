from datetime import datetime, timezone

import pytest

from app.discovery.registry import (
    EmployerBoard,
    list_employer_boards,
    list_fetchable_board_configs,
)


NOW = datetime(2026, 12, 19, 12, tzinfo=timezone.utc)


def board(**overrides):
    values = {
        "provider": "greenhouse",
        "identifier": "example",
        "company_name": "Example Ltd",
        "official_careers_url": "https://example.com/careers",
        "evidence_url": "https://example.com/careers",
        "discovery_method": "manual",
        "discovered_at": NOW,
    }
    values.update(overrides)
    return EmployerBoard(**values)


def test_registry_is_empty_by_default_and_preserves_provenance():
    assert list_employer_boards() == ()


def test_unreviewed_board_is_not_fetchable():
    entry = board(enabled=False)

    assert entry.is_fetchable is False
    assert list_fetchable_board_configs([entry]) == ()


def test_approved_and_verified_board_can_be_enabled():
    entry = board(
        last_verified_at=NOW,
        access_review="approved",
        access_reviewed_at=NOW,
        reviewer="security-review",
        enabled=True,
    )

    configs = list_fetchable_board_configs([entry])

    assert len(configs) == 1
    assert configs[0].provider == "greenhouse"
    assert configs[0].identifier == "example"
    assert configs[0].company == "Example Ltd"


def test_enabled_board_without_access_approval_is_rejected():
    with pytest.raises(ValueError, match="only be enabled"):
        board(last_verified_at=NOW, enabled=True)


def test_non_https_provenance_url_is_rejected():
    with pytest.raises(ValueError, match="HTTPS"):
        board(evidence_url="http://example.com/careers")


def test_registry_rejects_duplicate_provider_identifiers_case_insensitively():
    first = board()
    second = board(company_name="Another Ltd", identifier="EXAMPLE")

    with pytest.raises(ValueError, match="Duplicate"):
        list_employer_boards([first, second])


def test_registry_sorts_companies_deterministically():
    zulu = board(identifier="zulu", company_name="Zulu")
    alpha = board(identifier="alpha", company_name="Alpha")

    assert [item.company_name for item in list_employer_boards([zulu, alpha])] == [
        "Alpha",
        "Zulu",
    ]
