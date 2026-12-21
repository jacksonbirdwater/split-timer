-- split. — optional cloud sync schema for Supabase.
-- Run in the Supabase SQL editor, then set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
-- Enable "Email" auth (magic links) under Authentication → Providers and add your site URL
-- to Authentication → URL Configuration → Redirect URLs.

create table if not exists public.sessions (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at bigint not null,
  synced_at timestamptz not null default clock_timestamp()
);

create table if not exists public.solves (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at bigint not null,
  synced_at timestamptz not null default clock_timestamp()
);

create index if not exists sessions_user_synced on public.sessions (user_id, synced_at);
create index if not exists solves_user_synced on public.solves (user_id, synced_at);

-- Last-write-wins: ignore updates older than what is stored, stamp server time on every write.
create or replace function public.split_lww() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    if new.updated_at <= old.updated_at then
      return null;
    end if;
    new.user_id := old.user_id;
  end if;
  new.synced_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists sessions_lww on public.sessions;
create trigger sessions_lww before insert or update on public.sessions for each row execute function public.split_lww();
drop trigger if exists solves_lww on public.solves;
create trigger solves_lww before insert or update on public.solves for each row execute function public.split_lww();

alter table public.sessions enable row level security;
alter table public.solves enable row level security;

drop policy if exists "own sessions" on public.sessions;
create policy "own sessions" on public.sessions for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own solves" on public.solves;
create policy "own solves" on public.solves for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
