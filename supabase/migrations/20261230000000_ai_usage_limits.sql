-- Daily limits for the edge functions that cost money. Uses are recorded per
-- user, but the limit is shared by everyone, so opening extra accounts does not
-- buy extra uses.
create table public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  day date not null default current_date,
  uses integer not null default 0,
  primary key (user_id, kind, day)
);

-- No policies: only the function below can read or write it.
alter table public.ai_usage enable row level security;

create or replace function public.consume_ai_quota(p_kind text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  daily_limit integer := case p_kind
    when 'form_check' then 20
    when 'photo_scan' then 30
    when 'video_fetch' then 30
  end;
begin
  if auth.uid() is null or daily_limit is null then
    return false;
  end if;

  -- One caller at a time per kind, so simultaneous requests cannot overshoot.
  perform pg_advisory_xact_lock(hashtext('consume_ai_quota:' || p_kind));

  if (
    select coalesce(sum(uses), 0) from public.ai_usage
    where kind = p_kind and day = current_date
  ) >= daily_limit then
    return false;
  end if;

  insert into public.ai_usage as u (user_id, kind, uses)
  values (auth.uid(), p_kind, 1)
  on conflict (user_id, kind, day) do update
  set uses = u.uses + 1;

  return true;
end;
$$;

revoke execute on function public.consume_ai_quota(text) from public, anon;
grant execute on function public.consume_ai_quota(text) to authenticated;
