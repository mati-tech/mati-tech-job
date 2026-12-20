-- T-18: private, user-controlled next actions and follow-up dates for tracked jobs.
-- Dates are planning metadata only; this migration does not schedule notifications.

alter table public.tracked_jobs
  add column if not exists next_action text
    check (next_action is null or length(trim(next_action)) between 1 and 300),
  add column if not exists follow_up_on date,
  add constraint tracked_jobs_follow_up_requires_action
    check (follow_up_on is null or next_action is not null);

-- Rebuild the column grants while preserving discovery provenance access.
revoke all on public.tracked_jobs from anon, authenticated;
grant select, delete on public.tracked_jobs to authenticated;
grant insert (
  user_id, title, company, original_url, location, work_mode, status, notes,
  applied_at, discovered_job_id, next_action, follow_up_on
) on public.tracked_jobs to authenticated;
grant update (
  title, company, original_url, location, work_mode, status, notes, applied_at,
  next_action, follow_up_on
) on public.tracked_jobs to authenticated;
