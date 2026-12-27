-- T-69: first-party, privacy-friendly product analytics.
--
-- Cookieless and PII-free by design. We store NO IP address, NO user agent,
-- NO user id, and NO full URLs or query strings. Each row carries only:
--   * an anonymous, client-generated visitor id (random, localStorage) so we
--     can count unique visitors — it identifies nobody and is not linked to the
--     account;
--   * the event name (from a fixed allowlist, enforced in the collect route);
--   * the page path (query string and hash stripped before it ever arrives);
--   * the referrer HOST only (never the full referring URL);
--   * whether the visitor was signed in (derived server-side, a plain boolean).
--
-- Written exclusively by the server collect route using the service role, and
-- read only by the admin dashboard (also service role). The browser is granted
-- no insert or select on this table, so clients cannot read or forge analytics.

create table public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null check (event_name ~ '^[a-z][a-z0-9_]{0,39}$'),
  path text check (path is null or length(path) <= 255),
  visitor_id text check (visitor_id is null or length(visitor_id) <= 64),
  referrer_host text check (referrer_host is null or length(referrer_host) <= 255),
  authenticated boolean not null default false,
  created_at timestamptz not null default now()
);

-- Time-range scans (dashboard windows) and per-event rollups.
create index analytics_events_created_at_idx on public.analytics_events (created_at);
create index analytics_events_event_created_idx on public.analytics_events (event_name, created_at);
-- Unique-visitor counting within a window.
create index analytics_events_visitor_idx
  on public.analytics_events (visitor_id)
  where visitor_id is not null;

alter table public.analytics_events enable row level security;

-- No client grants whatsoever: all writes and reads go through trusted server
-- code using the service role (which bypasses RLS). With RLS enabled and no
-- policies, anon/authenticated are denied by default; this revoke makes that
-- explicit and also removes any default table privileges.
revoke all on public.analytics_events from anon, authenticated;
