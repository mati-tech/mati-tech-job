# Job discovery source layer

This first connector milestone adds a provider-neutral, server-side read layer for
employer career boards. It deliberately does not scrape arbitrary websites, use
logged-in sessions, submit applications, or assume that public visibility grants
commercial redistribution rights.

## Implemented read connectors

- **Greenhouse** — public Job Board API; one configured employer board token per request.
- **Lever** — public Postings API; supports global and EU API hosts and paged reads.

Board identifiers must be entered into a vetted registry from an employer's official
careers page. The connectors validate identifiers and returned job URLs, refuse
cross-host redirects, use bounded timeouts, and normalize results with source IDs,
canonical URLs and retrieval timestamps.

Example:

```python
from app.discovery.sources import BoardConfig, fetch_board_jobs

jobs = await fetch_board_jobs(
    BoardConfig(provider="greenhouse", identifier="example", company="Example Ltd")
)
```

## Coverage strategy

The source catalogue tracks the wider provider landscape: ATS career pages, licensed
aggregators, specialist/remote boards, and country-specific government services.
Ashby, SmartRecruiters, Workable, Recruitee, Personio and additional providers remain
permission-review candidates until applicable commercial reuse rights and access
conditions are verified. Aggregator APIs require credentials and provider agreements
where applicable. LinkedIn and Indeed must use approved partner access; this project
will not scrape logged-in pages or bypass access controls.

Public ATS endpoints are generally **per employer**, not global search endpoints.
Therefore, broad coverage also needs a vetted employer-board directory and licensed
aggregator feeds. A connector alone cannot discover every employer's board.

## Scheduling and persistence boundary

This milestone is connector groundwork only. It does not yet run a scheduled scan,
write listings to shared storage, or add a Render Cron service. Those require:
1. A reviewed source/board registry and provider permission metadata.
2. A durable ingestion schema with idempotency and source provenance.
3. A worker that persists normalized listings and marks stale listings safely.
4. A daily Render Cron schedule with monitoring and a kill switch.

No hosted database migration, paid provider subscription, or deployment is included
in this branch. Daily discovery is the intended default after the persistence and
worker stages are reviewed.
