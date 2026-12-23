begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('a1000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'contacts-a@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('b2000000-0000-4000-8000-0000000000b2', 'authenticated', 'authenticated', 'contacts-b@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

insert into public.tracked_jobs (id, user_id, title, company, original_url)
values
  ('a1000000-0000-4000-8000-0000000001a1', 'a1000000-0000-4000-8000-0000000000a1', 'A role', 'A company', 'https://contacts.example.test/a'),
  ('b2000000-0000-4000-8000-0000000001b2', 'b2000000-0000-4000-8000-0000000000b2', 'B role', 'B company', 'https://contacts.example.test/b');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-0000000000a1', true);
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);

-- Owner can add a contact to their own job.
select lives_ok(
  $$insert into public.job_contacts (user_id, tracked_job_id, email, source_excerpt)
    values ('a1000000-0000-4000-8000-0000000000a1', 'a1000000-0000-4000-8000-0000000001a1',
            'hr@company-a.example.test', 'Apply to hr@company-a.example.test')$$,
  'Owner can add a contact to their own tracked job'
);

select is(
  (select status from public.job_contacts where email = 'hr@company-a.example.test'),
  'selected',
  'New contact defaults to selected status'
);

-- Owner can confirm it.
select lives_ok(
  $$update public.job_contacts set status = 'confirmed'
    where email = 'hr@company-a.example.test'$$,
  'Owner can confirm a contact'
);

-- Invalid status is rejected.
select throws_ok(
  $$update public.job_contacts set status = 'spammed'
    where email = 'hr@company-a.example.test'$$,
  '23514', null, 'Invalid status value is rejected'
);

-- Duplicate (same user, job, case-insensitive email) is rejected.
select throws_ok(
  $$insert into public.job_contacts (user_id, tracked_job_id, email)
    values ('a1000000-0000-4000-8000-0000000000a1', 'a1000000-0000-4000-8000-0000000001a1', 'HR@company-a.example.test')$$,
  '23505', null, 'Duplicate contact for the same job is rejected (case-insensitive)'
);

-- Cannot attach a contact to another user's job (RLS with check + ownership).
select throws_ok(
  $$insert into public.job_contacts (user_id, tracked_job_id, email)
    values ('a1000000-0000-4000-8000-0000000000a1', 'b2000000-0000-4000-8000-0000000001b2', 'x@company-b.example.test')$$,
  '42501', null, 'Cannot attach a contact to another user''s job'
);

-- Email length constraint.
select throws_ok(
  $$insert into public.job_contacts (user_id, tracked_job_id, email)
    values ('a1000000-0000-4000-8000-0000000000a1', 'a1000000-0000-4000-8000-0000000001a1', 'x')$$,
  '23514', null, 'Too-short email is rejected'
);

-- User B cannot see User A's contacts.
select set_config('request.jwt.claim.sub', 'b2000000-0000-4000-8000-0000000000b2', true);
select set_config('request.jwt.claims', '{"sub":"b2000000-0000-4000-8000-0000000000b2","role":"authenticated"}', true);
select is(
  (select count(*) from public.job_contacts)::bigint,
  0::bigint,
  'User B cannot read User A contacts'
);

-- User B cannot delete User A's contact (row invisible under RLS → no-op).
select lives_ok(
  $$delete from public.job_contacts where email = 'hr@company-a.example.test'$$,
  'User B delete is scoped away (no error, no effect)'
);

-- Confirm it still exists for User A.
select set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-0000000000a1', true);
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
select is(
  (select count(*) from public.job_contacts where email = 'hr@company-a.example.test')::bigint,
  1::bigint,
  'User A contact survived User B delete attempt'
);

-- Deleting the tracked job cascades to its contacts.
select lives_ok(
  $$delete from public.tracked_jobs where id = 'a1000000-0000-4000-8000-0000000001a1'$$,
  'Owner can delete their tracked job'
);
select is(
  (select count(*) from public.job_contacts where tracked_job_id = 'a1000000-0000-4000-8000-0000000001a1')::bigint,
  0::bigint,
  'Contacts cascade-delete with their tracked job'
);

-- Anonymous role cannot read or write.
reset role;
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  $$insert into public.job_contacts (user_id, tracked_job_id, email)
    values ('a1000000-0000-4000-8000-0000000000a1', 'b2000000-0000-4000-8000-0000000001b2', 'anon@example.test')$$,
  '42501', null, 'Anonymous role cannot insert contacts'
);

reset role;
select * from finish();
rollback;
