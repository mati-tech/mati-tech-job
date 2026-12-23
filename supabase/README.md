# Supabase: schema, migrations and database tests

## Tables

| Migration | Tables | Access model |
|---|---|---|
| `20261218181131_profile_schema.sql` | `user_profiles`, `profile_facts`, `user_preferences`; `set_updated_at()`; signup trigger `handle_new_user_profile()` + backfill | Owner-only CRUD via RLS. Column-level grants. Clients cannot set `profile_facts.verification_status` (defaults to `unverified`). |
| `20261218181143_revoke_profile_trigger_function_execute.sql` | — | Revokes EXECUTE on trigger-only functions from `public`, `anon`, `authenticated`. |
| `20261218181219_drop_redundant_profile_facts_index.sql` | — | Drops an index covered by `(user_id, fact_key)`. |
| `20261219025707_tracked_jobs.sql` | `tracked_jobs` | Owner-only CRUD. Original URL retained; URL identity is maintained by a unique per-user normalized URL index (see T-29). `user_id` not updatable. Statuses: `saved, applied, interviewing, offer, rejected, withdrawn`. |
| `20261219040000_discovered_jobs.sql` *(PR #16)* | `job_sources`, `employer_boards`, `discovered_jobs` | Registry tables are service-role only. `discovered_jobs` is `select` for authenticated users, limited to rows that are published, redistributable, active and unexpired. Check constraints make it impossible to enable a source or board without approval fields. |
| `20261219050000_discovery_tracker_link.sql` | `tracked_jobs` | Adds the nullable link from a saved tracker record to its discovered listing, preserving user ownership. |
| `20261219070000_private_cv_storage.sql` | `cv_documents`, private `cv-documents` bucket | Owner-scoped metadata and private Storage access; browser writes are restricted to the authenticated owner path. |
| `20261219080000_tracked_job_events.sql` | `tracked_job_events`, status-change trigger | Append-only, owner-scoped application status history; status events are created by the database trigger. |
| `20261220160000_tracked_job_follow_up.sql` | `tracked_jobs` | Adds owner-scoped `next_action` and optional `follow_up_on`; follow-up date requires a non-empty action. Column grants retain existing tracker/discovery access. |
| `20261221100000_tracked_job_url_normalization.sql` *(T-29)* | `tracked_jobs` | Adds trigger-maintained `normalized_url`; removes known tracking parameters/fragments for uniqueness, lowercases scheme/host and preserves path case. Existing rows are retained if historic variants collide. Pending hosted apply; OPS-003 migration-history mismatch remains unresolved. |
| `20261223190000_job_contacts.sql` *(T-42)* | `job_contacts` | Owner-scoped vacancy contacts linked to `tracked_jobs` and `auth.users` (both ON DELETE CASCADE). RLS per operation to `authenticated`; insert also requires the parent job to be owned by the user. `revoke all` then column-scoped grants (`user_id`/`tracked_job_id` not client-updatable). `set_updated_at` trigger; case-insensitive uniqueness per `(user_id, tracked_job_id, email)`. Pending hosted apply. |

## Applied state

| Environment | Applied versions | Pending |
|---|---|---|
| Hosted dev `mati-tech-job-dev` (Frankfurt, ref `bfiolhsfzjsknxixvunm`) | `20261218181131`, `20261218181143`, `20261218181219`, `20261219025707`, `20261219040000`, `20261219050000`, `20261219070000`, `20261219080000`, `20261220150736` (T-18 follow-up fields) | T-29 URL-normalization and T-42 `job_contacts` migrations are pending; OPS-003 repository/ledger reconciliation must be resolved before a future hosted push |
| Production | none (no production project) | All migrations |

On 2026-12-20 the owner explicitly approved applying T-18 to hosted development project `mati-tech-job-dev` only. Supabase applied the SQL and recorded version `20261220150736` (`tracked_job_follow_up`). Verification confirmed both columns, the date-requires-action constraint, RLS enabled, all four owner-scoped policies, and authenticated column grants for the new fields; no `anon` grants were added. The original merged repository migration remains `20261220160000_tracked_job_follow_up.sql`, so its filename does not match the hosted ledger version. This is an outstanding migration-history reconciliation item: do not rename/edit the merged migration, manually alter the ledger, or run a future hosted `db push` until a supported repair procedure is confirmed. The PR #45 compatibility fallback remains useful for environments where the fields are not yet present. Production has not been configured or changed.

## Writing a migration

1. `supabase migration new <snake_case_name>`. Never rename or edit a migration that is merged or applied.
2. For each new table:
   - `alter table … enable row level security;`
   - one policy per operation, `to authenticated`, using `(select auth.uid()) = user_id`;
   - `revoke all on … from anon, authenticated;` then grant only the needed columns;
   - `create trigger … before update … execute function public.set_updated_at();`
   - for user-owned rows: `user_id uuid not null references auth.users(id) on delete cascade`.
3. `security definer` functions must `set search_path = ''`, and EXECUTE must be revoked from `public, anon, authenticated`.
4. Shared or service-written tables give browser roles at most `select`. Writes go through the service role in trusted server code only.
5. Add pgTAP tests (below) in the same PR.

## Tests

```bash
supabase start
supabase db reset     # re-applies every migration to an empty local DB
supabase test db      # runs supabase/tests/*.sql
```

- `profile_rls.test.sql` (41 assertions): profile/fact/preference/tracker isolation, owner updates, cross-user write denial, verification-status protection, invalid work mode/status, duplicate URL, signup trigger, anon denial.
- `discovered_jobs_rls.test.sql` (PR #16, 8 assertions): source-ID uniqueness, visibility rules, registry privacy, browser write denial, anon denial.
- `tracked_job_follow_up_rls.test.sql` (T-18, 9 assertions): follow-up persistence, length/date constraints, owner isolation and anonymous denial.
- `tracked_job_url_normalization.test.sql` (T-29, 8 assertions): tracking-parameter removal, host case normalization, path-case preservation, duplicate rejection, update recomputation and per-user uniqueness.
- `job_contacts_rls.test.sql` (T-42, 13 assertions): owner CRUD, confirm, invalid-status/short-email/duplicate rejection, ownership with-check on insert, cross-user and anonymous denial, and FK cascade on tracked-job delete.

Each file declares `select plan(N);`. Keep `N` equal to the real assertion count.

The CI workflow `db-tests.yml` runs exactly these commands on every push and PR. CI never connects to the hosted project.

### Known gaps (see `improvement.md` P3-SCHEMA-001)
- Auth-user deletion cascade is untested.
- Backfill-preserves-existing-profile is untested.
- The public HTTP signup flow is untested (needs E2E).

## Applying to hosted Supabase (owner approval required)

1. Confirm the target project with the owner.
2. Apply the migration (Supabase CLI `supabase db push`, or the dashboard SQL editor using the same file).
3. Verify: tables exist, RLS is enabled, policies and grants are as intended, and the security advisor has no new findings.
4. Make sure the recorded version matches the filename, then update the "Applied state" table above in the same PR.
