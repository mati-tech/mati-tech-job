-- Separate employer vacancy expiry from the source's data-retention deadline.
-- Existing expires_at values were populated by the worker from retention_days.
alter table public.discovered_jobs
  add column if not exists retention_expires_at timestamptz;

update public.discovered_jobs
set retention_expires_at = expires_at
where retention_expires_at is null
  and expires_at is not null;

update public.discovered_jobs
set expires_at = null
where retention_expires_at is not null;

create index if not exists discovered_jobs_retention_expiry_idx
  on public.discovered_jobs (retention_expires_at)
  where retention_expires_at is not null;
