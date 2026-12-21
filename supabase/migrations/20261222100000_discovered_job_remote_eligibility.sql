-- T-32: store explicit, evidence-backed remote country eligibility.
-- Provider "remote" labels do not establish worldwide applicant eligibility.
alter table public.discovered_jobs
  add column if not exists remote_eligibility text not null default 'unknown'
    check (remote_eligibility in ('unknown', 'worldwide', 'restricted')),
  add column if not exists eligible_countries text[] not null default '{}',
  add column if not exists excluded_countries text[] not null default '{}',
  add column if not exists eligibility_evidence_url text
    check (eligibility_evidence_url is null or eligibility_evidence_url ~ '^https://'),
  add column if not exists eligibility_checked_at timestamptz;

alter table public.discovered_jobs
  add constraint discovered_jobs_remote_eligibility_evidence_check
  check (
    (remote_eligibility = 'unknown')
    or (
      remote_eligibility = 'worldwide'
      and eligibility_evidence_url is not null
      and eligibility_checked_at is not null
    )
    or (
      remote_eligibility = 'restricted'
      and cardinality(eligible_countries) > 0
      and eligibility_evidence_url is not null
      and eligibility_checked_at is not null
    )
  );

alter table public.discovered_jobs
  add constraint discovered_jobs_eligibility_country_codes_check
  check (
    eligible_countries <@ array(
      select upper(code)
      from unnest(eligible_countries) as code
    )
  );
