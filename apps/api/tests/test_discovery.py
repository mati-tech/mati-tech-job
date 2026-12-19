from app.discovery.worker import normalize_job, plain_text, validate_sources


def test_validate_sources_requires_explicit_public_api_basis() -> None:
    sources = validate_sources(
        '[{"provider":"greenhouse","board":"example-board","company":"Example",'
        '"permission_basis":"public_board_api","terms_url":"https://example.test/terms","permission_reviewed_at":"2026-12-19"}]'
    )
    assert sources == [{
        "provider": "greenhouse",
        "board": "example-board",
        "company": "Example",
        "region": "",
        "permission_basis": "public_board_api",
        "terms_url": "https://example.test/terms",
        "permission_reviewed_at": "2026-12-19",
    }]


def test_validate_sources_rejects_unapproved_or_unsafe_board_values() -> None:
    import pytest

    with pytest.raises(ValueError, match="permission_basis"):
        validate_sources('[{"provider":"lever","board":"example","company":"Example","permission_basis":"public_board_api","terms_url":"https://example.test/terms","permission_reviewed_at":"2026-12-19"}]')
    with pytest.raises(ValueError, match="Invalid board"):
        validate_sources('[{"provider":"lever","board":"https://evil.test","company":"Example","permission_basis":"public_board_api","terms_url":"https://example.test/terms","permission_reviewed_at":"2026-12-19"}]')


def test_normalize_greenhouse_job_preserves_source_and_public_listing_fields() -> None:
    source = {"provider": "greenhouse", "board": "example", "company": "Example Ltd"}
    job = normalize_job("greenhouse", {
        "id": 123,
        "title": "Backend Engineer",
        "absolute_url": "https://boards.greenhouse.io/example/jobs/123",
        "location": {"name": "Remote - United Kingdom"},
        "content": "<p>Build APIs &amp; services</p>",
        "updated_at": "2026-12-18T10:00:00Z",
    }, source)
    assert job is not None
    assert job["external_id"] == "123"
    assert job["company"] == "Example Ltd"
    assert job["work_mode"] == "remote"
    assert job["description"] == "Build APIs & services"
    assert job["status"] == "active"


def test_normalize_lever_job_uses_published_posting_fields() -> None:
    source = {"provider": "lever", "board": "example", "company": "Example"}
    job = normalize_job("lever", {
        "id": "posting-1",
        "text": "Platform Engineer",
        "hostedUrl": "https://jobs.lever.co/example/posting-1",
        "createdAt": 1797591600000,
        "categories": {"location": "London (Hybrid)", "commitment": "Full-time", "team": "Engineering"},
        "descriptionPlain": "Operate cloud infrastructure",
    }, source)
    assert job is not None
    assert job["title"] == "Platform Engineer"
    assert job["work_mode"] == "hybrid"
    assert job["employment_type"] == "Full-time"
    assert job["department"] == "Engineering"
    assert job["description"] == "Operate cloud infrastructure"


def test_plain_text_strips_markup_and_limits_untrusted_html() -> None:
    assert plain_text("<script>alert(1)</script><p>Safe &amp; readable</p>") == "alert(1) Safe & readable"
    assert plain_text("") is None
