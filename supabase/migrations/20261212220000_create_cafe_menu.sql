create table if not exists public.cafe_menu (
  id boolean primary key default true check (id),
  categories jsonb not null check (jsonb_typeof(categories) = 'array'),
  updated_at timestamptz not null default now()
);

alter table public.cafe_menu enable row level security;

drop policy if exists "Anyone can read the cafe menu" on public.cafe_menu;
create policy "Anyone can read the cafe menu"
  on public.cafe_menu for select to anon, authenticated
  using (true);

drop policy if exists "Admins manage the cafe menu" on public.cafe_menu;
create policy "Admins manage the cafe menu"
  on public.cafe_menu for all to authenticated
  using ((select public.is_store_admin()))
  with check ((select public.is_store_admin()));

revoke all on public.cafe_menu from public;
grant select on public.cafe_menu to anon, authenticated;
grant insert, update, delete on public.cafe_menu to authenticated;
