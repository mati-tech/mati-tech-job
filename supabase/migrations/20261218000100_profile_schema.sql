-- P3: user-owned profile facts and preferences.
-- Apply with the Supabase migration runner after selecting the intended project.
-- No project/database is modified by committing this migration.

create table if not exists public.user_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  headline text,
  summary text,
  country_code text check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  timezone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profile_facts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  fact_key text not null check (length(trim(fact_key)) between 1 and 100),
  fact_value jsonb not null,
  evidence_source text,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'self_reported', 'verified', 'needs_review')),
  verified_at timestamptz,
  last_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profile_facts_user_id_idx
  on public.profile_facts (user_id);
create index if not exists profile_facts_user_key_idx
  on public.profile_facts (user_id, fact_key);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  target_roles text[] not null default '{}',
  preferred_countries text[] not null default '{}',
  work_modes text[] not null default '{}'
    check (work_modes <@ array['remote', 'hybrid', 'onsite']::text[]),
  seniority_levels text[] not null default '{}',
  employment_types text[] not null default '{}',
  preferred_languages text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists user_profiles_set_updated_at on public.user_profiles;
create trigger user_profiles_set_updated_at
before update on public.user_profiles
for each row execute function public.set_updated_at();

drop trigger if exists profile_facts_set_updated_at on public.profile_facts;
create trigger profile_facts_set_updated_at
before update on public.profile_facts
for each row execute function public.set_updated_at();

drop trigger if exists user_preferences_set_updated_at on public.user_preferences;
create trigger user_preferences_set_updated_at
before update on public.user_preferences
for each row execute function public.set_updated_at();

-- Create a minimal profile at signup; only the display name is copied from
-- optional user metadata. Career and eligibility facts are never inferred.
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_profiles (id, display_name)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function public.handle_new_user_profile();

-- Backfill accounts that existed before this migration was applied.
insert into public.user_profiles (id, display_name)
select id, nullif(trim(raw_user_meta_data ->> 'display_name'), '')
from auth.users
on conflict (id) do nothing;

alter table public.user_profiles enable row level security;
alter table public.profile_facts enable row level security;
alter table public.user_preferences enable row level security;

drop policy if exists "Users can read their own profile" on public.user_profiles;
create policy "Users can read their own profile"
  on public.user_profiles for select to authenticated
  using ((select auth.uid()) = id);
drop policy if exists "Users can create their own profile" on public.user_profiles;
create policy "Users can create their own profile"
  on public.user_profiles for insert to authenticated
  with check ((select auth.uid()) = id);
drop policy if exists "Users can update their own profile" on public.user_profiles;
create policy "Users can update their own profile"
  on public.user_profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
drop policy if exists "Users can delete their own profile" on public.user_profiles;
create policy "Users can delete their own profile"
  on public.user_profiles for delete to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can read their own profile facts" on public.profile_facts;
create policy "Users can read their own profile facts"
  on public.profile_facts for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can add their own profile facts" on public.profile_facts;
create policy "Users can add their own profile facts"
  on public.profile_facts for insert to authenticated
  with check ((select auth.uid()) = user_id and verification_status = 'unverified');
drop policy if exists "Users can update their own unverified facts" on public.profile_facts;
create policy "Users can update their own unverified facts"
  on public.profile_facts for update to authenticated
  using ((select auth.uid()) = user_id and verification_status <> 'verified')
  with check ((select auth.uid()) = user_id and verification_status <> 'verified');
drop policy if exists "Users can delete their own profile facts" on public.profile_facts;
create policy "Users can delete their own profile facts"
  on public.profile_facts for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can read their own preferences" on public.user_preferences;
create policy "Users can read their own preferences"
  on public.user_preferences for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can create their own preferences" on public.user_preferences;
create policy "Users can create their own preferences"
  on public.user_preferences for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update their own preferences" on public.user_preferences;
create policy "Users can update their own preferences"
  on public.user_preferences for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete their own preferences" on public.user_preferences;
create policy "Users can delete their own preferences"
  on public.user_preferences for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.user_profiles, public.profile_facts, public.user_preferences from anon, authenticated;
grant select, delete on public.user_profiles to authenticated;
grant insert (id, display_name, headline, summary, country_code, timezone)
  on public.user_profiles to authenticated;
grant update (display_name, headline, summary, country_code, timezone)
  on public.user_profiles to authenticated;

grant select, delete on public.profile_facts to authenticated;
grant insert (user_id, fact_key, fact_value, evidence_source)
  on public.profile_facts to authenticated;
grant update (fact_key, fact_value, evidence_source, last_confirmed_at)
  on public.profile_facts to authenticated;

grant select, delete on public.user_preferences to authenticated;
grant insert (user_id, target_roles, preferred_countries, work_modes, seniority_levels, employment_types, preferred_languages)
  on public.user_preferences to authenticated;
grant update (target_roles, preferred_countries, work_modes, seniority_levels, employment_types, preferred_languages)
  on public.user_preferences to authenticated;

-- Supabase service role remains subject to its privileged bypass-RLS semantics;
-- use it only in trusted server-side code, never in the browser.
