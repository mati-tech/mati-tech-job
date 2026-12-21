begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('30000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'url-a@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('40000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'url-b@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.tracked_jobs (user_id, title, company, original_url)
    values (auth.uid(), 'Case-sensitive path', 'Example', 'https://EXAMPLE.test/jobs/CaseSensitive?utm_source=newsletter&gh_src=abc&ref=homepage&lang=en#details')$$,
  'Tracking parameters and fragments are excluded from URL identity'
);
select is(
  (select normalized_url from public.tracked_jobs where title = 'Case-sensitive path'),
  'https://example.test/jobs/CaseSensitive?lang=en',
  'Scheme and host are lowercased while path case and meaningful query parameters are preserved'
);

select is(
  (select original_url from public.tracked_jobs where title = 'Case-sensitive path'),
  'https://EXAMPLE.test/jobs/CaseSensitive?utm_source=newsletter&gh_src=abc&ref=homepage&lang=en#details',
  'The original employer URL is preserved unchanged'
);

select lives_ok(
  $$insert into public.tracked_jobs (user_id, title, company, original_url)
    values (auth.uid(), 'Different path case', 'Example', 'https://example.test/jobs/casesensitive?lang=en')$$,
  'A path differing only by case remains a distinct job URL'
);

select throws_ok(
  $$insert into public.tracked_jobs (user_id, title, company, original_url)
    values (auth.uid(), 'Tracking duplicate', 'Example', 'https://example.test/jobs/CaseSensitive?lang=en&utm_campaign=spring&source=careers')$$,
  '23505',
  null,
  'A URL differing only by tracking parameters is rejected as a duplicate'
);

select lives_ok(
  $$update public.tracked_jobs
    set original_url = 'https://example.test/jobs/casesensitive?source=careers&lang=en'
    where title = 'Different path case'$$,
  'Updating the original URL recomputes its normalized identity'
);

select is(
  (select normalized_url from public.tracked_jobs where title = 'Different path case'),
  'https://example.test/jobs/casesensitive?lang=en',
  'URL identity is recalculated consistently on update'
);

select set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000004', true);
select set_config('request.jwt.claims', '{"sub":"40000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.tracked_jobs (user_id, title, company, original_url)
    values (auth.uid(), 'Same URL for another user', 'Example', 'https://example.test/jobs/CaseSensitive?utm_medium=email&lang=en')$$,
  'URL uniqueness remains scoped to each user'
);

select * from finish();
rollback;
