-- T-29: preserve original job links while deduplicating on a stable URL identity.
-- Tracking parameters and fragments are ignored; path case is significant.

alter table public.tracked_jobs
  add column if not exists normalized_url text;

create or replace function public.normalize_tracked_job_url(input_url text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_clean_url text;
  v_base_url text;
  v_query text;
  v_query_pos integer;
  v_authority_parts text[];
  v_parameter text;
  v_parameter_key text;
  v_kept_parameters text[] := array[]::text[];
begin
  v_clean_url := split_part(trim(input_url), '#', 1);
  v_query_pos := strpos(v_clean_url, '?');

  if v_query_pos > 0 then
    v_base_url := left(v_clean_url, v_query_pos - 1);
    v_query := substr(v_clean_url, v_query_pos + 1);
  else
    v_base_url := v_clean_url;
    v_query := '';
  end if;

  -- Scheme and host are case-insensitive; preserve the path and its case.
  v_authority_parts := regexp_match(v_base_url, '^(https?://)([^/?#]+)(.*)$', 'i');
  if v_authority_parts is not null then
    v_base_url :=
      lower(v_authority_parts[1]) ||
      lower(v_authority_parts[2]) ||
      v_authority_parts[3];
  end if;

  if v_query_pos > 0 then
    foreach v_parameter in array string_to_array(v_query, '&')
    loop
      if v_parameter = '' then
        continue;
      end if;

      v_parameter_key := lower(split_part(v_parameter, '=', 1));
      if left(v_parameter_key, 4) = 'utm_'
        or v_parameter_key = any(array[
          'gh_src',
          'lever-source',
          'lever_source',
          'source',
          'ref',
          'referrer',
          'fbclid',
          'gclid',
          'mc_cid',
          'mc_eid'
        ]) then
        continue;
      end if;

      v_kept_parameters := array_append(v_kept_parameters, v_parameter);
    end loop;
  end if;

  if cardinality(v_kept_parameters) > 0 then
    return v_base_url || '?' || array_to_string(v_kept_parameters, '&');
  end if;

  return v_base_url;
end;
$$;

create or replace function public.set_tracked_job_normalized_url()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.normalized_url := public.normalize_tracked_job_url(new.original_url);
  return new;
end;
$$;

drop trigger if exists tracked_jobs_normalize_url on public.tracked_jobs;
create trigger tracked_jobs_normalize_url
before insert or update of original_url on public.tracked_jobs
for each row execute function public.set_tracked_job_normalized_url();

revoke all on function public.normalize_tracked_job_url(text) from public, anon, authenticated;
revoke all on function public.set_tracked_job_normalized_url() from public, anon, authenticated;

-- Backfill without touching updated_at or rewriting the original employer URL.
update public.tracked_jobs
set normalized_url = public.normalize_tracked_job_url(original_url);

-- Existing records are never deleted. If historic tracking variants collapse to
-- the same identity, retain one indexed identity and leave the other records intact.
with ranked as (
  select
    id,
    row_number() over (
      partition by user_id, normalized_url
      order by created_at, id
    ) as duplicate_rank
  from public.tracked_jobs
  where normalized_url is not null
)
update public.tracked_jobs as tracked
set normalized_url = null
from ranked
where tracked.id = ranked.id
  and ranked.duplicate_rank > 1;

drop index if exists public.tracked_jobs_user_url_uidx;
create unique index tracked_jobs_user_normalized_url_uidx
  on public.tracked_jobs (user_id, normalized_url)
  where normalized_url is not null;
