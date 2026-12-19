# Supabase database migrations

This directory contains versioned SQL migrations for the Mati-Tech Jobs Supabase project.

## P3 profile foundation

`migrations/20261218181131_profile_schema.sql` creates:

- `user_profiles`: one profile row per Supabase Auth user.
- `profile_facts`: user-owned career facts with an explicit verification state.
- `user_preferences`: role, location, work-mode, seniority, employment-type and language preferences.

All three tables have Row Level Security enabled and owner-scoped policies. The migration also creates a minimal profile when an Auth user is created and backfills existing Auth users. Client roles cannot set or modify a fact's verification status; that field defaults to `unverified` and should only be changed by trusted server-side verification workflows.

## Apply safely

1. Select and confirm the intended Supabase project with the repository owner.
2. Apply this migration to a development/staging project first using the Supabase CLI or SQL editor.
3. Review the SQL diff and confirm the project's existing extensions, grants and Auth trigger conventions before production use.
4. Run the RLS checks below with two test accounts before enabling profile writes in the application.
5. Apply to production only after the staging checks pass and a backup/rollback plan is ready.

The isolated development project `mati-tech-job-dev` (Frankfurt, project ref `bfiolhsfzjsknxixvunm`) has this schema applied. The applied migration versions are recorded in Supabase; repository filenames are aligned with those versions. Production has not been modified. Never put a service-role key in the browser or in a `NEXT_PUBLIC_*` variable.

### Development verification — 2026-12-18

- Confirmed all three tables exist and have RLS enabled.
- Inspected all owner-scoped policies and grants.
- Simulated two disposable Auth users inside rolled-back SQL transactions: each user saw their own profile and not the other profile; User B saw zero of User A's profile facts and preferences; User A could insert/read their own fact and preference.
- Confirmed authenticated clients lack UPDATE privilege on `profile_facts.verification_status`.
- Confirmed anonymous access is denied at the table privilege layer.
- Supabase security checks initially identified the public signup trigger function as executable through PostgREST. A follow-up migration revoked EXECUTE from PUBLIC, anon and authenticated; the subsequent security scan reported no findings.
- Removed the redundant `profile_facts_user_id_idx`; the composite `(user_id, fact_key)` index covers the leading-column lookup.
- A pgTAP suite now exercises two-user profile/fact/preference isolation, owner updates, cross-user write denial, verification-status protection, invalid work-mode rejection, signup-trigger profile creation, and anonymous access denial. The public Auth HTTP signup flow, existing-user backfill preservation, and Auth-user deletion cascade still need dedicated coverage before production approval.

## Required verification before production

- User A can select/insert/update/delete only rows where `user_id` (or profile `id`) equals User A's Auth UID.
- User A cannot read or modify User B's profile, facts or preferences, even when User B's row UUID is known.
- An authenticated client cannot insert a fact with `verification_status = 'verified'` or update that column.
- Anonymous clients cannot read or write any of these tables.
- A newly registered Auth user receives exactly one profile row; existing Auth users are backfilled without overwriting existing profile data.
- `work_modes` rejects values outside `remote`, `hybrid` and `onsite`.
- Deleting an Auth user cascades to that user's profile, facts and preferences.

GitHub Actions now runs an isolated local Supabase migration-and-pgTAP workflow alongside API and web CI. The suite verifies two-user profile/fact/preference isolation, owner updates, cross-user write denial, verification-status protection, invalid work modes, signup-trigger profile creation and anonymous denial. Public Auth HTTP signup, existing-user backfill preservation and Auth-user deletion cascade remain release gates.


## Automated database tests

The repository includes a local Supabase configuration and pgTAP tests under `supabase/tests/`. Run the same migration-and-test sequence used by GitHub Actions:

```bash
supabase start
supabase db reset
supabase test db
```

The `Database tests` workflow starts an isolated local Supabase stack, reapplies every migration from an empty database, and runs the pgTAP suite on pushes and pull requests. These tests do not connect to the hosted development or production project.

The current suite exercises the signup database trigger by inserting test Auth users directly into the local `auth.users` table. It does not yet perform a public Auth HTTP signup, nor does it cover backfill preservation or Auth-user deletion cascade. The database workflow passed for the merged profile-schema PR. Keep the remaining Auth lifecycle cases as explicit follow-up release gates until covered.


## P5 — Personal job tracker (merged and applied to development)

The `20261219025707_tracked_jobs.sql` migration adds `tracked_jobs` with per-user ownership, validated statuses, per-user URL uniqueness, and RLS policies for owner-only CRUD. Authenticated users cannot change `user_id`; anonymous access is denied. The pgTAP suite exercises two-user isolation, status updates, duplicate URL rejection, invalid status rejection and anonymous denial.

PR #10 is merged to `main` as `b052351ee9ddc9e23be72fb658d1c3224252cb44`. The migration is applied to hosted development Supabase project `mati-tech-job-dev`; the recorded migration version is `20261219025707`. Production was not modified.

### P5 verification update — 2026-12-19

- PR head `bc244e4b48d0841a353d9778113071164c3f23d8`: frontend/API CI runs `50434300639` and `50434302105` passed; database runs `50434300641` and `50434302079` passed.
- Hosted development catalog verification: `tracked_jobs` exists, RLS enabled, four owner-scoped policies, anon SELECT denied, authenticated SELECT allowed, authenticated UPDATE of `user_id` denied, and three indexes present.
- Browser-level acceptance remains outstanding. The feature has not been deployed to Render. No production migration was applied.
- Supabase security checks show a project-level warning that leaked-password protection is disabled; this was not changed by the P5 migration.


## P6 — Scheduled public job discovery

Migration `20261219120000_scheduled_job_discovery.sql` creates:
- `job_sources`: trusted worker configuration and per-board health; not readable by anon/authenticated client roles.
- `job_ingestion_runs`: ingestion run counts and sanitized error summaries; not readable by anon/authenticated client roles.
- `discovered_jobs`: shared public job listing catalogue; authenticated users have read-only access, and anonymous users have no access.

The worker uses the Supabase service-role key only in trusted GitHub Actions automation. Never add it to frontend environment variables. The worker is idempotent on `(source_key, external_id)`, refreshes `last_seen_at`, and expires records missing from a successfully fetched full board. Source failures are isolated and recorded.

The GitHub Actions workflow is scheduled daily at 06:15 UTC but remains gated until the owner sets `JOB_DISCOVERY_ENABLED=true`, configures `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` secrets, and adds reviewed employer boards in `JOB_DISCOVERY_SOURCES_JSON`. No boards are configured by default. Review the terms and permission basis for each employer board before adding it; configuration records an HTTPS terms URL and review date.