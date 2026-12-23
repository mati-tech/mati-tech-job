# Discovery activation runbook — seeing real jobs

**Written:** 2026-12-23
**For:** the owner (Mati).
**What this gives you:** two ways to get real jobs onto the Discover page — a
**local demo** (safe, no hosted touch, nothing to approve) so you can *see* it
work today, and the exact **hosted sequence** for when you want real jobs on the
live dev app. Pair it with `docs/PATH_TO_USEFUL.md` and `docs/starter-boards.json`.

Nothing in this runbook has been run for you. Enabling a source or board, and any
hosted write, is your decision (AGENT.md rule 3, AUD-002).

---

## What exists now

- **`docs/starter-boards.json`** — a curated, reviewable list of employer boards
  focused on Germany-based software/IT, EU/worldwide remote, and
  junior/internship-friendly companies. 8 boards are marked `verified` (their
  token resolved and had jobs when checked on 2026-12-23); a few are `candidate`
  (verify before registering).
- **`apps/api/scripts/seed_starter_boards.py`** — registers those boards as
  **disabled, review-required** rows through the existing registry CLI logic. It
  **cannot** enable or approve anything. Safe by default (dry run).

## The two gates you control

A board is fetched by the worker only when it is **enabled**, and the schema
refuses to enable it until a review is recorded:

- **Source** (per provider) can be enabled only with
  `access_status = 'approved'` **and** `commercial_use_allowed = true`.
- **Board** (per company) can be enabled only with `last_verified_at` set,
  `access_review = 'approved'`, and `access_reviewed_at` set.

These gates are deliberate. For a **personal tool that reads a company's own
public ATS board and links candidates to that company's own listing**, approving
first-party Greenhouse/Lever boards is reasonable — but it is a compliance
decision only you can make and record. Do not blanket-approve; approve the boards
you actually want.

---

## Option A — Local demo (recommended first; zero risk)

See real jobs on *your local* Discover page using local Supabase only. Hosted dev
is never touched.

Prerequisites: Docker, Supabase CLI 2.122.1, Node 22, Python 3.12.

```bash
# 1. Start local Supabase and apply all migrations
supabase start
supabase db reset

# 2. Point the seed + worker at LOCAL Supabase (these are the local stack's values)
eval "$(supabase status -o env)"
export SUPABASE_URL="$API_URL"
export SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY"

# 3. Verify the board tokens are live, then register them (disabled) locally
cd apps/api
python -m pip install -e ".[dev]"
python -m scripts.seed_starter_boards --verify            # read-only check
python -m scripts.seed_starter_boards --apply --verify --only-verified

# 4. Approve + enable the boards LOCALLY so the worker will fetch them.
#    (Local only — this SQL runs against your local stack, not hosted dev.)
psql "$DB_URL" <<'SQL'
update public.job_sources
  set access_status = 'approved', commercial_use_allowed = true, enabled = true;
update public.employer_boards
  set access_review = 'approved',
      access_reviewed_at = now(),
      last_verified_at = now(),
      enabled = true;
SQL

# 5. Run the one-shot worker against LOCAL Supabase
python -m app.discovery.worker

# 6. Run the web app against the same local stack and open Discover
cd ../web
cp ../../.env.example .env.local
# set NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to the
# local values from `supabase status`, then:
npm run dev    # http://localhost:3000/dashboard/discover
```

`$DB_URL` comes from `supabase status` (the local `DB URL`). At step 6 you'll see
real listings pulled from the enabled boards, rendered as inert text, with source
labels, original links and freshness — and eligibility shown as `unknown` by
default (the app never guesses it).

To reset: `supabase db reset` wipes it all. Nothing here can affect hosted data.

---

## Option B — Hosted dev (when you're ready for real jobs on the live dev app)

This is the first time the app writes to hosted dev with the service-role key. Do
it supervised, once, before considering any schedule.

**No new migration is needed** — the `discovered_jobs` + registry schema is
already applied on hosted dev (`20261219040000`). OPS-003 does **not** block this
(it concerns a *different*, unapplied migration).

You will need, from the Supabase dashboard for `mati-tech-job-dev`:
- **`SUPABASE_URL`** — the project URL (`https://<ref>.supabase.co`).
- **`SUPABASE_SERVICE_ROLE_KEY`** — Project Settings → API → service_role key.
  This is a secret: keep it out of shell history (`export` it from a prompt with
  a leading space, or use a `.env` file you don't commit). Never put it in code.

```bash
cd apps/api
export SUPABASE_URL="https://<your-ref>.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"

# 1. Register the verified boards as DISABLED rows on hosted dev
python -m scripts.seed_starter_boards --apply --verify --only-verified

# 2. Review in the Supabase dashboard (Table editor → employer_boards / job_sources).
#    Confirm the boards and that everything is still disabled.

# 3. Approve + enable ONLY the boards you want, recording the review.
#    Do this in the dashboard SQL editor so the review is explicit and logged:
#      update public.job_sources
#        set access_status='approved', commercial_use_allowed=true, enabled=true
#        where provider in ('greenhouse');   -- adjust per provider you approve
#      update public.employer_boards
#        set access_review='approved', access_reviewed_at=now(),
#            last_verified_at=now(), enabled=true
#        where identifier in ('gitlab','n26','celonis');  -- only the ones you chose

# 4. Run the one-shot worker, supervised, once
python -m app.discovery.worker
#    Expect a log line with boards_seen / boards_succeeded / jobs_upserted.
#    It exits non-zero if any board fails or none are approved (by design).

# 5. Open the hosted dev web app's Discover page and confirm real jobs appear.
```

Only after a few clean manual runs should you consider enabling the existing
disabled GitHub Actions schedule (`JOB_DISCOVERY_ENABLED=true` + the two repo
secrets). That remains a separate decision.

## Honest caveats

- **This reads boards; it never applies for you.** Discovery and tracking only.
- **Approving a source sets `commercial_use_allowed=true`.** For a personal,
  non-republishing tool that links back to the employer's own listing this is
  defensible, but it's your compliance call — record which boards you approved and
  why (that satisfies AUD-002 in its lightest form).
- **Verified ≠ permanent.** Companies change ATS and open/close roles. A board
  that's live today can be empty next month; re-run `--verify` periodically and
  prune dead boards.
- **Don't commit the service-role key** anywhere, ever.
