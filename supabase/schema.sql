create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  teacher_brand_name text,
  plan text not null default 'free' check (plan in ('free','pro_monthly','pro_yearly','founding_lifetime')),
  stripe_customer_id text,
  stripe_subscription_id text,
  stem_splits_used integer not null default 0,
  stem_splits_reset_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_licks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  musical_key text,
  concept text,
  bpm integer,
  string_set text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_cheatsheets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null unique,
  title text not null,
  sheet_json jsonb not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.app_counters (
  key text primary key,
  value integer not null
);

insert into public.app_counters (key, value)
values ('founding_lifetime_remaining', 100)
on conflict (key) do nothing;

alter table public.profiles enable row level security;
alter table public.saved_licks enable row level security;
alter table public.saved_cheatsheets enable row level security;
alter table public.app_counters enable row level security;

drop policy if exists "profiles own read" on public.profiles;
create policy "profiles own read" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles own update" on public.profiles;
create policy "profiles own update" on public.profiles for update using (auth.uid() = id);

drop policy if exists "saved licks own read" on public.saved_licks;
create policy "saved licks own read" on public.saved_licks for select using (auth.uid() = user_id);
drop policy if exists "saved licks own write" on public.saved_licks;
create policy "saved licks own write" on public.saved_licks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "saved cheatsheets own read" on public.saved_cheatsheets;
create policy "saved cheatsheets own read" on public.saved_cheatsheets for select using (auth.uid() = user_id or is_public);
drop policy if exists "saved cheatsheets own write" on public.saved_cheatsheets;
create policy "saved cheatsheets own write" on public.saved_cheatsheets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "founding counter public read" on public.app_counters;
create policy "founding counter public read" on public.app_counters for select using (true);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.decrement_founding_lifetime()
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  remaining integer;
begin
  update public.app_counters
  set value = value - 1
  where key = 'founding_lifetime_remaining' and value > 0
  returning value into remaining;
  return coalesce(remaining, 0);
end;
$$;
