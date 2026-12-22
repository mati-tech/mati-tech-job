begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into public.job_sources (
  provider, access_method, access_status, commercial_use_allowed, enabled
) values
  ('registry-test-approved', 'official_api', 'approved', true, true),
  ('registry-test-review', 'review_required', 'review_required', false, false);

insert into public.discovered_jobs (
  source_id, external_job_id, title, company_name, canonical_url,
  redistribution_allowed, is_published, listing_status
)
select id, 'public-1', 'Public Engineer', 'Example Co', 'https://jobs.example.test/public',
       true, true, 'active'
from public.job_sources where provider = 'registry-test-approved';

insert into public.discovered_jobs (
  source_id, external_job_id, title, company_name, canonical_url,
  redistribution_allowed, is_published, listing_status
)
select id, 'private-1', 'Restricted Engineer', 'Example Co', 'https://jobs.example.test/private',
       false, true, 'active'
from public.job_sources where provider = 'registry-test-approved';

insert into public.discovered_jobs (
  source_id, external_job_id, title, company_name, canonical_url,
  redistribution_allowed, is_published, listing_status
)
select id, 'draft-1', 'Draft Engineer', 'Example Co', 'https://jobs.example.test/draft',
       true, false, 'active'
from public.job_sources where provider = 'registry-test-approved';

insert into public.discovered_jobs (
  source_id, external_job_id, title, company_name, canonical_url,
  redistribution_allowed, is_published, listing_status
)
select id, 'stale-1', 'Stale Engineer', 'Example Co', 'https://jobs.example.test/stale',
       true, true, 'stale'
from public.job_sources where provider = 'registry-test-approved';

select throws_ok(
  $q$insert into public.discovered_jobs (source_id, external_job_id, title, company_name, canonical_url)
     select id, 'public-1', 'Duplicate', 'Example Co', 'https://jobs.example.test/duplicate'
     from public.job_sources where provider = 'registry-test-approved'$q$,
  '23505', null, 'Duplicate source job IDs are rejected'
);

select is(
  (select remote_eligibility from public.discovered_jobs where external_job_id = 'public-1'),
  'unknown',
  'Remote country eligibility defaults to unknown'
);
select is(
  (select expires_at from public.discovered_jobs where external_job_id = 'public-1'),
  null::timestamptz,
  'Vacancy closing date remains unknown unless the employer provides one'
);
select is(
  (select retention_expires_at from public.discovered_jobs where external_job_id = 'public-1'),
  null::timestamptz,
  'Source data-retention deadline is separate and defaults to unknown'
);
select throws_ok(
  $q$update public.discovered_jobs
     set remote_eligibility = 'worldwide'
     where external_job_id = 'public-1'$q$,
  '23514', null,
  'Worldwide eligibility requires dated HTTPS evidence'
);
update public.discovered_jobs
set remote_eligibility = 'restricted',
    eligible_countries = array['DE'],
    eligibility_evidence_url = 'https://jobs.example.test/eligibility',
    eligibility_checked_at = now()
where external_job_id = 'public-1';
select is(
  (select remote_eligibility from public.discovered_jobs where external_job_id = 'public-1'),
  'restricted',
  'Restricted eligibility can be recorded with source evidence'
);
select is(
  (select eligible_countries from public.discovered_jobs where external_job_id = 'public-1'),
  array['DE']::text[],
  'Restricted eligibility retains its explicit country allow-list'
);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
  'discover-user@example.test', '', now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now()
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

select is((select count(*) from public.discovered_jobs), 1::bigint, 'Authenticated users see only published, redistributable active listings');
select is((select title from public.discovered_jobs), 'Public Engineer', 'Permitted listing fields are readable');
select is((select source_name from public.discovered_jobs), 'Approved source', 'Safe source label is readable without exposing registry metadata');
select lives_ok(
  $q$insert into public.tracked_jobs (
       user_id, title, company, original_url, discovered_job_id
     )
     select auth.uid(), title, company_name, canonical_url, id
     from public.discovered_jobs$q$,
  'Authenticated user can save an allowed discovered listing to their tracker'
);
select is(
  (select discovered_job_id from public.tracked_jobs where user_id = auth.uid()),
  (select id from public.discovered_jobs),
  'Saved tracker job retains its discovered listing reference'
);
select throws_ok('select * from public.job_sources', '42501', null, 'Authenticated users cannot inspect source registry metadata');
select throws_ok('insert into public.discovered_jobs (source_id, external_job_id, title, company_name, canonical_url) select id, ''browser-write'', ''Injected'', ''Example'', ''https://jobs.example.test/injected'' from public.job_sources where provider = ''registry-test-approved''', '42501', null, 'Authenticated users cannot write discovered listings');
select throws_ok('delete from public.discovered_jobs', '42501', null, 'Authenticated users cannot delete shared listings');

reset role;
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok('select * from public.discovered_jobs', '42501', null, 'Anonymous users cannot read discovered listings');
select throws_ok('select * from public.employer_boards', '42501', null, 'Anonymous users cannot inspect employer board registry');

reset role;
select * from finish();
rollback;
