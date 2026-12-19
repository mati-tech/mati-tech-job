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


## P5 — Personal job tracker (pending PR #10)

The proposed 20261219090000_tracked_jobs.sql migration adds tracked_jobs with per-user ownership, validated statuses, safe URL uniqueness per user, and RLS policies for owner-only CRUD. Authenticated users cannot set another user's user_id; anonymous access is denied. The pgTAP suite is extended to exercise two-user isolation, status updates, duplicate URL rejection, invalid status rejection and anonymous denial.

This migration is committed on the feature branch only. It has not been applied to the hosted Supabase project. Apply it to an isolated local database through the CI migration workflow first; do not manually apply it to the hosted project without explicit approval.


### P5 CI verification update — 2026-12-19

The latest PR #10 head `fdccc44009a6173b2a48a829c3fea30821a4ccc7` passed the GitHub Actions Database tests workflow (`50433891380`). The workflow successfully started an isolated local Supabase stack, applied all repository migrations, and ran the pgTAP/RLS suite with 36 assertions. This is CI evidence only: the `tracked_jobs` migration has not been applied to the hosted Supabase project. Browser-level acceptance and explicit release approval remain outstanding.
