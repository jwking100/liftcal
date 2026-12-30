-- recompute_personal_record() is SECURITY DEFINER and takes any user id, so it
-- must not be callable through the API. The workout_history trigger still works:
-- it calls it from check_personal_record(), which runs as the function owner.
--
-- The app used to call it after switching off a manual override. That now
-- happens here instead, in the same transaction as the change.
create or replace function public.recompute_after_override_cleared()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.recompute_personal_record(new.user_id, new.exercise);
  return null;
end;
$$;

create trigger personal_records_override_cleared
  after update on public.personal_records
  for each row
  when (old.manual_override and not new.manual_override)
  execute function public.recompute_after_override_cleared();

-- Supabase grants EXECUTE to each API role directly as well as through PUBLIC,
-- so all of them have to be named.
revoke execute on function public.recompute_after_override_cleared() from public, anon, authenticated;
revoke execute on function public.recompute_personal_record(uuid, text) from public, anon, authenticated;
