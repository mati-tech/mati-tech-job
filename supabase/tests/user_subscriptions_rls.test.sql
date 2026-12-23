begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('a1000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'sub-a@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('b2000000-0000-4000-8000-0000000000b2', 'authenticated', 'authenticated', 'sub-b@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

-- Seed subscriptions with the service role (as the Stripe webhook would).
insert into public.user_subscriptions (user_id, plan, status, current_period_end)
values
  ('a1000000-0000-4000-8000-0000000000a1', 'pro', 'active', now() + interval '30 days'),
  ('b2000000-0000-4000-8000-0000000000b2', 'free', 'inactive', null);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-0000000000a1', true);
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);

-- Owner can read their own subscription.
select is(
  (select plan from public.user_subscriptions where user_id = 'a1000000-0000-4000-8000-0000000000a1'),
  'pro',
  'Owner can read their own subscription row'
);

-- Owner cannot see another user's subscription.
select is(
  (select count(*)::int from public.user_subscriptions
    where user_id = 'b2000000-0000-4000-8000-0000000000b2'),
  0,
  'Owner cannot read another user''s subscription row'
);

-- Clients cannot insert subscriptions (no grant; writes are service-role only).
select throws_ok(
  $$insert into public.user_subscriptions (user_id, plan, status)
    values ('a1000000-0000-4000-8000-0000000000a1', 'pro', 'active')$$,
  '42501', null, 'Client insert into user_subscriptions is denied'
);

-- Clients cannot update subscriptions (cannot self-upgrade).
select throws_ok(
  $$update public.user_subscriptions set plan = 'pro', status = 'active'
    where user_id = 'a1000000-0000-4000-8000-0000000000a1'$$,
  '42501', null, 'Client update of user_subscriptions is denied'
);

-- Clients cannot delete subscriptions.
select throws_ok(
  $$delete from public.user_subscriptions
    where user_id = 'a1000000-0000-4000-8000-0000000000a1'$$,
  '42501', null, 'Client delete of user_subscriptions is denied'
);

-- Invalid plan value is rejected by the check constraint (verified as service role).
set local role postgres;
select throws_ok(
  $$update public.user_subscriptions set plan = 'enterprise'
    where user_id = 'b2000000-0000-4000-8000-0000000000b2'$$,
  '23514', null, 'Invalid plan value is rejected'
);

-- Invalid status value is rejected by the check constraint.
select throws_ok(
  $$update public.user_subscriptions set status = 'paused'
    where user_id = 'b2000000-0000-4000-8000-0000000000b2'$$,
  '23514', null, 'Invalid status value is rejected'
);

select * from finish();
rollback;
