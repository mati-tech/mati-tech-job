-- P4: shared job-source registry and normalized public job catalogue.
create table public.job_sources (
 id uuid primary key default gen_random_uuid(), provider text not null check(provider in ('greenhouse','lever')),
 board_token text not null check(board_token ~ '^[A-Za-z0-9_-]{1,80}$'), region text not null default 'global' check(region in ('global','eu')),
 company_name text not null check(length(trim(company_name)) between 1 and 200), permission_status text not null default 'pending' check(permission_status in ('pending','approved','rejected')),
 permission_basis text, terms_url text, is_enabled boolean not null default false, last_sync_at timestamptz,
 last_sync_status text check(last_sync_status in ('success','failed')), last_sync_error text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint job_sources_permission_evidence check(permission_status <> 'approved' or (nullif(trim(permission_basis),'') is not null and terms_url is not null and terms_url ~ '^https://')),
 constraint job_sources_enable_only_approved check(not is_enabled or permission_status='approved'), unique(provider,board_token,region)
);
create table public.jobs (
 id uuid primary key default gen_random_uuid(), source_id uuid not null references public.job_sources(id) on delete restrict,
 source_job_id text not null, company_name text not null, title text not null, canonical_url text not null check(canonical_url ~ '^https://'),
 location_text text, work_mode text not null default 'unknown' check(work_mode in ('remote','hybrid','onsite','unknown')),
 description_html text, source_posted_at timestamptz, first_seen_at timestamptz not null default now(), last_seen_at timestamptz not null default now(),
 status text not null default 'open' check(status in ('open','closed')), raw_payload jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(source_id,source_job_id)
);
create index jobs_open_last_seen_idx on public.jobs(last_seen_at desc) where status='open';
create index jobs_company_title_idx on public.jobs(lower(company_name),lower(title));
create index job_sources_enabled_idx on public.job_sources(provider,region) where is_enabled and permission_status='approved';
create trigger job_sources_set_updated_at before update on public.job_sources for each row execute function public.set_updated_at();
create trigger jobs_set_updated_at before update on public.jobs for each row execute function public.set_updated_at();
alter table public.job_sources enable row level security;
alter table public.jobs enable row level security;
grant select on public.jobs to authenticated;
create policy "Authenticated users can read open jobs" on public.jobs for select to authenticated using(status='open');
revoke all on public.job_sources from anon,authenticated;
revoke all on public.jobs from anon,authenticated;
grant select on public.jobs to authenticated;
