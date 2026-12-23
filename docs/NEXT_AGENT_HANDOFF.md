# Next-agent handoff — Mati-Tech Jobs

**Reviewed:** 2026-12-23  
**Repository:** `mati-tech/mati-tech-job`

This is the ranked engineering handoff for the next coding agent. Read it with `AGENT.md` and `improvement.md`. It is not authorization to activate sources, change hosted infrastructure, deploy, contact employers or submit applications.

## Product goal

A trustworthy job-intelligence platform covering eligible worldwide-remote roles and Germany-based roles; all 77 Academy career paths; internships, graduate, junior through senior; full-time, part-time, contract and freelance. Actual coverage must be evidenced source-by-source. “Remote” never means “worldwide” by default.

## Verified baseline

- Stack: Next.js 16 / React / TypeScript, FastAPI / Python, Supabase Postgres + Auth + RLS, Render.
- Greenhouse and Lever connectors and one-shot worker exist. Hosted dev `mati-tech-job-dev` has eight owner-approved Greenhouse employer boards and 11 listings loaded from cached snapshots (PR #87). Continuous freshness is not yet verified because the agent sandbox could not reach Greenhouse's board API; the scheduled GitHub Action remains disabled.
- PR #80 merged as `ab518f6`: Remote OK parser/normalizer and URL hardening only.
- PR #81 is merged (final fix `a01ff5f`): disabled-by-default Remote OK HTTP client, not connected to worker or schedule. Its `Accept` and `User-Agent` headers are set on the request. Remote OK remains `permission_review` and is not active.
- Remote OK remains `permission_review`. Public API access and attribution wording do not alone establish authenticated-product display, retention or commercial reuse rights.
- Existing eligibility logic is conservative and unknown-aware, but broader work-authorisation, sponsorship, timezone, language and relocation conditions need structured evidence.
- All 77 Academy paths are available as a Discover filter; comprehensive role-title/skill normalization and seniority/employment-type coverage remain incomplete.
- Matching is deterministic and explainable but baseline-level; absent profile evidence is not proof of a skill gap.
- CV evidence foundations exist, but candidate project records need personal-contribution confirmation before first-person claims.
- Vacancy contact intake includes a dedicated owner-scoped `job_contacts` table, migration, server actions and pgTAP owner-isolation coverage (PR #83). Hosted migration remains unapplied pending OPS-003 review and separate approval.
- AI drafting, tailored application materials, notifications and full production operations are not built/verified.

## Greatest barriers and what is needed

### P0 — Permitted, dependable job supply
**Barrier:** Hosted dev has a small starter set of approved Greenhouse boards and 11 listings, but coverage is narrow and continuous freshness is unverified. A connector does not discover employers or grant reuse rights.

**Needs:** source-by-source compliance register; employer-board onboarding; approved API/feed access; attribution and original links; documented display/redistribution/retention rights; rate limits; freshness/closure verification; source failure monitoring.

**Done when:** the enabled boards are refreshed successfully on a network that can reach Greenhouse, stale/closed listings are reconciled, source health is observable, and additional sources/boards are added only after documented permission and owner approval. The scheduled action remains disabled until separately approved.

### P0 — Trustworthy eligibility
**Barrier:** the schema now stores explicit country eligibility, but the 11 hosted starter listings all correctly remain `unknown`; evidence-backed classification and broader work-authorisation, sponsorship, timezone, language and relocation conditions are still incomplete.

**Needs:** verify each listing against employer evidence; record source URL and checked date; extend work-authorisation and sponsorship, timezone, language and relocation constraints without inferring personal status.

**Done when:** tests cover US-only, EU-only, Germany-based, worldwide, restricted, ambiguous and missing-evidence cases. Eligibility is a gate separate from match score. Never infer citizenship, visa or work permission.

### P1 — Role taxonomy and matching
**Barrier:** 77 paths are filterable, but title aliases, skill concepts, required/preferred skills, seniority and employment types are not comprehensive.

**Needs:** reviewed mapping for every Academy path; normalize titles, role level and employment type; parse mandatory vs preferred requirements; cover internship/graduate/junior through senior and FT/PT/contract/freelance; validate explainable scoring against fixtures.

**Done when:** 77-path coverage, phrase-boundary, level/type and representative job fixtures pass; explanations distinguish confirmed, missing and unknown evidence.

### P1 — Candidate evidence quality
**Barrier:** unverified facts or unconfirmed project ownership must not become CV/application claims.

**Needs:** fact verification, provenance, dates and confidence; confirm project contribution; preserve original CV versions; map evidence to requirements. Do not use repositories from identities the candidate has not confirmed.

**Done when:** every generated claim traces to user-confirmed facts; missing facts are asked, never invented.

### P1 — Structured tracker contacts
**Barrier:** structured `job_contacts` code and local RLS tests are on main, but the migration has not been applied to hosted dev because OPS-003 migration-history reconciliation and separate owner approval remain outstanding.

**Needs:** reconcile OPS-003 safely; review the migration and rollback plan; then obtain explicit owner approval before applying it to hosted dev. Keep contact provenance and owner-scoped RLS.

**Done when:** hosted migration is applied with a verified rollback/recovery path; pgTAP owner isolation and browser lifecycle tests remain green.

### P1 — Operations and security
**Barrier:** dev preview is not production readiness; backup/restore, secret wiring, rate limits, monitoring and recovery remain unverified.

**Needs:** backup/restore drill; service-role secret presence verification without exposing/changing it; error reporting and alerts; source freshness/health monitoring; idempotent jobs; rate limits; migration rollback/repair; Auth review; malware scanning before multi-user/public CV uploads.

**Done when:** recovery and kill-switch procedures are tested; ingestion failures/staleness alert; release gates have evidence.

### P2 — Application assistance
**Barrier:** tailored CV/cover letters/interview help, answer vault, saved searches and notifications are mostly future work.

**Needs:** provider-agnostic AI adapter only after deterministic eligibility/permission gates; drafts based only on confirmed facts; user edits and explicit approval for each employer communication/submission; opt-out notifications.

**Done when:** no auto-send/auto-submit; uncertain/failed actions never marked submitted; employer AI restrictions are respected.

## Recommended sequence

1. Verify the enabled Greenhouse boards remain fresh and closed listings are reconciled; decide separately whether to enable the scheduled worker after network reachability and owner approval.
2. Resolve source rights for Remote OK (display, attribution, follow links, retention, commercial use). If unclear, do not enable; choose an explicitly permitted source.
3. Improve source/board health visibility and freshness monitoring; do not activate Remote OK.
4. Strengthen structured eligibility evidence.
5. Expand all-77-path taxonomy and matching fixtures.
6. Review OPS-003, then request explicit approval before applying the already-tested `job_contacts` migration to hosted dev.
7. Close operations gates: recovery, monitoring, rate limits, secret verification, malware scanning before public CV uploads.
8. Build application assistance and notifications only after the above.

## Non-negotiable guardrails

- Work only in `mati-tech/mati-tech-job`; recheck open PRs and CI before duplicating work.
- Keep Markdown docs synchronized; claim CI green only for the exact final commit.
- No source activation, live polling/ingestion, schedule enablement, hosted migration, secret/env change, Render deployment or hosted-service change without explicit owner approval.
- No login scraping, access-control bypass or assumption that public visibility grants reuse rights.
- No employer communication/application without explicit approval for that specific action. Never fabricate candidate facts or generate prohibited AI application content.
- Prefer small PRs, mocked network tests and pgTAP tenant-isolation coverage.


## Latest main updates (2026-12-23)

- PR #81 merged as `a01ff5f`; Remote OK fetch client remains disabled and disconnected from the worker.
- PR #83 merged: starter Greenhouse boards, seed script and runbook; the structured `job_contacts` implementation is on main. Hosted migration remains gated.
- PR #87 merged as `b34f756`: explicit owner-approved hosted-dev Greenhouse source plus eight first-party boards; 11 listings loaded from cached snapshots. Scheduled discovery remains disabled, and continuous freshness still needs verification on a network that can reach Greenhouse.
- Hosted Discover schema blocker fixed 2026-12-23: applied the narrow eligibility migration; verified five columns, evidence constraint and 11 active/published/redistributable rows. All 11 remain eligibility-unknown. Authenticated browser rendering has not yet been independently verified. Hosted ledger version `20261223183421` differs from repository filename `20261222100000_discovered_job_remote_eligibility.sql`; track with OPS-003 and do not manually edit migration history.
- PR #58 and #76 are documentation-only proposals still open; review and merge only after rebasing to current main.


## In-flight UX work (2026-12-23)

- PR #89 adds a reusable `SubmitButton` with an accessible spinner, action-specific pending text, disabled/`aria-busy` state for server actions; GET filters get immediate optimistic feedback. It covers sign-in, profile, tracker, Discover and CV forms and adds consistent hover, pressed, focus-visible, disabled and reduced-motion styles.
- This is not merged or deployed. Review final-head lint, typecheck, build and browser E2E; add a Playwright assertion that a representative slow action visibly enters pending state and that success/error feedback is still announced.
- No database, source, environment, secret, schedule or deployment changes are part of PR #89.


## Current UI work

PR #89 is an open, unmerged workspace interaction and visual refresh. The latest known CI failure on `ee71592` was the profile-save pending-state browser assertion; API, web build and database checks passed. Playwright evidence shows the save completes and redirects successfully. A follow-up change now treats local submit-start as pending immediately. Re-run all checks on the latest head. Do not merge or deploy until browser CI is green. No hosted infrastructure or database changes are part of this UI work.
