-- P5: private personal job inbox and application tracker.
-- Each record belongs to one Auth user; job-board discovery connectors can
-- populate this table later through a separately reviewed ingestion pipeline.

create table if not exists public.tracked_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 180),
  company text not null check (length(trim(company)) between 1 and 180),
  original_url text not null check (length(trim(original_url)) between 1 and 2048),
  location text check (location is null or length(location) <= 180),
  work_mode text check (work_mode is null or work_mode in ('remote', 'hybrid', 'onsite')),
  status text not null default 'saved'
    check (status in ('saved', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn')),
  notes text check (notes is null or length(notes) <= 4000),
  applied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists tracked_jobs_user_url_uidx
  on public.tracked_jobs (user_id, lower(trim(original_url)));
create index if not exists tracked_jobs_user_status_updated_idx
  on public.tracked_jobs (user_id, status, updated_at desc);

drop trigger if exists tracked_jobs_set_updated_at on public.tracked_jobs;
create trigger tracked_jobs_set_updated_at
before update on public.tracked_jobs
for each row execute function public.set_updated_at();

alter table public.tracked_jobs enable row level security;

drop policy if exists "Users can read their own tracked jobs" on public.tracked_jobs;
create policy "Users can read their own tracked jobs"
  on public.tracked_jobs for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can add their own tracked jobs" on public.tracked_jobs;
create policy "Users can add their own tracked jobs"
  on public.tracked_jobs for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own tracked jobs" on public.tracked_jobs;
create policy "Users can update their own tracked jobs"
  on public.tracked_jobs for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own tracked jobs" on public.tracked_jobs;
create policy "Users can delete their own tracked jobs"
  on public.tracked_jobs for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.tracked_jobs from anon, authenticated;
grant select, delete on public.tracked_jobs to authenticated;
grant insert (user_id, title, company, original_url, location, work_mode, status, notes, applied_at)
  on public.tracked_jobs to authenticated;
grant update (title, company, original_url, location, work_mode, status, notes, applied_at)
  on public.tracked_jobs to authenticated;
