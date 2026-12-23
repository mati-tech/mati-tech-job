# Path to useful — getting real jobs in front of real people

**Written:** 2026-12-23
**Audience:** the owner (Mati) and future coding agents.
**Purpose:** the shortest realistic route from "well-built skeleton with an empty
Discover page" to "a tool that shows me and my people real jobs we can actually
apply to." Read it with `AGENT.md`, `docs/NEXT_AGENT_HANDOFF.md` and
`improvement.md`.

This is a plan, not an authorization. Activating sources, running the worker
against hosted data, enabling the schedule and any hosted change still need the
owner's explicit approval, as `AGENT.md` §6 requires.

---

## The one fact that matters

Everything else in the product — profile, matching, tracker, CV library,
eligibility, contacts — is built around a Discover page that is **empty**. The
`employer_boards` registry has zero approved rows, so the worker has nothing to
fetch and the page has nothing to show. A job tool with no jobs does not help
anyone yet.

So the whole question of "will this help me and my people find work" reduces to:
**can we get a dependable, permitted flow of real listings into `discovered_jobs`?**
The good news from reading the code is that the answer is *yes, cheaply and
legally*, and the remaining distance is short.

## Why the path is shorter than it looks

Three things are already true in the codebase and remove most of the risk:

1. **The Greenhouse and Lever connectors are real and already parse clean
   listings.** They call each employer's own official public ATS API
   (`boards.greenhouse.io`, `jobs.lever.co` / `jobs.eu.lever.co`) — the exact
   endpoints that power those companies' own careers pages. This is **not**
   scraping, not behind a login, not a rights grey area: these endpoints exist to
   be read. Each returns title, company, location, description, canonical URL and
   date, already mapped into `DiscoveredJob`.
   (`apps/api/app/discovery/sources.py`, `_greenhouse_job`, `_lever_job`.)

2. **The database schema is already live on hosted dev.** Migration
   `20261219040000_discovered_jobs.sql` (the registry + `discovered_jobs` tables)
   is in the hosted `mati-tech-job-dev` applied ledger. So getting real jobs onto
   the page needs **no new hosted migration** — the OPS-003 ledger mismatch, which
   blocks *future* pushes, does not block this. (`supabase/README.md`, Applied
   state.)

3. **The safety rails are already there.** Listings render as inert text (no HTML
   injection), remote never implies worldwide eligibility, RLS limits visibility
   to published/active/unexpired rows, and the worker refuses to treat an empty
   registry as a healthy run. We are not trading safety for speed.

What is missing is only: (a) a small set of **vetted employer boards** entered
into the registry, and (b) the owner flipping the two gated switches (approve the
boards, run the worker). No expensive aggregator licence is required to start.

## The realistic plan, in order

### Phase 0 — Land what's in flight (no approval needed beyond merge)
- Merge PR #81 (Remote OK manual client; CI green after the header fix).
- Keep Remote OK `permission_review`: its public-feed terms require attribution
  and follow-links and its rights for authenticated-product display are not
  cleared. **Do not** make it the first live source. Greenhouse/Lever employer
  boards are the clean starting point.

### Phase 1 — A curated starter board list (the real unlock)
The honest way to get coverage without scraping or paying is a **vetted directory
of employer boards** that use Greenhouse or Lever, chosen for relevance to Mati
and his people (IT / software; Germany + worldwide-remote; all levels incl.
internship/junior).

- Build a reviewed shortlist of, say, 30–80 companies that (i) hire the roles the
  Academy paths cover, (ii) hire in Germany or remote-EU-friendly, and (iii)
  publish via Greenhouse or Lever. For each, record: company, provider, board
  identifier, careers URL (evidence), and a one-line access/reuse note. This is
  the source-compliance register the handoff's P0 asks for, in its lightest
  honest form.
- Enter them with the existing CLI
  (`python -m app.discovery.registry_cli add-source` / `add-board`). The CLI only
  creates **disabled, review-required** rows — it cannot enable anything — so this
  step is safe to prepare and commit as data without activating a thing.
- **Owner gate:** approving/enabling those boards is the owner's call. The review
  (terms, attribution, retention, rate limit) is lightweight for first-party ATS
  boards, because reading a company's own board to link candidates to that
  company's own listing is the intended use. Still: record the decision per
  `AUD-002`.

**Done when:** a committed, reviewed starter list exists; boards are entered as
disabled rows; the owner has approved an initial subset to enable.

### Phase 2 — First real ingestion (owner-gated, small, observed)
- With the initial boards approved, run the one-shot worker **manually** against
  hosted dev (owner provides the two secrets for a single supervised run; no
  schedule yet):
  `SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… python -m app.discovery.worker`.
- Confirm real rows land in `discovered_jobs` and the Discover page shows them,
  with correct source labels, original links, freshness, and eligibility shown as
  `unknown` by default.
- **Owner gate:** this is the first time the app touches hosted data with the
  service-role key. It needs explicit approval and should be watched, not
  scheduled, for the first run.

**Done when:** the owner can open the dev Discover page and see real, clickable,
correctly-labelled jobs for the roles he cares about.

### Phase 3 — Make it dependable (then, and only then, schedule)
- Verify freshness/closure handling and stale-listing reconciliation against the
  real feed (already covered by tests; confirm against live data).
- Add source-health visibility so a board that starts failing is noticed.
- Only after a few good manual runs, consider enabling the existing disabled
  GitHub Actions schedule (`JOB_DISCOVERY_ENABLED=true` + secrets). Idempotent and
  already gated off by default.

**Done when:** ingestion runs on a schedule, failures are visible, and the page
stays fresh without manual effort.

### Phase 4 — Widen coverage honestly
- Add more Greenhouse/Lever boards over time (cheap, same pattern).
- Add other first-party ATS providers (Ashby, SmartRecruiters, Workable,
  Recruitee, Personio) one at a time, each with a new normalizer + mocked tests
  and a recorded review — same disciplined pattern as Greenhouse/Lever.
- Resolve Remote OK's attribution/display rights before using it; if unclear,
  skip it. Treat licensed aggregators (which cost money and need contracts) as a
  later, owner-decided step, not a prerequisite.

### Phase 5 — Turn "found" into "helped me apply"
Once there are real jobs, the already-built pieces start paying off, and the next
features become worth building (in roughly this order):
- Finish structured `job_contacts` (T-42) so HR contacts live in real records.
- Strengthen eligibility evidence so "can I actually apply from here?" is answered
  honestly per listing.
- Expand the 77-path taxonomy/matching so fit is accurate across levels and
  employment types.
- Then application assistance (AI drafting from confirmed facts only, with
  per-application human approval) — explicitly after the gates above, never
  auto-submitting.

## What this will and won't do for you

**It will**, once Phase 2 lands: give you and your people a private, honest place
to see real software/IT jobs (Germany + remote) pulled straight from employers'
own boards, filter them by the Academy paths, see a transparent match reason,
save them, and track every application through to offer — without fabricating a
single fact about you.

**It won't** auto-apply, answer visa/salary/sponsorship questions for you, or
pretend "remote" means "you're eligible." That restraint is deliberate and is
what makes it trustworthy to hand to other people.

## Guardrails (unchanged)
- No source/board activation, hosted worker run, schedule enablement, hosted
  migration, secret/env change or deployment without explicit owner approval.
- Only official first-party ATS APIs and permitted feeds; no login scraping, no
  bypassing access controls; public visibility is not reuse permission.
- Keep docs in sync and claim CI green only for the exact final commit.
