create table if not exists public.menu_admin_login_attempts (
  fingerprint text primary key check (fingerprint ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null default now(),
  attempts integer not null default 0
);

alter table public.menu_admin_login_attempts enable row level security;
revoke all on public.menu_admin_login_attempts from public, anon, authenticated;
grant select, insert, update, delete on public.menu_admin_login_attempts to service_role;

create or replace function public.consume_menu_admin_login_attempt(p_fingerprint text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_attempts integer;
begin
  if p_fingerprint !~ '^[0-9a-f]{64}$' then
    return false;
  end if;

  insert into public.menu_admin_login_attempts as attempt_row (fingerprint, window_started_at, attempts)
  values (p_fingerprint, now(), 1)
  on conflict (fingerprint) do update
  set
    attempts = case
      when attempt_row.window_started_at <= now() - interval '15 minutes' then 1
      else attempt_row.attempts + 1
    end,
    window_started_at = case
      when attempt_row.window_started_at <= now() - interval '15 minutes' then now()
      else attempt_row.window_started_at
    end
  returning attempts into current_attempts;

  delete from public.menu_admin_login_attempts
  where window_started_at < now() - interval '1 day';

  return current_attempts <= 5;
end;
$$;

revoke all on function public.consume_menu_admin_login_attempt(text) from public, anon, authenticated;
grant execute on function public.consume_menu_admin_login_attempt(text) to service_role;
