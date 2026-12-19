-- P6: shared public job discovery catalogue and ingestion observability.
-- Only trusted server-side ingestion (service_role) may write source/job/run rows.
-- Authenticated users may read public listings; personal tracking remains in tracked_jobs.

create table if not exists public.job_sources (
  source_key text primary key check (length(source_key) between 3 and 180),
  provider text not null check (provider in ('greenhouse', 'lever')),
  board_token text not null check (length(board_token) between 1 and 120),
  company_name text not null check (length(trim(company_name)) between 1 and 180),
  region text,
  source_url text not null,
  permission_basis text not null check (permission_basis = 'public_board_api'),
  terms_url text not null check (terms_url like 'https://%'),
  permission_reviewed_at date not null,
  enabled boolean not null default true,
  last_success_at timestamptz,
  last_error_at timestamptz,
  last_error text check (last_error is null or length(last_error) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.job_ingestion_runs (
  id uuid primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null check (status in ('running', 'succeeded', 'partial', 'failed', 'skipped')),
  source_count integer not null default 0 check (source_count >= 0),
  fetched_count integer not null default 0 check (fetched_count >= 0),
  upserted_count integer not null default 0 check (upserted_count >= 0),
  expired_count integer not null default 0 check (expired_count >= 0),
  error_count integer not null default 0 check (error_count >= 0),
  error_summary text check (error_summary is null or length(error_summary) <= 4000)
);

create table if not exists public.discovered_jobs (
  id uuid primary key default gen_random_uuid(),
  source_key text not null references public.job_sources(source_key) on delete restrict,
  external_id text not null check (length(external_id) between 1 and 180),
  title text not null check (length(trim(title)) between 1 and 300),
  company text not null check (length(trim(company)) between 1 and 180),
  original_url text not null check (length(original_url) between 1 and 2048),
  location text,
  work_mode text check (work_mode is null or work_mode in ('remote', 'hybrid', 'onsite')),
  employment_type text,
  department text,
  description text,
  published_at timestamptz,
  status text not null default 'active' check (status in ('active', 'expired')),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_key, external_id)
);

create index if not exists discovered_jobs_active_recent_idx
  on public.discovered_jobs (status, last_seen_at desc);
create index if not exists discovered_jobs_company_title_idx
  on public.discovered_jobs (lower(company), lower(title));
create index if not exists discovered_jobs_source_seen_idx
  on public.discovered_jobs (source_key, last_seen_at desc);

drop trigger if exists job_sources_set_updated_at on public.job_sources;
create trigger job_sources_set_updated_at
before update on public.job_sources
for each row execute function public.set_updated_at();

drop trigger if exists discovered_jobs_set_updated_at on public.discovered_jobs;
create trigger discovered_jobs_set_updated_at
before update on public.discovered_jobs
for each row execute function public.set_updated_at();

alter table public.job_sources enable row level security;
alter table public.job_ingestion_runs enable row level security;
alter table public.discovered_jobs enable row level security;

drop policy if exists "Authenticated users can read public discovered jobs" on public.discovered_jobs;
create policy "Authenticated users can read public discovered jobs"
  on public.discovered_jobs for select to authenticated
  using (true);

revoke all on public.job_sources, public.job_ingestion_runs, public.discovered_jobs from anon, authenticated;
grant select on public.discovered_jobs to authenticated;
-- service_role is intentionally not granted through client roles; Supabase service_role
-- bypasses RLS and is used only by the scheduled worker via a GitHub Actions secret.
