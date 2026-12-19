-- T-08: append-only status timeline for each user's tracked jobs.

create table public.tracked_job_events (
  id uuid primary key default gen_random_uuid(),
  tracked_job_id uuid not null references public.tracked_jobs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  from_status text check (
    from_status is null or from_status in ('saved', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn')
  ),
  to_status text not null check (
    to_status in ('saved', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn')
  ),
  created_at timestamptz not null default clock_timestamp()
);

create index tracked_job_events_owner_job_created_idx
  on public.tracked_job_events (user_id, tracked_job_id, created_at desc);

alter table public.tracked_job_events enable row level security;

create policy "Users can read their own tracked job events"
  on public.tracked_job_events for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.tracked_job_events from anon, authenticated;
grant select on public.tracked_job_events to authenticated;

-- Preserve a starting point for jobs already in the tracker.
insert into public.tracked_job_events (
  tracked_job_id, user_id, from_status, to_status, created_at
)
select id, user_id, null, status, created_at
from public.tracked_jobs;

create or replace function public.set_tracked_job_applied_at_once()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'applied' and new.applied_at is null then
    if tg_op = 'INSERT' then
      new.applied_at := clock_timestamp();
    elsif old.status is distinct from new.status then
      new.applied_at := clock_timestamp();
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.set_tracked_job_applied_at_once() from public, anon, authenticated;

create trigger tracked_jobs_set_applied_at_once
before insert or update of status on public.tracked_jobs
for each row
execute function public.set_tracked_job_applied_at_once();

create or replace function public.record_tracked_job_status_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous_status text;
begin
  if tg_op = 'INSERT' then
    previous_status := null;
  else
    previous_status := old.status;
  end if;

  insert into public.tracked_job_events (
    tracked_job_id, user_id, from_status, to_status
  ) values (
    new.id, new.user_id, previous_status, new.status
  );

  return new;
end;
$$;

revoke all on function public.record_tracked_job_status_event() from public, anon, authenticated;

create trigger tracked_jobs_record_initial_status
after insert on public.tracked_jobs
for each row
execute function public.record_tracked_job_status_event();

create trigger tracked_jobs_record_status_change
after update of status on public.tracked_jobs
for each row
when (old.status is distinct from new.status)
execute function public.record_tracked_job_status_event();
