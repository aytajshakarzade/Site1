-- Extra features: work-friendly metrics + trip plans.

alter table public.listings
  add column if not exists wifi_mbps int not null default 0 check (wifi_mbps between 0 and 2000),
  add column if not exists has_desk boolean not null default false,
  add column if not exists quiet_score int not null default 3 check (quiet_score between 1 and 5);

create table if not exists public.trip_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  check_in date,
  check_out date,
  listing_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trip_plans_dates_chk check (check_in is null or check_out is null or check_out > check_in),
  constraint trip_plans_size_chk check (cardinality(listing_ids) <= 30)
);
create index if not exists trip_plans_user_idx on public.trip_plans (user_id, created_at desc);

drop trigger if exists trip_plans_touch on public.trip_plans;
create trigger trip_plans_touch before update on public.trip_plans for each row execute function public.touch_updated_at();

alter table public.trip_plans enable row level security;
drop policy if exists "trip plans own" on public.trip_plans;
create policy "trip plans own" on public.trip_plans for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "trip plans admin read" on public.trip_plans;
create policy "trip plans admin read" on public.trip_plans for select using (public.is_admin());
drop policy if exists "trip plans admin delete" on public.trip_plans;
create policy "trip plans admin delete" on public.trip_plans for delete using (public.is_admin());
