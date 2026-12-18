begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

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


insert into public.job_sources(id,provider,board_token,region,company_name,permission_status,permission_basis,terms_url,is_enabled) values('30000000-0000-4000-8000-000000000003','greenhouse','example-board','global','Example Co','approved','Written permission for public listing syndication','https://example.com/terms',true);
insert into public.jobs(source_id,source_job_id,company_name,title,canonical_url,status) values('30000000-0000-4000-8000-000000000003','open-1','Example Co','Backend Engineer','https://jobs.example.com/open-1','open'),('30000000-0000-4000-8000-000000000003','closed-1','Example Co','Old Engineer','https://jobs.example.com/closed-1','closed');
select ok((select relrowsecurity from pg_class where oid='public.job_sources'::regclass),'job_sources has RLS enabled');
select ok((select relrowsecurity from pg_class where oid='public.jobs'::regclass),'jobs has RLS enabled');
select throws_ok($q$insert into public.job_sources(provider,board_token,company_name,permission_status,is_enabled) values('greenhouse','pending-board','Pending Co','pending',true)$q$,'23514',null,'A pending source cannot be enabled');
select throws_ok($q$insert into public.job_sources(provider,board_token,company_name,permission_status,is_enabled) values('lever','no-evidence','No Evidence Co','approved',false)$q$,'23514',null,'An approved source requires permission evidence and HTTPS terms');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is((select count(*) from public.user_profiles), 1::bigint, 'User A reads only their profile');
select is((select count(*) from public.profile_facts), 1::bigint, 'User A reads only their facts');
select is((select count(*) from public.user_preferences), 1::bigint, 'User A reads only their preferences');
select is((select count(*) from public.jobs), 1::bigint, 'Authenticated users can read open shared jobs only');
select throws_ok($q$select * from public.job_sources$q$,'42501',null,'Authenticated clients cannot read source configuration');
select throws_ok($q$insert into public.jobs(source_id,source_job_id,company_name,title,canonical_url) values('30000000-0000-4000-8000-000000000003','browser-write','X','X','https://example.com/x')$q$,'42501',null,'Authenticated clients cannot write shared jobs');

select lives_ok($$update public.user_profiles set headline = 'Backend developer' where id = auth.uid()$$, 'User A can update their own profile');
select is((select headline from public.user_profiles where id = auth.uid()), 'Backend developer', 'User A profile update is persisted');
select is((select count(*) from public.user_profiles where id = '20000000-0000-4000-8000-000000000002'), 0::bigint, 'User A cannot see User B profile');

select lives_ok($$insert into public.profile_facts (user_id, fact_key, fact_value) values (auth.uid(), 'experience', '{"years":3}')$$, 'User A can insert own fact');
select throws_ok($$insert into public.profile_facts (user_id, fact_key, fact_value) values ('20000000-0000-4000-8000-000000000002', 'secret', '{"x":1}')$$, '42501', null, 'User A cannot insert a fact for User B');
select is((select count(*) from public.profile_facts where user_id = '20000000-0000-4000-8000-000000000002' and fact_key = 'skill'), 0::bigint, 'User A cannot read User B facts');
select is((select count(*) from public.profile_facts where user_id = '20000000-0000-4000-8000-000000000002' and fact_key = 'skill'), 0::bigint, 'User A cannot delete User B facts');
select throws_ok($$insert into public.profile_facts (user_id, fact_key, fact_value, verification_status) values (auth.uid(), 'claim', '{}', 'verified')$$, '42501', null, 'Client cannot insert a self-verified fact');
select throws_ok($$update public.profile_facts set verification_status = 'verified' where user_id = auth.uid()$$, '42501', null, 'Client cannot update verification status');

select lives_ok($$update public.user_preferences set target_roles = array['Platform Engineer'] where user_id = auth.uid()$$, 'User A can update own preferences');
select is((select target_roles[1] from public.user_preferences where user_id = auth.uid()), 'Platform Engineer', 'User A preference update is persisted');
select is((select count(*) from public.user_preferences where user_id = '20000000-0000-4000-8000-000000000002'), 0::bigint, 'User A cannot see User B preferences');
select throws_ok($$update public.user_preferences set work_modes = array['anywhere'] where user_id = auth.uid()$$, '23514', null, 'Invalid work mode is rejected');

select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"20000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is((select count(*) from public.user_profiles), 1::bigint, 'User B reads only their profile');
select is((select count(*) from public.profile_facts), 1::bigint, 'User B reads only their facts');
select is((select count(*) from public.user_preferences), 1::bigint, 'User B reads only their preferences');

reset role;
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select * from public.user_profiles$$, '42501', null, 'Anonymous role cannot read profiles');
select throws_ok($q$select * from public.profile_facts$q$, '42501', null, 'Anonymous role cannot read profile facts');
select throws_ok($q$select * from public.jobs$q$,'42501',null,'Anonymous role cannot read the job catalogue');
select throws_ok($$insert into public.user_preferences (user_id) values ('10000000-0000-4000-8000-000000000001')$$, '42501', null, 'Anonymous role cannot write preferences');

reset role;
select * from finish();
rollback;
