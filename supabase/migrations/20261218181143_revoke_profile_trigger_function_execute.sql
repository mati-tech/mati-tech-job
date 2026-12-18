-- Trigger-only functions must not be callable through PostgREST RPC.
revoke all on function public.handle_new_user_profile() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
