-- The earlier REVOKE ... FROM PUBLIC (in 20260715000000_fix_pr_trigger_and_security.sql)
-- didn't close the gap: Supabase grants EXECUTE to anon/authenticated/service_role
-- directly on function creation, not inherited via the PUBLIC pseudo-role, so anon
-- still had explicit EXECUTE on has_role() after that migration ran.
revoke execute on function public.has_role(uuid, public.app_role) from anon;

-- authenticated keeps EXECUTE: RLS policies evaluate has_role(auth.uid(), ...)
-- as the querying (authenticated) role, so this grant must stay.
grant execute on function public.has_role(uuid, public.app_role) to authenticated;
