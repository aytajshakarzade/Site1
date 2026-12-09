-- Yurd — educational stay-booking platform for Azerbaijan
-- Schema, RLS, secure reservation RPC. Run in Supabase SQL editor or via `supabase db push`.

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- ───────────────────────── Types ─────────────────────────
do $$ begin
  create type public.app_role as enum ('user', 'admin');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.reservation_status as enum ('pending', 'confirmed', 'cancelled');
exception when duplicate_object then null; end $$;

-- ───────────────────────── Profiles ─────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  avatar_url text,
  phone text check (phone is null or char_length(phone) <= 32),
  role public.app_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── Listings ─────────────────────────
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  title jsonb not null check (title ? 'az' and title ? 'en' and title ? 'ru'),
  description jsonb not null check (description ? 'az' and description ? 'en' and description ? 'ru'),
  region text not null check (region in ('baku','quba','qabala','sheki','shamakhi','lankaran')),
  type text not null check (type in ('villa','apartment','chalet','aframe','garden','tiny','forest')),
  price_per_night numeric(10,2) not null check (price_per_night > 0 and price_per_night <= 100000),
  max_guests int not null check (max_guests between 1 and 50),
  bedrooms int not null default 1 check (bedrooms >= 0),
  beds int not null default 1 check (beds >= 1),
  bathrooms int not null default 1 check (bathrooms >= 0),
  tags text[] not null default '{}',
  host_name text not null,
  host_avatar text,
  host_bio jsonb not null default '{}'::jsonb,
  host_since int,
  rating numeric(3,2) not null default 0 check (rating between 0 and 5),
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists listings_region_idx on public.listings (region);
create index if not exists listings_type_idx on public.listings (type);
create index if not exists listings_active_idx on public.listings (is_active);
create index if not exists listings_price_idx on public.listings (price_per_night);

create table if not exists public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  url text not null check (url ~ '^https://'),
  alt jsonb not null default '{}'::jsonb,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists listing_images_listing_idx on public.listing_images (listing_id, position);

create table if not exists public.amenities (
  code text primary key,
  name jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.listing_amenities (
  listing_id uuid not null references public.listings (id) on delete cascade,
  amenity_code text not null references public.amenities (code) on delete cascade,
  primary key (listing_id, amenity_code)
);
create index if not exists listing_amenities_code_idx on public.listing_amenities (amenity_code);

-- ───────────────────────── Favorites ─────────────────────────
create table if not exists public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

-- ───────────────────────── Reservations ─────────────────────────
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete restrict,
  check_in date not null,
  check_out date not null,
  guests int not null check (guests >= 1),
  nights int not null check (nights >= 1),
  price_per_night numeric(10,2) not null,
  subtotal numeric(10,2) not null,
  service_fee numeric(10,2) not null,
  total numeric(10,2) not null,
  guest_name text not null,
  guest_email text not null,
  guest_phone text,
  message text check (message is null or char_length(message) <= 1000),
  status public.reservation_status not null default 'pending',
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reservations_dates_chk check (check_out > check_in),
  constraint reservations_idem_uniq unique (user_id, idempotency_key),
  -- Race-safe double-booking prevention: the database itself rejects overlapping
  -- active stays for the same listing, even for concurrent transactions.
  constraint reservations_no_overlap exclude using gist (
    listing_id with =,
    daterange(check_in, check_out, '[)') with &&
  ) where (status <> 'cancelled')
);
create index if not exists reservations_user_idx on public.reservations (user_id, created_at desc);
create index if not exists reservations_listing_idx on public.reservations (listing_id);
create index if not exists reservations_status_idx on public.reservations (status);

-- ───────────────────────── Reviews ─────────────────────────
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  author_name text not null,
  author_avatar text,
  rating int not null check (rating between 1 and 5),
  comment jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists reviews_listing_idx on public.reviews (listing_id);

-- ───────────────────────── Helpers ─────────────────────────
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
drop trigger if exists listings_touch on public.listings;
create trigger listings_touch before update on public.listings for each row execute function public.touch_updated_at();
drop trigger if exists reservations_touch on public.reservations;
create trigger reservations_touch before update on public.reservations for each row execute function public.touch_updated_at();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Automatic profile creation for email and Google sign-ups.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profile email/name/avatar in sync when Google metadata changes.
create or replace function public.handle_user_updated() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set
    email = new.email,
    avatar_url = coalesce(avatar_url, new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'),
    full_name = coalesce(nullif(full_name, ''), new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  where id = new.id;
  return new;
end $$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated after update of email, raw_user_meta_data on auth.users
  for each row execute function public.handle_user_updated();

-- Public availability: busy date ranges without any personal data.
create or replace function public.listing_busy_ranges(p_listing_id uuid default null)
returns table (listing_id uuid, check_in date, check_out date)
language sql stable security definer set search_path = public as $$
  select r.listing_id, r.check_in, r.check_out
  from public.reservations r
  where r.status <> 'cancelled'
    and r.check_out >= current_date
    and (p_listing_id is null or r.listing_id = p_listing_id);
$$;

-- ───────────────────────── Secure reservation creation ─────────────────────────
-- The ONLY way to create a reservation. Price is computed here from the database;
-- the client never sends a price.
create or replace function public.create_reservation(
  p_listing_id uuid,
  p_check_in date,
  p_check_out date,
  p_guests int,
  p_guest_name text,
  p_guest_email text,
  p_guest_phone text,
  p_message text,
  p_idempotency_key uuid
) returns public.reservations
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_listing public.listings;
  v_nights int;
  v_subtotal numeric(10,2);
  v_fee numeric(10,2);
  v_existing public.reservations;
  v_row public.reservations;
  v_ref text;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  -- Idempotency: a repeated submit returns the first reservation.
  select * into v_existing from public.reservations
   where user_id = v_uid and idempotency_key = p_idempotency_key;
  if found then return v_existing; end if;

  select * into v_listing from public.listings where id = p_listing_id;
  if not found or not v_listing.is_active then
    raise exception 'LISTING_UNAVAILABLE' using errcode = 'P0001';
  end if;
  if p_check_in is null or p_check_out is null or p_check_in < current_date then
    raise exception 'INVALID_DATES' using errcode = 'P0001';
  end if;
  if p_check_out <= p_check_in then
    raise exception 'INVALID_DATES' using errcode = 'P0001';
  end if;
  v_nights := p_check_out - p_check_in;
  if v_nights > 60 then
    raise exception 'STAY_TOO_LONG' using errcode = 'P0001';
  end if;
  if p_guests is null or p_guests < 1 or p_guests > v_listing.max_guests then
    raise exception 'INVALID_GUESTS' using errcode = 'P0001';
  end if;
  if coalesce(trim(p_guest_name), '') = '' or coalesce(trim(p_guest_email), '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'INVALID_GUEST_INFO' using errcode = 'P0001';
  end if;

  v_subtotal := v_listing.price_per_night * v_nights;
  v_fee := round(v_subtotal * 0.10, 2);
  v_ref := 'YRD-' || upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8));

  begin
    insert into public.reservations (
      reference, user_id, listing_id, check_in, check_out, guests, nights,
      price_per_night, subtotal, service_fee, total,
      guest_name, guest_email, guest_phone, message, status, idempotency_key
    ) values (
      v_ref, v_uid, v_listing.id, p_check_in, p_check_out, p_guests, v_nights,
      v_listing.price_per_night, v_subtotal, v_fee, v_subtotal + v_fee,
      trim(p_guest_name), lower(trim(p_guest_email)), nullif(trim(coalesce(p_guest_phone, '')), ''),
      nullif(trim(coalesce(p_message, '')), ''), 'pending', p_idempotency_key
    ) returning * into v_row;
  exception
    when exclusion_violation then
      raise exception 'DATES_UNAVAILABLE' using errcode = 'P0001';
    when unique_violation then
      select * into v_row from public.reservations
       where user_id = v_uid and idempotency_key = p_idempotency_key;
      if not found then raise; end if;
  end;
  return v_row;
end $$;

create or replace function public.cancel_my_reservation(p_id uuid) returns public.reservations
language plpgsql security definer set search_path = public as $$
declare v_row public.reservations;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED' using errcode = '28000'; end if;
  update public.reservations set status = 'cancelled'
   where id = p_id and user_id = auth.uid() and status <> 'cancelled'
   returning * into v_row;
  if not found then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;
  return v_row;
end $$;

-- ───────────────────────── Row Level Security ─────────────────────────
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.listing_images enable row level security;
alter table public.amenities enable row level security;
alter table public.listing_amenities enable row level security;
alter table public.favorites enable row level security;
alter table public.reservations enable row level security;
alter table public.reviews enable row level security;

-- profiles
drop policy if exists "profiles self read" on public.profiles;
create policy "profiles self read" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
-- Column-level privileges: users may only change these columns. `role` is NOT updatable by clients.
revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone, avatar_url) on public.profiles to authenticated;
revoke insert, delete on public.profiles from anon, authenticated;

-- listings
drop policy if exists "listings public read" on public.listings;
create policy "listings public read" on public.listings for select
  using (is_active or public.is_admin());
drop policy if exists "listings admin write" on public.listings;
create policy "listings admin write" on public.listings for all
  using (public.is_admin()) with check (public.is_admin());

-- listing_images
drop policy if exists "images public read" on public.listing_images;
create policy "images public read" on public.listing_images for select
  using (exists (select 1 from public.listings l where l.id = listing_id and (l.is_active or public.is_admin())));
drop policy if exists "images admin write" on public.listing_images;
create policy "images admin write" on public.listing_images for all
  using (public.is_admin()) with check (public.is_admin());

-- amenities
drop policy if exists "amenities public read" on public.amenities;
create policy "amenities public read" on public.amenities for select using (true);
drop policy if exists "amenities admin write" on public.amenities;
create policy "amenities admin write" on public.amenities for all
  using (public.is_admin()) with check (public.is_admin());

-- listing_amenities
drop policy if exists "listing amenities public read" on public.listing_amenities;
create policy "listing amenities public read" on public.listing_amenities for select
  using (exists (select 1 from public.listings l where l.id = listing_id and (l.is_active or public.is_admin())));
drop policy if exists "listing amenities admin write" on public.listing_amenities;
create policy "listing amenities admin write" on public.listing_amenities for all
  using (public.is_admin()) with check (public.is_admin());

-- favorites
drop policy if exists "favorites own" on public.favorites;
create policy "favorites own" on public.favorites for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- reservations: read own (admins read all). No direct INSERT for clients — only via create_reservation().
drop policy if exists "reservations own read" on public.reservations;
create policy "reservations own read" on public.reservations for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "reservations admin update" on public.reservations;
create policy "reservations admin update" on public.reservations for update
  using (public.is_admin()) with check (public.is_admin());
revoke insert, delete on public.reservations from anon, authenticated;

-- reviews
drop policy if exists "reviews public read" on public.reviews;
create policy "reviews public read" on public.reviews for select using (true);
drop policy if exists "reviews admin write" on public.reviews;
create policy "reviews admin write" on public.reviews for all
  using (public.is_admin()) with check (public.is_admin());

-- Function privileges
revoke all on function public.create_reservation(uuid, date, date, int, text, text, text, text, uuid) from public, anon;
grant execute on function public.create_reservation(uuid, date, date, int, text, text, text, text, uuid) to authenticated;
revoke all on function public.cancel_my_reservation(uuid) from public, anon;
grant execute on function public.cancel_my_reservation(uuid) to authenticated;
grant execute on function public.listing_busy_ranges(uuid) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
