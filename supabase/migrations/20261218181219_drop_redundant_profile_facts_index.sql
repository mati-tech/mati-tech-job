-- The composite (user_id, fact_key) index already supports user_id lookups.
drop index if exists public.profile_facts_user_id_idx;
