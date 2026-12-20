begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('71000000-0000-4000-8000-000000000071', 'authenticated', 'authenticated', 'followup-a@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('72000000-0000-4000-8000-000000000072', 'authenticated', 'authenticated', 'followup-b@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

insert into public.tracked_jobs (id, user_id, title, company, original_url)
values
  ('71000000-0000-4000-8000-000000000171', '71000000-0000-4000-8000-000000000071', 'A role', 'A company', 'https://followup.example.test/a'),
  ('72000000-0000-4000-8000-000000000172', '72000000-0000-4000-8000-000000000072', 'B role', 'B company', 'https://followup.example.test/b');

set local role authenticated;
select set_config('request.jwt.claim.sub', '71000000-0000-4000-8000-000000000071', true);
select set_config('request.jwt.claims', '{"sub":"71000000-0000-4000-8000-000000000071","role":"authenticated"}', true);

select lives_ok(
  $$update public.tracked_jobs
    set next_action = 'Send a concise follow-up email', follow_up_on = '2026-12-28'
    where id = '71000000-0000-4000-8000-000000000171'$$,
  'Owner can save a next action and follow-up date'
);
select is(
  (select next_action from public.tracked_jobs where id = '71000000-0000-4000-8000-000000000171'),
  'Send a concise follow-up email',
  'Next action is persisted'
);
select is(
  (select follow_up_on::text from public.tracked_jobs where id = '71000000-0000-4000-8000-000000000171'),
  '2026-12-28',
  'Follow-up date is persisted'
);
select throws_ok(
  $$update public.tracked_jobs set next_action = repeat('x', 301)
    where id = '71000000-0000-4000-8000-000000000171'$$,
  '23514', null, 'Next action length is constrained'
);
select throws_ok(
  $$update public.tracked_jobs set next_action = null, follow_up_on = '2026-12-29'
    where id = '71000000-0000-4000-8000-000000000171'$$,
  '23514', null, 'A follow-up date requires a next action'
);
select lives_ok(
  $$update public.tracked_jobs set next_action = 'Review interview feedback', follow_up_on = null
    where id = '71000000-0000-4000-8000-000000000172'$$,
  'Owner-scoped update does not modify another user row'
);
select is(
  (select next_action from public.tracked_jobs where id = '72000000-0000-4000-8000-000000000172'),
  null,
  'User A cannot read or change User B follow-up data'
);
select set_config('request.jwt.claim.sub', '72000000-0000-4000-8000-000000000072', true);
select set_config('request.jwt.claims', '{"sub":"72000000-0000-4000-8000-000000000072","role":"authenticated"}', true);
select is((select count(*) from public.tracked_jobs where next_action is not null), 0::bigint, 'User B cannot see User A follow-up data');

reset role;
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  $$update public.tracked_jobs set next_action = 'unauthorized' where id = '71000000-0000-4000-8000-000000000171'$$,
  '42501', null, 'Anonymous role cannot update follow-up data'
);

reset role;
select * from finish();
rollback;
