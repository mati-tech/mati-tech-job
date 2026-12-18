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
- Full two-user write/update/delete matrix, preferences isolation, and end-to-end signup via Auth API remain to be automated before production approval.

## Required verification before production

- User A can select/insert/update/delete only rows where `user_id` (or profile `id`) equals User A's Auth UID.
- User A cannot read or modify User B's profile, facts or preferences, even when User B's row UUID is known.
- An authenticated client cannot insert a fact with `verification_status = 'verified'` or update that column.
- Anonymous clients cannot read or write any of these tables.
- A newly registered Auth user receives exactly one profile row; existing Auth users are backfilled without overwriting existing profile data.
- `work_modes` rejects values outside `remote`, `hybrid` and `onsite`.
- Deleting an Auth user cascades to that user's profile, facts and preferences.

The current CI workflow tests the web and API only; it does not execute or validate PostgreSQL migrations. These checks remain a release gate until database-backed tests are added.
