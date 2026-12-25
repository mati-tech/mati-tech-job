-- Add covering indexes for foreign keys flagged by the performance advisor.
-- These speed up joins and cascade deletes as the data grows.

create index if not exists discovered_jobs_employer_board_id_idx
  on public.discovered_jobs (employer_board_id);

create index if not exists job_contacts_tracked_job_id_idx
  on public.job_contacts (tracked_job_id);

create index if not exists tracked_job_events_tracked_job_id_idx
  on public.tracked_job_events (tracked_job_id);

create index if not exists tracked_jobs_discovered_job_id_idx
  on public.tracked_jobs (discovered_job_id);
