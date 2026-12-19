-- T-04: preserve discovery provenance when a listing is saved.
-- Source labels are safe public metadata; the registry itself remains private.

alter table public.discovered_jobs
  add column if not exists source_name text not null default 'Approved source'
    check (length(trim(source_name)) between 1 and 80);

update public.discovered_jobs as listing
set source_name = initcap(source.provider)
from public.job_sources as source
where source.id = listing.source_id;

alter table public.tracked_jobs
  add column if not exists discovered_job_id uuid
    references public.discovered_jobs(id) on delete set null;

revoke all on public.tracked_jobs from anon, authenticated;
grant select, delete on public.tracked_jobs to authenticated;
grant insert (
  user_id, title, company, original_url, location, work_mode, status, notes,
  applied_at, discovered_job_id
) on public.tracked_jobs to authenticated;
grant update (
  title, company, original_url, location, work_mode, status, notes, applied_at
) on public.tracked_jobs to authenticated;
