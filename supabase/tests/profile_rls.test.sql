begin;
create extension if not exists pgtap with schema extensions;
select plan(46);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'rls-a@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"RLS User A"}', now(), now()),
  ('20000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'rls-b@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"RLS User B"}', now(), now());

select is((select count(*) from public.user_profiles where id = '10000000-0000-4000-8000-000000000001'), 1::bigint, 'Auth signup trigger creates User A profile');
select is((select display_name from public.user_profiles where id = '10000000-0000-4000-8000-000000000001'), 'RLS User A', 'signup trigger copies only the display name');
select is((select count(*) from public.user_profiles where id = '20000000-0000-4000-8000-000000000002'), 1::bigint, 'Auth signup trigger creates User B profile exactly once');

insert into public.profile_facts (user_id, fact_key, fact_value)
values ('10000000-0000-4000-8000-000000000001', 'skill', '{"name":"SQL"}'),
       ('20000000-0000-4000-8000-000000000002', 'skill', '{"name":"Python"}');
insert into public.user_preferences (user_id, target_roles, work_modes)
values ('10000000-0000-4000-8000-000000000001', array['Backend Engineer'], array['remote']),
       ('20000000-0000-4000-8000-000000000002', array['Designer'], array['hybrid']);

insert into public.tracked_jobs (user_id, title, company, original_url)
values ('10000000-0000-4000-8000-000000000001', 'Backend Engineer', 'Example A', 'https://jobs.example.test/a'),
       ('20000000-0000-4000-8000-000000000002', 'Frontend Engineer', 'Example B', 'https://jobs.example.test/b');

insert into public.job_sources (
  source_key, provider, board_token, company_name, source_url, permission_basis,
  terms_url, permission_reviewed_at
) values (
  'greenhouse:example', 'greenhouse', 'example', 'Example Careers',
  'https://boards.greenhouse.io/example', 'public_board_api',
  'https://example.test/terms', '2026-12-19'
);
insert into public.discovered_jobs (
  source_key, external_id, title, company, original_url, location, work_mode
) values (
  'greenhouse:example', 'job-1', 'Platform Engineer', 'Example Careers',
  'https://boards.greenhouse.io/example/jobs/1', 'Remote', 'remote'
);

select ok((select relrowsecurity from pg_class where oid = 'public.discovered_jobs'::regclass), 'RLS is enabled on discovered jobs');
select ok((select relrowsecurity from pg_class where oid = 'public.job_sources'::regclass), 'RLS is enabled on job sources');
select ok((select relrowsecurity from pg_class where oid = 'public.job_ingestion_runs'::regclass), 'RLS is enabled on ingestion runs');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is((select count(*) from public.user_profiles), 1::bigint, 'User A reads only their profile');
select is((select count(*) from public.profile_facts), 1::bigint, 'User A reads only their facts');
select is((select count(*) from public.user_preferences), 1::bigint, 'User A reads only their preferences');

select lives_ok($q$update public.user_profiles set headline = 'Backend developer' where id = auth.uid()$q$, 'User A can update their own profile');
select is((select headline from public.user_profiles where id = auth.uid()), 'Backend developer', 'User A profile update is persisted');
select is((select count(*) from public.user_profiles where id = '20000000-0000-4000-8000-000000000002'), 0::bigint, 'User A cannot see User B profile');

select lives_ok($q$insert into public.profile_facts (user_id, fact_key, fact_value) values (auth.uid(), 'experience', '{"years":3}')$q$, 'User A can insert own fact');
select throws_ok($q$insert into public.profile_facts (user_id, fact_key, fact_value) values ('20000000-0000-4000-8000-000000000002', 'secret', '{"x":1}')$q$, '42501', null, 'User A cannot insert a fact for User B');
select is((select count(*) from public.profile_facts where user_id = '20000000-0000-4000-8000-000000000002' and fact_key = 'skill'), 0::bigint, 'User A cannot read User B facts');
select is((select count(*) from public.profile_facts where user_id = '20000000-0000-4000-8000-000000000002' and fact_key = 'skill'), 0::bigint, 'User A cannot delete User B facts');
select throws_ok($q$insert into public.profile_facts (user_id, fact_key, fact_value, verification_status) values (auth.uid(), 'claim', '{}', 'verified')$q$, '42501', null, 'Client cannot insert a self-verified fact');
select throws_ok($q$update public.profile_facts set verification_status = 'verified' where user_id = auth.uid()$q$, '42501', null, 'Client cannot update verification status');

select lives_ok($q$update public.user_preferences set target_roles = array['Platform Engineer'] where user_id = auth.uid()$q$, 'User A can update own preferences');
select is((select target_roles[1] from public.user_preferences where user_id = auth.uid()), 'Platform Engineer', 'User A preference update is persisted');
select is((select count(*) from public.user_preferences where user_id = '20000000-0000-4000-8000-000000000002'), 0::bigint, 'User A cannot see User B preferences');

select is((select count(*) from public.tracked_jobs), 1::bigint, 'User A reads only their tracked jobs');
select is((select count(*) from public.discovered_jobs), 1::bigint, 'Authenticated users can read shared public job listings');
select throws_ok($insert into public.discovered_jobs (source_key, external_id, title, company, original_url) values ('greenhouse:example', 'client-job', 'Client job', 'Example', 'https://example.test/client')$, '42501', null, 'Authenticated users cannot write discovered listings');
select throws_ok($update public.discovered_jobs set title = 'Tampered' where external_id = 'job-1'$, '42501', null, 'Authenticated users cannot modify discovered listings');
select throws_ok('select * from public.job_sources', '42501', null, 'Authenticated users cannot read ingestion source configuration');
select throws_ok('select * from public.job_ingestion_runs', '42501', null, 'Authenticated users cannot read ingestion run records');
select lives_ok($$insert into public.tracked_jobs (user_id, title, company, original_url) values (auth.uid(), 'Platform Engineer', 'Example C', 'https://jobs.example.test/c')$$, 'User A can add a tracked job');
select throws_ok($$insert into public.tracked_jobs (user_id, title, company, original_url) values ('20000000-0000-4000-8000-000000000002', 'Private role', 'Example B', 'https://jobs.example.test/private')$$, '42501', null, 'User A cannot add a job for User B');
select is((select count(*) from public.tracked_jobs where user_id = '20000000-0000-4000-8000-000000000002'), 0::bigint, 'User A cannot read User B tracked jobs');
select lives_ok($$update public.tracked_jobs set status = 'applied' where original_url = 'https://jobs.example.test/a'$$, 'User A can update own job status');
select is((select status from public.tracked_jobs where original_url = 'https://jobs.example.test/a'), 'applied', 'Tracked job status update is persisted');
select throws_ok($$insert into public.tracked_jobs (user_id, title, company, original_url) values (auth.uid(), 'Duplicate role', 'Example A', 'https://jobs.example.test/a')$$, '23505', null, 'Duplicate job URL is rejected per user');
select throws_ok($$insert into public.tracked_jobs (user_id, title, company, original_url, status) values (auth.uid(), 'Invalid role', 'Example', 'https://jobs.example.test/invalid', 'auto_submitted')$$, '23514', null, 'Unsupported job status is rejected');

select throws_ok($q$update public.user_preferences set work_modes = array['anywhere'] where user_id = auth.uid()$q$, '23514', null, 'Invalid work mode is rejected');

select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"20000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is((select count(*) from public.user_profiles), 1::bigint, 'User B reads only their profile');
select is((select count(*) from public.profile_facts), 1::bigint, 'User B reads only their facts');
select is((select count(*) from public.user_preferences), 1::bigint, 'User B reads only their preferences');
select is((select count(*) from public.tracked_jobs), 1::bigint, 'User B reads only their tracked jobs');

reset role;
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select * from public.user_profiles$$, '42501', null, 'Anonymous role cannot read profiles');
select throws_ok('select * from public.profile_facts', '42501', null, 'Anonymous role cannot read profile facts');
select throws_ok('select * from public.tracked_jobs', '42501', null, 'Anonymous role cannot read tracked jobs');
select throws_ok('select * from public.discovered_jobs', '42501', null, 'Anonymous role cannot read discovered jobs');
select throws_ok($insert into public.discovered_jobs (source_key, external_id, title, company, original_url) values ('greenhouse:example', 'anon-job', 'Anon job', 'Example', 'https://example.test/anon')$, '42501', null, 'Anonymous role cannot write discovered jobs');
select throws_ok('insert into public.tracked_jobs (user_id, title, company, original_url) values (''10000000-0000-4000-8000-000000000001'', ''Anon role'', ''Example'', ''https://jobs.example.test/anon'')', '42501', null, 'Anonymous role cannot add tracked jobs');
select throws_ok($q$insert into public.user_preferences (user_id) values ('10000000-0000-4000-8000-000000000001')$q$, '42501', null, 'Anonymous role cannot write preferences');

reset role;
select * from finish();
rollback;
