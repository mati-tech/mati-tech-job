begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('50000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'events-a@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('60000000-0000-4000-8000-000000000006', 'authenticated', 'authenticated', 'events-b@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

insert into public.tracked_jobs (
  id, user_id, title, company, original_url, status
) values
  ('50000000-0000-4000-8000-000000000015', '50000000-0000-4000-8000-000000000005', 'A role', 'A company', 'https://a.example.test/job', 'saved'),
  ('60000000-0000-4000-8000-000000000016', '60000000-0000-4000-8000-000000000006', 'B role', 'B company', 'https://b.example.test/job', 'saved'),
  ('60000000-0000-4000-8000-000000000017', '60000000-0000-4000-8000-000000000006', 'B applied role', 'B company', 'https://b.example.test/applied', 'applied');

select is(
  (select relrowsecurity from pg_class where oid = 'public.tracked_job_events'::regclass),
  true,
  'Status events have row-level security enabled'
);
select is((select count(*) from public.tracked_job_events), 3::bigint, 'Initial tracker status is recorded for existing/new jobs');

set local role authenticated;
select set_config('request.jwt.claim.sub', '50000000-0000-4000-8000-000000000005', true);
select set_config('request.jwt.claims', '{"sub":"50000000-0000-4000-8000-000000000005","role":"authenticated"}', true);

select is((select count(*) from public.tracked_job_events), 1::bigint, 'User A sees only their own status events');
select is((select count(*) from public.tracked_job_events where user_id = '60000000-0000-4000-8000-000000000006'), 0::bigint, 'User A cannot read User B events');
select lives_ok(
  $$update public.tracked_jobs set status = 'applied' where id = '50000000-0000-4000-8000-000000000015'$$,
  'User A can change their job status'
);
select is(
  (select count(*) from public.tracked_job_events where tracked_job_id = '50000000-0000-4000-8000-000000000015'),
  2::bigint,
  'A status change appends one new event'
);
select ok(
  (select applied_at is not null from public.tracked_jobs where id = '50000000-0000-4000-8000-000000000015'),
  'First transition to applied sets applied_at'
);
select set_config(
  'test.first_applied_at',
  (select applied_at::text from public.tracked_jobs where id = '50000000-0000-4000-8000-000000000015'),
  true
);
select lives_ok(
  $$update public.tracked_jobs set status = 'interviewing' where id = '50000000-0000-4000-8000-000000000015'$$,
  'User A can move to interviewing'
);
select lives_ok(
  $$update public.tracked_jobs set status = 'applied' where id = '50000000-0000-4000-8000-000000000015'$$,
  'User A can move back to applied'
);
select is(
  (select applied_at::text from public.tracked_jobs where id = '50000000-0000-4000-8000-000000000015'),
  current_setting('test.first_applied_at'),
  'applied_at is not overwritten by later status changes'
);
select is(
  (select count(*) from public.tracked_job_events where tracked_job_id = '50000000-0000-4000-8000-000000000015'),
  4::bigint,
  'Every status transition is retained in the timeline'
);
select throws_ok(
  $$insert into public.tracked_job_events (tracked_job_id, user_id, to_status)
    values ('50000000-0000-4000-8000-000000000015', auth.uid(), 'offer')$$,
  '42501', null, 'Browser role cannot forge status events'
);
select throws_ok(
  $$update public.tracked_job_events set to_status = 'offer' where tracked_job_id = '50000000-0000-4000-8000-000000000015'$$,
  '42501', null, 'Browser role cannot edit status events'
);
select throws_ok(
  $$delete from public.tracked_job_events where tracked_job_id = '50000000-0000-4000-8000-000000000015'$$,
  '42501', null, 'Browser role cannot delete status events'
);

select set_config('request.jwt.claim.sub', '60000000-0000-4000-8000-000000000006', true);
select set_config('request.jwt.claims', '{"sub":"60000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
select is((select count(*) from public.tracked_job_events), 2::bigint, 'User B sees only their own status events');
select ok((select applied_at is not null from public.tracked_jobs where id = '60000000-0000-4000-8000-000000000017'), 'Initial applied status sets applied_at');
select is((select count(*) from public.tracked_job_events where user_id = '50000000-0000-4000-8000-000000000005'), 0::bigint, 'User B cannot read User A events');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($q$select * from public.tracked_job_events$q$, '42501', null, 'Anonymous users cannot read status events');
select throws_ok(
  $q$insert into public.tracked_job_events (tracked_job_id, user_id, to_status)
    values ('50000000-0000-4000-8000-000000000015', '50000000-0000-4000-8000-000000000005', 'offer')$q$,
  '42501', null, 'Anonymous users cannot insert status events'
);

reset role;
select * from finish();
rollback;
