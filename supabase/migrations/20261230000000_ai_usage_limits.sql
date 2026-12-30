-- Per-user daily limits for the edge functions that cost money.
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
  used integer;
begin
  if auth.uid() is null or daily_limit is null then
    return false;
  end if;

  insert into public.ai_usage as u (user_id, kind, uses)
  values (auth.uid(), p_kind, 1)
  on conflict (user_id, kind, day) do update
  set uses = u.uses + 1
  where u.uses < daily_limit
  returning uses into used;

  return used is not null;
end;
$$;

revoke execute on function public.consume_ai_quota(text) from public, anon;
grant execute on function public.consume_ai_quota(text) to authenticated;
