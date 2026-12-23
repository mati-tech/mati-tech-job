-- T-51: subscription state for Free/Pro monetization.
--
-- One row per Auth user records which paid plan they are on and the billing
-- status behind it. The row is written only by trusted server code (the Stripe
-- webhook, using the service role) — never by the browser client — so there are
-- no client insert/update/delete grants. Clients may read their own row so the
-- UI can reflect the plan.
--
-- Default-safe by design: a user with NO row is treated as Free by the
-- application layer, so the product works correctly before billing is live and
-- for anyone who never subscribes. The `plan` here is the billed plan; the
-- *effective* entitlement (plan + an active status + an unexpired period) is
-- resolved in application code (see apps/web/src/lib/subscription.ts).
--
-- Scope and safety:
--   * `user_id` is the primary key and cascades on user deletion, so billing
--     state is removed with the account (consistent with GDPR deletion).
--   * No payment card data is ever stored here — only opaque Stripe identifiers.

create table public.user_subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  status text not null default 'inactive'
    check (status in ('inactive', 'trialing', 'active', 'past_due', 'canceled')),
  stripe_customer_id text check (stripe_customer_id is null or length(stripe_customer_id) <= 255),
  stripe_subscription_id text
    check (stripe_subscription_id is null or length(stripe_subscription_id) <= 255),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Look up a subscription by its Stripe customer quickly from webhook handling.
create index user_subscriptions_stripe_customer_idx
  on public.user_subscriptions (stripe_customer_id)
  where stripe_customer_id is not null;

drop trigger if exists user_subscriptions_set_updated_at on public.user_subscriptions;
create trigger user_subscriptions_set_updated_at
before update on public.user_subscriptions
for each row execute function public.set_updated_at();

alter table public.user_subscriptions enable row level security;

-- Clients may read only their own subscription. All writes are performed by
-- the Stripe webhook with the service role, which bypasses RLS.
create policy "Users can read their own subscription"
  on public.user_subscriptions for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.user_subscriptions from anon, authenticated;
grant select on public.user_subscriptions to authenticated;
