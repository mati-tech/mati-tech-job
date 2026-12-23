-- T-42: dedicated private storage for vacancy HR contacts.
--
-- Until now, a selected vacancy contact was appended to the tracked job's free
-- text notes (an interim implementation). This migration gives contacts their
-- own owner-scoped table so they can be listed, confirmed and deleted as
-- structured records, while preserving the original employer URL and the
-- source excerpt the address was taken from.
--
-- Scope and safety:
--   * One row belongs to exactly one Auth user and one of that user's tracked
--     jobs. Both foreign keys cascade on delete.
--   * Contacts are user-authored. No scraping, enrichment, mailbox or sending.
--     `email` holds only a literal address the user explicitly selected; server
--     code already validates the address occurs in the submitted vacancy text.
--   * `source_excerpt` keeps the provenance line the address came from.
--   * `status` records review state: 'selected' (saved from paste-and-review) or
--     'confirmed' (the user has confirmed it is the right contact).

create table public.job_contacts (
  id uuid primary key default gen_random_uuid(),
  tracked_job_id uuid not null references public.tracked_jobs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  email text not null check (length(trim(email)) between 3 and 254),
  display_name text check (display_name is null or length(display_name) <= 180),
  source_excerpt text check (source_excerpt is null or length(source_excerpt) <= 240),
  status text not null default 'selected'
    check (status in ('selected', 'confirmed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One stored contact per address per job, per user; case-insensitive on email.
create unique index job_contacts_user_job_email_uidx
  on public.job_contacts (user_id, tracked_job_id, lower(trim(email)));
create index job_contacts_owner_job_created_idx
  on public.job_contacts (user_id, tracked_job_id, created_at desc);

drop trigger if exists job_contacts_set_updated_at on public.job_contacts;
create trigger job_contacts_set_updated_at
before update on public.job_contacts
for each row execute function public.set_updated_at();

alter table public.job_contacts enable row level security;

create policy "Users can read their own job contacts"
  on public.job_contacts for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own job contacts"
  on public.job_contacts for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.tracked_jobs tj
      where tj.id = tracked_job_id
        and tj.user_id = (select auth.uid())
    )
  );

create policy "Users can update their own job contacts"
  on public.job_contacts for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own job contacts"
  on public.job_contacts for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.job_contacts from anon, authenticated;
grant select, delete on public.job_contacts to authenticated;
-- user_id and tracked_job_id are set on insert but never updatable by clients;
-- status/email/display_name/source_excerpt are user-authored.
grant insert (user_id, tracked_job_id, email, display_name, source_excerpt, status)
  on public.job_contacts to authenticated;
grant update (email, display_name, source_excerpt, status)
  on public.job_contacts to authenticated;
