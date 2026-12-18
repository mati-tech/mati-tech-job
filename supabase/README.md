# Supabase database migrations

This directory contains versioned SQL migrations for the Mati-Tech Jobs Supabase project.

## P3 profile foundation

`migrations/20261218000100_profile_schema.sql` creates:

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

No Supabase project is selected or modified by this repository commit. Never put a service-role key in the browser or in a `NEXT_PUBLIC_*` variable.

## Required verification before production

- User A can select/insert/update/delete only rows where `user_id` (or profile `id`) equals User A's Auth UID.
- User A cannot read or modify User B's profile, facts or preferences, even when User B's row UUID is known.
- An authenticated client cannot insert a fact with `verification_status = 'verified'` or update that column.
- Anonymous clients cannot read or write any of these tables.
- A newly registered Auth user receives exactly one profile row; existing Auth users are backfilled without overwriting existing profile data.
- `work_modes` rejects values outside `remote`, `hybrid` and `onsite`.
- Deleting an Auth user cascades to that user's profile, facts and preferences.

The current CI workflow tests the web and API only; it does not execute or validate PostgreSQL migrations. These checks remain a release gate until database-backed tests are added.
