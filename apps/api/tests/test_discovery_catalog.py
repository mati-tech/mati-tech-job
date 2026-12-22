from app.discovery.catalog import SOURCE_CATALOG, list_source_capabilities


def test_catalog_includes_global_source_categories() -> None:
    providers = {source.provider for source in SOURCE_CATALOG}

    assert {"greenhouse", "lever", "ashby", "smartrecruiters", "workable"} <= providers
    assert "job_aggregators" in providers
    assert "government_services" in providers
    assert "specialist_and_remote_boards" in providers


def test_unreviewed_sources_are_not_marked_implemented() -> None:
    capabilities = {item["provider"]: item for item in list_source_capabilities()}

    assert capabilities["ashby"]["status"] == "permission_review"
    assert capabilities["job_aggregators"]["status"] == "credentials_required"


def test_remoteok_is_catalogued_but_requires_permission_review() -> None:
    capabilities = {item["provider"]: item for item in list_source_capabilities()}

    assert capabilities["remoteok"]["status"] == "permission_review"
    assert capabilities["remoteok"]["board_identifier_required"] is False
    assert "attribution" in capabilities["remoteok"]["notes"]
