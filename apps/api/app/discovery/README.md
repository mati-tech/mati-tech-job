# Job discovery source layer

This server-side discovery layer uses official ATS read endpoints and a vetted employer-board registry. It deliberately does not scrape arbitrary websites, use logged-in sessions, submit applications, or assume public visibility grants commercial redistribution rights.

## Implemented read connectors

- **Greenhouse** — public Job Board API; one configured employer board token per request.
- **Lever** — public Postings API; supports global and EU API hosts and paged reads.
- **Remote OK (manual client only; not activated)** — `fetch_remoteok_jobs()` requires an explicit `enabled=True` per-call opt-in, defaults to disabled, pins the HTTPS API host, refuses redirects, validates JSON and caps the response at 8 MiB. It is not connected to the ingestion worker or any schedule. The catalogue remains `permission_review`; do not opt in for production use until authenticated-product display rights, required attribution/follow links, retention and eligibility handling are approved.

Board identifiers must be entered into the vetted employer registry from an employer's official careers page. Each record stores the employer careers URL, evidence URL, discovery method, verification timestamps, reviewer and access/reuse decision. A board is fetchable only after identity and access/reuse approval are recorded. The registry starts empty; no employer is silently treated as approved.

A curated **starter board list** (Germany / EU-remote / junior-friendly software employers) is maintained in `docs/starter-boards.json`, with boards marked `verified` (token resolved and had jobs when checked) or `candidate` (verify first). `scripts/seed_starter_boards.py` registers them as **disabled, review-required** rows via the CLI logic — it cannot enable or approve anything. See `docs/discovery-activation-runbook.md` for a local demo and the hosted activation sequence.

Connectors validate identifiers and returned job URLs, refuse cross-host redirects, use bounded timeouts, and normalize source IDs, canonical URLs and retrieval timestamps.

## Coverage strategy

The source catalogue tracks ATS career pages, licensed aggregators, specialist/remote boards, and country-specific government services. Remote OK's public feed terms require source credit and a follow link to each original listing; the normalizer preserves the original listing URL. The opt-in HTTP client is isolated from ingestion, and no production display/attribution integration or final rights approval has been completed. Ashby, SmartRecruiters, Workable, Recruitee, Personio and additional providers remain permission-review candidates until commercial reuse rights and access conditions are verified. Aggregator APIs require credentials and provider agreements where applicable. LinkedIn and Indeed must use approved partner access; this project will not scrape logged-in pages or bypass access controls.

Public ATS endpoints are generally **per employer**, not global search endpoints. Broad coverage therefore also needs a vetted employer-board directory and licensed aggregator feeds. A connector alone cannot discover every employer's board.

## One-shot ingestion worker

The worker reads only employer boards whose source and board records are enabled and explicitly approved, including the commercial-use flag. It uses the Supabase service role exclusively from the worker process; never expose this key to browser code.

Run one pass from `apps/api` after the discovered-jobs migration is present:

```bash
SUPABASE_URL=https://YOUR_PROJECT.supabase.co SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY python -m app.discovery.worker
```

Optional `DISCOVERY_STALE_AFTER_DAYS` defaults to 14. A successful board fetch upserts listings on `(source_id, external_job_id)`, refreshes last-seen/retrieved timestamps, and ages old listings to stale. A failed fetch is recorded and does not change that board's existing listing lifecycle. Source retention metadata is stored separately from vacancy expiry and is enforced by deleting expired shared listing rows. The worker exits non-zero if any board scan fails so a scheduler can alert on partial failure.

The process is one-shot and is suitable for a later daily scheduler, but no Render Cron service is created or activated by this code change. The worker is not run against hosted Supabase as part of CI.

## Release boundary

The worker needs three things before it produces any listings:
- migration `supabase/migrations/20261219040000_discovered_jobs.sql` applied to the target environment;
- approved source and board records in the registry (it starts empty);
- a scheduler.

The discovered-jobs migration is applied to the hosted development project. The registry remains empty and no scheduler is active, so ingestion is currently inactive. Applying any additional hosted migration, enabling source/board records, or activating a scheduler requires explicit owner approval (see `AGENT.md` §6 rule 13).

## Rules for changing this package

- A new provider means a new `_<provider>_job` normaliser plus tests with `httpx.MockTransport` fixtures. Tests never call the real API. Remote OK's client must remain explicitly opt-in and disconnected from the worker until the source review is closed.
- Validate every URL a provider returns (HTTPS, expected host). Keep `follow_redirects=False` and bounded timeouts.
- Adding a provider to `catalog.py` documents it; it does **not** enable it. Enabling happens only through reviewed `job_sources` / `employer_boards` rows.
- Store descriptions as received, and treat them as untrusted HTML in every consumer.

## Next tasks (from `AGENT.md` §8)

- **Completed:** T-06 registry CLI creates disabled, review-required records only; T-07 connector hardening maps Lever workplace values, reports provider 404s and honours configured rate limits.
- **Remaining:** T-05 scheduled ingestion is not implemented/active. Any scheduler must remain disabled until explicitly authorized; the registry is empty and no employer board is enabled.
