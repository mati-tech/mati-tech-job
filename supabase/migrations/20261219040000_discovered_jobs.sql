-- P6: shared, permission-aware job discovery storage.
-- Only trusted ingestion workers may write source metadata and listings.
-- Authenticated users can read active listings only when redistribution is approved.

create table if not exists public.job_sources (
  id uuid primary key default gen_random_uuid(),
  provider text not null unique check (length(trim(provider)) between 1 and 80),
  official_docs_url text check (official_docs_url is null or official_docs_url ~ '^https://'),
  terms_url text check (terms_url is null or terms_url ~ '^https://'),
  access_method text not null default 'review_required'
    check (access_method in ('official_api', 'licensed_feed', 'employer_ats', 'partner_api', 'review_required')),
  access_status text not null default 'review_required'
    check (access_status in ('approved', 'review_required', 'denied')),
  commercial_use_allowed boolean not null default false,
  attribution_required boolean not null default false,
  retention_days integer check (retention_days is null or retention_days > 0),
  rate_limit_per_minute integer check (rate_limit_per_minute is null or rate_limit_per_minute > 0),
  coverage_notes text,
  credentials_required boolean not null default false,
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not enabled or (access_status = 'approved' and commercial_use_allowed))
);

create table if not exists public.employer_boards (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.job_sources(id) on delete restrict,
  identifier text not null check (identifier ~ '^[A-Za-z0-9._-]{1,120}$'),
  company_name text not null check (length(trim(company_name)) between 1 and 180),
  official_careers_url text not null check (official_careers_url ~ '^https://'),
  evidence_url text not null check (evidence_url ~ '^https://'),
  discovery_method text not null
    check (discovery_method in ('manual', 'employer_submission', 'partner_feed')),
  discovered_at timestamptz not null default now(),
  last_verified_at timestamptz,
  access_review text not null default 'review_required'
    check (access_review in ('approved', 'review_required', 'denied')),
  access_reviewed_at timestamptz,
  reviewer text,
  enabled boolean not null default false,
  region text not null default 'global' check (region in ('global', 'eu')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_id, identifier),
  check (not enabled or (
    last_verified_at is not null
    and access_review = 'approved'
    and access_reviewed_at is not null
  ))
);

create index if not exists employer_boards_source_enabled_idx
  on public.employer_boards (source_id, enabled, company_name);

create table if not exists public.discovered_jobs (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.job_sources(id) on delete restrict,
  employer_board_id uuid references public.employer_boards(id) on delete set null,
  external_job_id text not null check (length(trim(external_job_id)) between 1 and 240),
  title text not null check (length(trim(title)) between 1 and 180),
  company_name text not null check (length(trim(company_name)) between 1 and 180),
  location text check (location is null or length(location) <= 240),
  workplace_type text check (workplace_type is null or workplace_type in ('remote', 'hybrid', 'onsite', 'unspecified')),
  employment_type text check (employment_type is null or length(employment_type) <= 80),
  description text,
  canonical_url text not null check (canonical_url ~ '^https://'),
  published_at timestamptz,
  retrieved_at timestamptz not null default now(),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz,
  listing_status text not null default 'active'
    check (listing_status in ('active', 'stale', 'removed')),
  redistribution_allowed boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_id, external_job_id)
);

create index if not exists discovered_jobs_active_fresh_idx
  on public.discovered_jobs (last_seen_at desc)
  where listing_status = 'active' and is_published = true and redistribution_allowed = true;
create index if not exists discovered_jobs_company_title_idx
  on public.discovered_jobs (lower(company_name), lower(title));
create index if not exists discovered_jobs_canonical_url_idx
  on public.discovered_jobs (lower(trim(canonical_url)));

drop trigger if exists job_sources_set_updated_at on public.job_sources;
create trigger job_sources_set_updated_at
before update on public.job_sources
for each row execute function public.set_updated_at();

drop trigger if exists employer_boards_set_updated_at on public.employer_boards;
create trigger employer_boards_set_updated_at
before update on public.employer_boards
for each row execute function public.set_updated_at();

drop trigger if exists discovered_jobs_set_updated_at on public.discovered_jobs;
create trigger discovered_jobs_set_updated_at
before update on public.discovered_jobs
for each row execute function public.set_updated_at();

alter table public.job_sources enable row level security;
alter table public.employer_boards enable row level security;
alter table public.discovered_jobs enable row level security;

-- Registry and board evidence are private operational metadata. The trusted
-- ingestion service role bypasses RLS; browser roles receive no table grants.
revoke all on public.job_sources, public.employer_boards from anon, authenticated;
grant all on public.job_sources, public.employer_boards to service_role;

-- Listings are shared only when source permissions explicitly allow redistribution.
revoke all on public.discovered_jobs from anon, authenticated;
grant select on public.discovered_jobs to authenticated;
grant all on public.discovered_jobs to service_role;

drop policy if exists "Authenticated users can read redistributable active jobs" on public.discovered_jobs;
create policy "Authenticated users can read redistributable active jobs"
  on public.discovered_jobs for select to authenticated
  using (
    is_published = true
    and redistribution_allowed = true
    and listing_status = 'active'
    and (expires_at is null or expires_at > now())
  );
