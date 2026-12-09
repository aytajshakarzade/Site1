-- ONE-FILE SETUP for 3bnb: schema + RLS + reservation RPC + trip plans + auth helper + 24 listings.
-- Supabase → SQL Editor → paste everything → Run.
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
-- "Continue with email" flow: tells the login form whether an email already has an account
-- and how it signs in, so it can show the password step or the sign-up step.
create or replace function public.email_status(p_email text)
returns text
language sql stable security definer set search_path = public, auth as $$
  select case
    when u.id is null then 'new'
    when coalesce(u.raw_app_meta_data -> 'providers', '[]'::jsonb) ? 'email'
      or coalesce(u.raw_app_meta_data ->> 'provider', '') = 'email' then 'password'
    else 'google'
  end
  from (select 1) x
  left join auth.users u on lower(u.email) = lower(trim(p_email));
$$;
revoke all on function public.email_status(text) from public;
grant execute on function public.email_status(text) to anon, authenticated;
-- Generated by `npm run gen:seed` from src/lib/catalog.ts. Fictional data only.
begin;
delete from public.reviews; delete from public.listing_amenities; delete from public.listing_images;
delete from public.listings where id not in (select listing_id from public.reservations);
insert into public.amenities (code, name) values ('wifi', '{"az":"Wi-Fi","en":"Wi-Fi","ru":"Wi-Fi"}'::jsonb) on conflict (code) do update set name = excluded.name;
insert into public.amenities (code, name) values ('parking', '{"az":"Pulsuz parkinq","en":"Free parking","ru":"Бесплатная парковка"}'::jsonb) on conflict (code) do update set name = excluded.name;
insert into public.amenities (code, name) values ('pool', '{"az":"Hovuz","en":"Swimming pool","ru":"Бассейн"}'::jsonb) on conflict (code) do update set name = excluded.name;
insert into public.amenities (code, name) values ('kitchen', '{"az":"Mətbəx","en":"Kitchen","ru":"Кухня"}'::jsonb) on conflict (code) do update set name = excluded.name;
insert into public.amenities (code, name) values ('ac', '{"az":"Kondisioner","en":"Air conditioning","ru":"Кондиционер"}'::jsonb) on conflict (code) do update set name = excluded.name;
insert into public.amenities (code, name) values ('workspace', '{"az":"İş masası","en":"Dedicated workspace","ru":"Рабочее место"}'::jsonb) on conflict (code) do update set name = excluded.name;
insert into public.amenities (code, name) values ('mountain_view', '{"az":"Dağ mənzərəsi","en":"Mountain view","ru":"Вид на горы"}'::jsonb) on conflict (code) do update set name = excluded.name;
insert into public.amenities (code, name) values ('garden', '{"az":"Bağ","en":"Garden","ru":"Сад"}'::jsonb) on conflict (code) do update set name = excluded.name;
insert into public.amenities (code, name) values ('balcony', '{"az":"Balkon","en":"Balcony","ru":"Балкон"}'::jsonb) on conflict (code) do update set name = excluded.name;
insert into public.amenities (code, name) values ('bbq', '{"az":"Manqal","en":"Barbecue grill","ru":"Мангал"}'::jsonb) on conflict (code) do update set name = excluded.name;
insert into public.amenities (code, name) values ('fireplace', '{"az":"Buxarı","en":"Fireplace","ru":"Камин"}'::jsonb) on conflict (code) do update set name = excluded.name;
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000001', 'caspian-panorama-residence', '{"az":"Xəzər Panorama Rezidensiyası","en":"Caspian Panorama Residence","ru":"Резиденция «Каспийская панорама»"}'::jsonb, '{"az":"Dənizkənarı bulvara baxan 18-ci mərtəbədə panoram pəncərəli mənzil. Şəhərin əsas yerlərinə yaxın, işgüzar və qısa səfərlər üçün rahat mənzil.","en":"An 18th-floor apartment with panoramic windows over the seaside boulevard. Close to the city''s highlights and comfortable for business or short trips.","ru":"Апартаменты на 18-м этаже с панорамными окнами на Приморский бульвар. Рядом с главными местами города — удобно для деловых и коротких поездок."}'::jsonb, 'baku', 'apartment', 165, 4, 2, 2, 2, array['views','weekend']::text[], 'Rauf', 'https://i.pravatar.cc/160?img=11', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2016, 4.92, true, true, 125, true, 2) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=75', '{"az":"Mənzilin qonaq otağı","en":"Apartment living area","ru":"Гостиная апартаментов"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=75', '{"az":"Mənzilin qonaq otağı","en":"Apartment living area","ru":"Гостиная апартаментов"}'::jsonb, 4);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000001', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000001', 'ac');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000001', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000001', 'balcony');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000001', 'workspace');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000001', 'parking');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000001', '11111111-0000-4000-8000-000000000001', 'Aysel', 'https://i.pravatar.cc/120?img=47', 5, '{"az":"Ev şəkillərdəki kimi təmiz və rahat idi. Yenə gələcəyik!","en":"Just as clean and cosy as the photos. We''ll be back!","ru":"Чисто и уютно, как на фото. Обязательно вернёмся!"}'::jsonb, '2026-01-01');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000002', '11111111-0000-4000-8000-000000000001', 'Murad', 'https://i.pravatar.cc/120?img=12', 5, '{"az":"Ailəmizlə çox rahat qaldıq, uşaqlar üçün də uyğun idi.","en":"Very comfortable for our family, and great for the kids.","ru":"Очень комфортно всей семьёй, детям тоже понравилось."}'::jsonb, '2026-05-02');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000003', '11111111-0000-4000-8000-000000000001', 'Leyla', 'https://i.pravatar.cc/120?img=45', 4, '{"az":"Mətbəx tam təchiz olunmuşdu, özümüz yemək bişirdik.","en":"The kitchen was fully equipped, so we cooked ourselves.","ru":"Кухня полностью оборудована, готовили сами."}'::jsonb, '2026-09-03');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000002', 'icherisheher-stone-loft', '{"az":"İçərişəhər Daş Loftu","en":"Old City Stone Loft","ru":"Каменный лофт в Ичеришехер"}'::jsonb, '{"az":"Qədim şəhər divarlarının yanında, daş tağlı bərpa olunmuş loft. Şəhərin əsas yerlərinə yaxın, işgüzar və qısa səfərlər üçün rahat mənzil.","en":"A restored loft with stone arches beside the old city walls. Close to the city''s highlights and comfortable for business or short trips.","ru":"Отреставрированный лофт с каменными арками у стен старого города. Рядом с главными местами города — удобно для деловых и коротких поездок."}'::jsonb, 'baku', 'apartment', 120, 2, 1, 1, 1, array['weekend']::text[], 'Sevinc', 'https://i.pravatar.cc/160?img=32', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2017, 4.88, false, true, 250, true, 2) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000002', 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=75', '{"az":"Mənzilin qonaq otağı","en":"Apartment living area","ru":"Гостиная апартаментов"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000002', 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000002', 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000002', 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000002', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000002', 'ac');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000002', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000002', 'workspace');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000000b', '11111111-0000-4000-8000-000000000002', 'Elvin', 'https://i.pravatar.cc/120?img=33', 5, '{"az":"Mənzərə möhtəşəm idi, səhər qəhvəsi ayrı ləzzət verdi.","en":"The view was stunning — morning coffee felt special.","ru":"Потрясающий вид, утренний кофе был особенным."}'::jsonb, '2026-02-02');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000000c', '11111111-0000-4000-8000-000000000002', 'Nigar', 'https://i.pravatar.cc/120?img=44', 5, '{"az":"Yer bir az uzaqda idi, amma təbiət buna dəyər.","en":"A bit remote, but the nature makes it worth it.","ru":"Немного далеко, но природа того стоит."}'::jsonb, '2026-06-03');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000000d', '11111111-0000-4000-8000-000000000002', 'Kamran', 'https://i.pravatar.cc/120?img=59', 5, '{"az":"Ev şəkillərdəki kimi təmiz və rahat idi. Yenə gələcəyik!","en":"Just as clean and cosy as the photos. We''ll be back!","ru":"Чисто и уютно, как на фото. Обязательно вернёмся!"}'::jsonb, '2026-10-04');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000003', 'mardakan-pool-villa', '{"az":"Mərdəkan Hovuzlu Villa","en":"Mardakan Pool Villa","ru":"Вилла с бассейном в Мардакяне"}'::jsonb, '{"az":"Abşeronun bağlar zonasında, böyük hovuzlu və manqal sahəli villa. Geniş otaqlar, rahat istirahət zonası və ailə ilə keçirmək üçün ideal məkan.","en":"A villa with a large pool and barbecue terrace in Absheron''s dacha belt. Spacious rooms, a relaxed lounge area and plenty of space for a family stay.","ru":"Вилла с большим бассейном и зоной барбекю в дачном поясе Абшерона. Просторные комнаты, зона отдыха и много места для семейного отдыха."}'::jsonb, 'baku', 'villa', 390, 10, 5, 6, 4, array['family','weekend']::text[], 'Farid', 'https://i.pravatar.cc/160?img=52', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2018, 4.95, true, true, 200, false, 3) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000003', 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=75', '{"az":"Villanın xarici görünüşü","en":"Villa exterior","ru":"Вид виллы снаружи"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000003', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000003', 'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000003', 'https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000003', 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=75', '{"az":"Villanın xarici görünüşü","en":"Villa exterior","ru":"Вид виллы снаружи"}'::jsonb, 4);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000003', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000003', 'pool');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000003', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000003', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000003', 'ac');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000003', 'garden');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000003', 'bbq');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000015', '11111111-0000-4000-8000-000000000003', 'Sabina', 'https://i.pravatar.cc/120?img=41', 5, '{"az":"Sakit yer, yaxşı internet — iş üçün də əla seçimdir.","en":"Quiet place with good Wi-Fi — great for remote work too.","ru":"Тихо и хороший Wi-Fi — отлично и для удалённой работы."}'::jsonb, '2026-03-03');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000016', '11111111-0000-4000-8000-000000000003', 'Tural', 'https://i.pravatar.cc/120?img=15', 5, '{"az":"Qiymətinə görə çox dəyərli məkandır.","en":"Excellent value for the price.","ru":"Отличное соотношение цены и качества."}'::jsonb, '2026-07-04');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000017', '11111111-0000-4000-8000-000000000003', 'Günel', 'https://i.pravatar.cc/120?img=48', 5, '{"az":"Mənzərə möhtəşəm idi, səhər qəhvəsi ayrı ləzzət verdi.","en":"The view was stunning — morning coffee felt special.","ru":"Потрясающий вид, утренний кофе был особенным."}'::jsonb, '2026-11-05');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000004', 'white-city-studio', '{"az":"Ağ Şəhər Studiyası","en":"White City Studio","ru":"Студия в Белом городе"}'::jsonb, '{"az":"Yeni bulvar yaxınlığında işıqlı, minimalist studiya. Şəhərin əsas yerlərinə yaxın, işgüzar və qısa səfərlər üçün rahat mənzil.","en":"A bright, minimalist studio near the new boulevard. Close to the city''s highlights and comfortable for business or short trips.","ru":"Светлая минималистичная студия рядом с новым бульваром. Рядом с главными местами города — удобно для деловых и коротких поездок."}'::jsonb, 'baku', 'apartment', 85, 2, 1, 1, 1, array[]::text[], 'Lala', 'https://i.pravatar.cc/160?img=36', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2019, 4.71, false, true, 180, true, 2) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000004', 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=75', '{"az":"Mənzilin qonaq otağı","en":"Apartment living area","ru":"Гостиная апартаментов"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000004', 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000004', 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000004', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000004', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000004', 'ac');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000004', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000004', 'balcony');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000004', 'workspace');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000001f', '11111111-0000-4000-8000-000000000004', 'Rashad', 'https://i.pravatar.cc/120?img=53', 5, '{"az":"Mətbəx tam təchiz olunmuşdu, özümüz yemək bişirdik.","en":"The kitchen was fully equipped, so we cooked ourselves.","ru":"Кухня полностью оборудована, готовили сами."}'::jsonb, '2026-04-04');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000020', '11111111-0000-4000-8000-000000000004', 'Anna', 'https://i.pravatar.cc/120?img=26', 5, '{"az":"Ev sahibi çox qayğıkeş idi, hər sualımıza tez cavab verdi.","en":"The host was very caring and answered every question quickly.","ru":"Хозяин очень внимательный, быстро отвечал на все вопросы."}'::jsonb, '2026-08-05');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000021', '11111111-0000-4000-8000-000000000004', 'David', 'https://i.pravatar.cc/120?img=68', 4, '{"az":"Sakit yer, yaxşı internet — iş üçün də əla seçimdir.","en":"Quiet place with good Wi-Fi — great for remote work too.","ru":"Тихо и хороший Wi-Fi — отлично и для удалённой работы."}'::jsonb, '2026-12-06');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000005', 'quba-mountain-retreat', '{"az":"Quba Dağ İstirahət Evi","en":"Quba Mountain Retreat","ru":"Горный приют в Губе"}'::jsonb, '{"az":"Qudyalçay dərəsinə baxan, buxarılı taxta şale. Taxta interyer, isti atmosfer və hər səhər dağ mənzərəsi.","en":"A timber chalet with a fireplace overlooking the Gudyalchay valley. Timber interiors, a warm atmosphere and mountain views every morning.","ru":"Деревянное шале с камином над долиной Гудьялчай. Деревянный интерьер, уютная атмосфера и вид на горы каждое утро."}'::jsonb, 'quba', 'chalet', 140, 6, 3, 4, 2, array['views','family']::text[], 'Elnur', 'https://i.pravatar.cc/160?img=14', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2020, 4.9, true, true, 60, false, 4) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000005', 'https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=75', '{"az":"Dağ şalesi","en":"Mountain chalet","ru":"Горное шале"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000005', 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000005', 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000005', 'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000005', 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=75', '{"az":"Dağ şalesi","en":"Mountain chalet","ru":"Горное шале"}'::jsonb, 4);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000005', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000005', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000005', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000005', 'mountain_view');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000005', 'fireplace');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000005', 'bbq');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000029', '11111111-0000-4000-8000-000000000005', 'Aysel', 'https://i.pravatar.cc/120?img=47', 5, '{"az":"Ev şəkillərdəki kimi təmiz və rahat idi. Yenə gələcəyik!","en":"Just as clean and cosy as the photos. We''ll be back!","ru":"Чисто и уютно, как на фото. Обязательно вернёмся!"}'::jsonb, '2026-05-05');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000002a', '11111111-0000-4000-8000-000000000005', 'Murad', 'https://i.pravatar.cc/120?img=12', 5, '{"az":"Ailəmizlə çox rahat qaldıq, uşaqlar üçün də uyğun idi.","en":"Very comfortable for our family, and great for the kids.","ru":"Очень комфортно всей семьёй, детям тоже понравилось."}'::jsonb, '2026-09-06');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000002b', '11111111-0000-4000-8000-000000000005', 'Leyla', 'https://i.pravatar.cc/120?img=45', 5, '{"az":"Mətbəx tam təchiz olunmuşdu, özümüz yemək bişirdik.","en":"The kitchen was fully equipped, so we cooked ourselves.","ru":"Кухня полностью оборудована, готовили сами."}'::jsonb, '2026-01-07');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000006', 'quba-apple-orchard-house', '{"az":"Quba Alma Bağı Evi","en":"Quba Apple Orchard House","ru":"Дом в яблоневом саду Губы"}'::jsonb, '{"az":"Alma bağının ortasında, payızda meyvəni özünüz dərə biləcəyiniz ev. Meyvə bağı, sakit həyət və açıq havada yemək üçün rahat guşə.","en":"A house in the middle of an apple orchard — pick your own fruit in autumn. A fruit garden, a quiet yard and a cosy corner for meals outdoors.","ru":"Дом посреди яблоневого сада — осенью можно собирать урожай. Фруктовый сад, тихий двор и уютный уголок для обедов на свежем воздухе."}'::jsonb, 'quba', 'garden', 95, 5, 2, 3, 1, array['countryside','family']::text[], 'Zərifə', 'https://i.pravatar.cc/160?img=49', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2021, 4.83, false, true, 40, false, 4) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000006', 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1200&q=75', '{"az":"Bağ evi və həyət","en":"Garden house and yard","ru":"Садовый дом и двор"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000006', 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000006', 'https://images.unsplash.com/photo-1615874959474-d609969a20ed?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000006', 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000006', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000006', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000006', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000006', 'garden');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000006', 'bbq');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000033', '11111111-0000-4000-8000-000000000006', 'Elvin', 'https://i.pravatar.cc/120?img=33', 5, '{"az":"Mənzərə möhtəşəm idi, səhər qəhvəsi ayrı ləzzət verdi.","en":"The view was stunning — morning coffee felt special.","ru":"Потрясающий вид, утренний кофе был особенным."}'::jsonb, '2026-06-06');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000034', '11111111-0000-4000-8000-000000000006', 'Nigar', 'https://i.pravatar.cc/120?img=44', 5, '{"az":"Yer bir az uzaqda idi, amma təbiət buna dəyər.","en":"A bit remote, but the nature makes it worth it.","ru":"Немного далеко, но природа того стоит."}'::jsonb, '2026-10-07');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000035', '11111111-0000-4000-8000-000000000006', 'Kamran', 'https://i.pravatar.cc/120?img=59', 5, '{"az":"Ev şəkillərdəki kimi təmiz və rahat idi. Yenə gələcəyik!","en":"Just as clean and cosy as the photos. We''ll be back!","ru":"Чисто и уютно, как на фото. Обязательно вернёмся!"}'::jsonb, '2026-02-08');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000007', 'khinalig-sky-tiny-home', '{"az":"Xınalıq Səma Kiçik Evi","en":"Khinalug Sky Tiny Home","ru":"Мини-дом «Небо Хыналыга»"}'::jsonb, '{"az":"Buludlardan yuxarıda, ulduzlara baxmaq üçün şüşə tavanlı kiçik ev. Kompakt, ağıllı planlaşdırılmış və cütlüklər üçün ideal kiçik ev.","en":"A tiny home above the clouds with a glass ceiling for stargazing. Compact, cleverly planned and ideal for couples.","ru":"Мини-дом над облаками со стеклянной крышей для наблюдения за звёздами. Компактный, продуманный дом — идеально для пары."}'::jsonb, 'quba', 'tiny', 70, 2, 1, 1, 1, array['views','countryside']::text[], 'Nicat', 'https://i.pravatar.cc/160?img=18', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2022, 4.76, false, true, 0, false, 5) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000007', 'https://images.unsplash.com/photo-1533779283484-8ad4940aa3a8?auto=format&fit=crop&w=1200&q=75', '{"az":"Kiçik ev","en":"Tiny home","ru":"Мини-дом"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000007', 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000007', 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000007', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000007', 'https://images.unsplash.com/photo-1521401830884-6c03c1c87ebb?auto=format&fit=crop&w=1200&q=75', '{"az":"Kiçik ev","en":"Tiny home","ru":"Мини-дом"}'::jsonb, 4);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000007', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000007', 'mountain_view');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000007', 'fireplace');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000003d', '11111111-0000-4000-8000-000000000007', 'Sabina', 'https://i.pravatar.cc/120?img=41', 5, '{"az":"Sakit yer, yaxşı internet — iş üçün də əla seçimdir.","en":"Quiet place with good Wi-Fi — great for remote work too.","ru":"Тихо и хороший Wi-Fi — отлично и для удалённой работы."}'::jsonb, '2026-07-07');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000003e', '11111111-0000-4000-8000-000000000007', 'Tural', 'https://i.pravatar.cc/120?img=15', 5, '{"az":"Qiymətinə görə çox dəyərli məkandır.","en":"Excellent value for the price.","ru":"Отличное соотношение цены и качества."}'::jsonb, '2026-11-08');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000003f', '11111111-0000-4000-8000-000000000007', 'Günel', 'https://i.pravatar.cc/120?img=48', 4, '{"az":"Mənzərə möhtəşəm idi, səhər qəhvəsi ayrı ləzzət verdi.","en":"The view was stunning — morning coffee felt special.","ru":"Потрясающий вид, утренний кофе был особенным."}'::jsonb, '2026-03-09');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000008', 'tenghi-canyon-aframe', '{"az":"Təngi Kanyonu A-Frame","en":"Tangi Canyon A-Frame","ru":"A-frame у каньона Тенги"}'::jsonb, '{"az":"Kanyon girişinə 10 dəqiqəlik məsafədə, terraslı A-frame ev. Üçbucaq formalı memarlıq, böyük pəncərələr və təbiətlə iç-içə gecələr.","en":"An A-frame with a deck, ten minutes from the canyon trail. Triangular architecture, tall windows and nights surrounded by nature.","ru":"A-frame с террасой в десяти минутах от тропы каньона. Треугольная архитектура, высокие окна и ночи наедине с природой."}'::jsonb, 'quba', 'aframe', 115, 4, 2, 2, 1, array['views','weekend']::text[], 'Aynur', 'https://i.pravatar.cc/160?img=23', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2023, 4.86, false, true, 150, false, 5) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000008', 'https://images.unsplash.com/photo-1520608421741-68228b76b6df?auto=format&fit=crop&w=1200&q=75', '{"az":"A-çərçivəli ev","en":"A-frame cabin","ru":"Домик A-frame"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000008', 'https://images.unsplash.com/photo-1486304873000-235643847519?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000008', 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000008', 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000008', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000008', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000008', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000008', 'mountain_view');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000008', 'balcony');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000047', '11111111-0000-4000-8000-000000000008', 'Rashad', 'https://i.pravatar.cc/120?img=53', 5, '{"az":"Mətbəx tam təchiz olunmuşdu, özümüz yemək bişirdik.","en":"The kitchen was fully equipped, so we cooked ourselves.","ru":"Кухня полностью оборудована, готовили сами."}'::jsonb, '2026-08-08');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000048', '11111111-0000-4000-8000-000000000008', 'Anna', 'https://i.pravatar.cc/120?img=26', 5, '{"az":"Ev sahibi çox qayğıkeş idi, hər sualımıza tez cavab verdi.","en":"The host was very caring and answered every question quickly.","ru":"Хозяин очень внимательный, быстро отвечал на все вопросы."}'::jsonb, '2026-12-09');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000049', '11111111-0000-4000-8000-000000000008', 'David', 'https://i.pravatar.cc/120?img=68', 5, '{"az":"Sakit yer, yaxşı internet — iş üçün də əla seçimdir.","en":"Quiet place with good Wi-Fi — great for remote work too.","ru":"Тихо и хороший Wi-Fi — отлично и для удалённой работы."}'::jsonb, '2026-04-10');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000009', 'gabala-forest-villa', '{"az":"Qəbələ Meşə Villası","en":"Gabala Forest Villa","ru":"Лесная вилла в Габале"}'::jsonb, '{"az":"Qoz meşəsinin kənarında, isidilən hovuzlu müasir villa. Geniş otaqlar, rahat istirahət zonası və ailə ilə keçirmək üçün ideal məkan.","en":"A modern villa with a heated pool at the edge of a walnut forest. Spacious rooms, a relaxed lounge area and plenty of space for a family stay.","ru":"Современная вилла с подогреваемым бассейном на опушке орехового леса. Просторные комнаты, зона отдыха и много места для семейного отдыха."}'::jsonb, 'qabala', 'villa', 280, 8, 4, 5, 3, array['family','views']::text[], 'Orxan', 'https://i.pravatar.cc/160?img=60', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2024, 4.93, true, true, 100, false, 3) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000009', 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=75', '{"az":"Villanın xarici görünüşü","en":"Villa exterior","ru":"Вид виллы снаружи"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000009', 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000009', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000009', 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000009', 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=75', '{"az":"Villanın xarici görünüşü","en":"Villa exterior","ru":"Вид виллы снаружи"}'::jsonb, 4);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000009', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000009', 'pool');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000009', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000009', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000009', 'mountain_view');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000009', 'garden');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000009', 'bbq');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000009', 'fireplace');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000051', '11111111-0000-4000-8000-000000000009', 'Aysel', 'https://i.pravatar.cc/120?img=47', 5, '{"az":"Ev şəkillərdəki kimi təmiz və rahat idi. Yenə gələcəyik!","en":"Just as clean and cosy as the photos. We''ll be back!","ru":"Чисто и уютно, как на фото. Обязательно вернёмся!"}'::jsonb, '2026-09-09');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000052', '11111111-0000-4000-8000-000000000009', 'Murad', 'https://i.pravatar.cc/120?img=12', 5, '{"az":"Ailəmizlə çox rahat qaldıq, uşaqlar üçün də uyğun idi.","en":"Very comfortable for our family, and great for the kids.","ru":"Очень комфортно всей семьёй, детям тоже понравилось."}'::jsonb, '2026-01-10');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000053', '11111111-0000-4000-8000-000000000009', 'Leyla', 'https://i.pravatar.cc/120?img=45', 5, '{"az":"Mətbəx tam təchiz olunmuşdu, özümüz yemək bişirdik.","en":"The kitchen was fully equipped, so we cooked ourselves.","ru":"Кухня полностью оборудована, готовили сами."}'::jsonb, '2026-05-11');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-00000000000a', 'tufandag-ski-chalet', '{"az":"Tufandağ Xizək Şalesi","en":"Tufandag Ski Chalet","ru":"Лыжное шале у Туфандага"}'::jsonb, '{"az":"Kanat yoluna 5 dəqiqəlik, xizək anbarı olan şale. Taxta interyer, isti atmosfer və hər səhər dağ mənzərəsi.","en":"A chalet with ski storage, five minutes from the cable car. Timber interiors, a warm atmosphere and mountain views every morning.","ru":"Шале с лыжной комнатой в пяти минутах от канатной дороги. Деревянный интерьер, уютная атмосфера и вид на горы каждое утро."}'::jsonb, 'qabala', 'chalet', 175, 6, 3, 3, 2, array['views','weekend']::text[], 'Ilkin', 'https://i.pravatar.cc/160?img=8', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2016, 4.8, false, true, 80, true, 4) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000a', 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=75', '{"az":"Dağ şalesi","en":"Mountain chalet","ru":"Горное шале"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000a', 'https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000a', 'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000a', 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000a', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000a', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000a', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000a', 'mountain_view');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000a', 'fireplace');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000a', 'workspace');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000005b', '11111111-0000-4000-8000-00000000000a', 'Elvin', 'https://i.pravatar.cc/120?img=33', 5, '{"az":"Mənzərə möhtəşəm idi, səhər qəhvəsi ayrı ləzzət verdi.","en":"The view was stunning — morning coffee felt special.","ru":"Потрясающий вид, утренний кофе был особенным."}'::jsonb, '2026-10-10');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000005c', '11111111-0000-4000-8000-00000000000a', 'Nigar', 'https://i.pravatar.cc/120?img=44', 5, '{"az":"Yer bir az uzaqda idi, amma təbiət buna dəyər.","en":"A bit remote, but the nature makes it worth it.","ru":"Немного далеко, но природа того стоит."}'::jsonb, '2026-02-11');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000005d', '11111111-0000-4000-8000-00000000000a', 'Kamran', 'https://i.pravatar.cc/120?img=59', 4, '{"az":"Ev şəkillərdəki kimi təmiz və rahat idi. Yenə gələcəyik!","en":"Just as clean and cosy as the photos. We''ll be back!","ru":"Чисто и уютно, как на фото. Обязательно вернёмся!"}'::jsonb, '2026-06-12');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-00000000000b', 'nohur-lake-cabin', '{"az":"Nohur Gölü Kabinəsi","en":"Nohur Lake Cabin","ru":"Домик у озера Нохур"}'::jsonb, '{"az":"Nohur gölünə gedən yolun üstündə, göl mənzərəli A-frame. Üçbucaq formalı memarlıq, böyük pəncərələr və təbiətlə iç-içə gecələr.","en":"An A-frame with lake views on the road to Nohur Lake. Triangular architecture, tall windows and nights surrounded by nature.","ru":"A-frame с видом на озеро по дороге к Нохуру. Треугольная архитектура, высокие окна и ночи наедине с природой."}'::jsonb, 'qabala', 'aframe', 130, 4, 2, 2, 1, array['views','countryside']::text[], 'Səbinə', 'https://i.pravatar.cc/160?img=38', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2017, 4.89, false, true, 60, false, 5) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000b', 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1200&q=75', '{"az":"A-çərçivəli ev","en":"A-frame cabin","ru":"Домик A-frame"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000b', 'https://images.unsplash.com/photo-1567767292278-a4f21aa2d36e?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000b', 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000b', 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000b', 'https://images.unsplash.com/photo-1520608421741-68228b76b6df?auto=format&fit=crop&w=1200&q=75', '{"az":"A-çərçivəli ev","en":"A-frame cabin","ru":"Домик A-frame"}'::jsonb, 4);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000b', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000b', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000b', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000b', 'mountain_view');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000b', 'balcony');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000b', 'bbq');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000065', '11111111-0000-4000-8000-00000000000b', 'Sabina', 'https://i.pravatar.cc/120?img=41', 5, '{"az":"Sakit yer, yaxşı internet — iş üçün də əla seçimdir.","en":"Quiet place with good Wi-Fi — great for remote work too.","ru":"Тихо и хороший Wi-Fi — отлично и для удалённой работы."}'::jsonb, '2026-11-11');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000066', '11111111-0000-4000-8000-00000000000b', 'Tural', 'https://i.pravatar.cc/120?img=15', 5, '{"az":"Qiymətinə görə çox dəyərli məkandır.","en":"Excellent value for the price.","ru":"Отличное соотношение цены и качества."}'::jsonb, '2026-03-12');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000067', '11111111-0000-4000-8000-00000000000b', 'Günel', 'https://i.pravatar.cc/120?img=48', 5, '{"az":"Mənzərə möhtəşəm idi, səhər qəhvəsi ayrı ləzzət verdi.","en":"The view was stunning — morning coffee felt special.","ru":"Потрясающий вид, утренний кофе был особенным."}'::jsonb, '2026-07-13');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-00000000000c', 'gabala-green-tiny-house', '{"az":"Qəbələ Yaşıl Kiçik Ev","en":"Gabala Green Tiny House","ru":"Зелёный мини-дом в Габале"}'::jsonb, '{"az":"Çəmənlik ortasında, öz kiçik terrasında səhər yeməyi. Kompakt, ağıllı planlaşdırılmış və cütlüklər üçün ideal kiçik ev.","en":"Breakfast on your own little deck in the middle of a meadow. Compact, cleverly planned and ideal for couples.","ru":"Завтрак на собственной террасе посреди луга. Компактный, продуманный дом — идеально для пары."}'::jsonb, 'qabala', 'tiny', 65, 2, 1, 1, 1, array['countryside']::text[], 'Ramil', 'https://i.pravatar.cc/160?img=57', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2018, 4.68, false, true, 40, false, 5) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000c', 'https://images.unsplash.com/photo-1475855581690-80accde3ae2b?auto=format&fit=crop&w=1200&q=75', '{"az":"Kiçik ev","en":"Tiny home","ru":"Мини-дом"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000c', 'https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000c', 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000c', 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000c', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000c', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000c', 'garden');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000c', 'bbq');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000006f', '11111111-0000-4000-8000-00000000000c', 'Rashad', 'https://i.pravatar.cc/120?img=53', 5, '{"az":"Mətbəx tam təchiz olunmuşdu, özümüz yemək bişirdik.","en":"The kitchen was fully equipped, so we cooked ourselves.","ru":"Кухня полностью оборудована, готовили сами."}'::jsonb, '2026-12-12');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000070', '11111111-0000-4000-8000-00000000000c', 'Anna', 'https://i.pravatar.cc/120?img=26', 5, '{"az":"Ev sahibi çox qayğıkeş idi, hər sualımıza tez cavab verdi.","en":"The host was very caring and answered every question quickly.","ru":"Хозяин очень внимательный, быстро отвечал на все вопросы."}'::jsonb, '2026-04-13');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000071', '11111111-0000-4000-8000-00000000000c', 'David', 'https://i.pravatar.cc/120?img=68', 5, '{"az":"Sakit yer, yaxşı internet — iş üçün də əla seçimdir.","en":"Quiet place with good Wi-Fi — great for remote work too.","ru":"Тихо и хороший Wi-Fi — отлично и для удалённой работы."}'::jsonb, '2026-08-14');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-00000000000d', 'sheki-heritage-house', '{"az":"Şəki İrs Evi","en":"Sheki Heritage House","ru":"Исторический дом в Шеки"}'::jsonb, '{"az":"Şəbəkə pəncərəli, 19-cu əsr üslubunda bərpa olunmuş ev. Meyvə bağı, sakit həyət və açıq havada yemək üçün rahat guşə.","en":"A restored 19th-century-style home with shebeke stained-glass windows. A fruit garden, a quiet yard and a cosy corner for meals outdoors.","ru":"Отреставрированный дом в стиле XIX века с витражами шебеке. Фруктовый сад, тихий двор и уютный уголок для обедов на свежем воздухе."}'::jsonb, 'sheki', 'garden', 110, 6, 3, 4, 2, array['family','countryside']::text[], 'Mehriban', 'https://i.pravatar.cc/160?img=29', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2019, 4.94, true, true, 25, false, 4) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000d', 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=75', '{"az":"Bağ evi və həyət","en":"Garden house and yard","ru":"Садовый дом и двор"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000d', 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000d', 'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000d', 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000d', 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1200&q=75', '{"az":"Bağ evi və həyət","en":"Garden house and yard","ru":"Садовый дом и двор"}'::jsonb, 4);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000d', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000d', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000d', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000d', 'garden');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000d', 'balcony');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000079', '11111111-0000-4000-8000-00000000000d', 'Aysel', 'https://i.pravatar.cc/120?img=47', 5, '{"az":"Ev şəkillərdəki kimi təmiz və rahat idi. Yenə gələcəyik!","en":"Just as clean and cosy as the photos. We''ll be back!","ru":"Чисто и уютно, как на фото. Обязательно вернёмся!"}'::jsonb, '2026-01-13');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000007a', '11111111-0000-4000-8000-00000000000d', 'Murad', 'https://i.pravatar.cc/120?img=12', 5, '{"az":"Ailəmizlə çox rahat qaldıq, uşaqlar üçün də uyğun idi.","en":"Very comfortable for our family, and great for the kids.","ru":"Очень комфортно всей семьёй, детям тоже понравилось."}'::jsonb, '2026-05-14');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000007b', '11111111-0000-4000-8000-00000000000d', 'Leyla', 'https://i.pravatar.cc/120?img=45', 4, '{"az":"Mətbəx tam təchiz olunmuşdu, özümüz yemək bişirdik.","en":"The kitchen was fully equipped, so we cooked ourselves.","ru":"Кухня полностью оборудована, готовили сами."}'::jsonb, '2026-09-15');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-00000000000e', 'kish-forest-retreat', '{"az":"Kiş Meşə Evi","en":"Kish Forest Retreat","ru":"Лесной дом в Кише"}'::jsonb, '{"az":"Kiş kəndinin üstündə, şabalıd meşəsinin içində ev. Ağacların arasında sakitlik, təmiz hava və yürüş cığırlarına yaxınlıq.","en":"A home inside a chestnut forest above Kish village. Quiet among the trees, fresh air and close to hiking trails.","ru":"Дом в каштановом лесу над селом Киш. Тишина среди деревьев, свежий воздух и тропы для походов рядом."}'::jsonb, 'sheki', 'forest', 125, 4, 2, 2, 1, array['views','countryside']::text[], 'Vüsal', 'https://i.pravatar.cc/160?img=13', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2020, 4.85, false, true, 150, false, 5) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000e', 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=75', '{"az":"Meşədə istirahət evi","en":"Forest retreat","ru":"Дом в лесу"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000e', 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000e', 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000e', 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000e', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000e', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000e', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000e', 'mountain_view');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000e', 'fireplace');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000e', 'bbq');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000083', '11111111-0000-4000-8000-00000000000e', 'Elvin', 'https://i.pravatar.cc/120?img=33', 5, '{"az":"Mənzərə möhtəşəm idi, səhər qəhvəsi ayrı ləzzət verdi.","en":"The view was stunning — morning coffee felt special.","ru":"Потрясающий вид, утренний кофе был особенным."}'::jsonb, '2026-02-14');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000084', '11111111-0000-4000-8000-00000000000e', 'Nigar', 'https://i.pravatar.cc/120?img=44', 5, '{"az":"Yer bir az uzaqda idi, amma təbiət buna dəyər.","en":"A bit remote, but the nature makes it worth it.","ru":"Немного далеко, но природа того стоит."}'::jsonb, '2026-06-15');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000085', '11111111-0000-4000-8000-00000000000e', 'Kamran', 'https://i.pravatar.cc/120?img=59', 5, '{"az":"Ev şəkillərdəki kimi təmiz və rahat idi. Yenə gələcəyik!","en":"Just as clean and cosy as the photos. We''ll be back!","ru":"Чисто и уютно, как на фото. Обязательно вернёмся!"}'::jsonb, '2026-10-16');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-00000000000f', 'sheki-caravanserai-apartment', '{"az":"Karvansaray Yanında Mənzil","en":"Caravanserai Apartment","ru":"Апартаменты у караван-сарая"}'::jsonb, '{"az":"Tarixi karvansaraya iki dəqiqəlik piyada məsafədə mənzil. Şəhərin əsas yerlərinə yaxın, işgüzar və qısa səfərlər üçün rahat mənzil.","en":"An apartment a two-minute walk from the historic caravanserai. Close to the city''s highlights and comfortable for business or short trips.","ru":"Апартаменты в двух минутах ходьбы от исторического караван-сарая. Рядом с главными местами города — удобно для деловых и коротких поездок."}'::jsonb, 'sheki', 'apartment', 75, 3, 1, 2, 1, array['weekend']::text[], 'Kənan', 'https://i.pravatar.cc/160?img=7', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2021, 4.74, false, true, 100, true, 2) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000f', 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=75', '{"az":"Mənzilin qonaq otağı","en":"Apartment living area","ru":"Гостиная апартаментов"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000f', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000f', 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000f', 'https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-00000000000f', 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=75', '{"az":"Mənzilin qonaq otağı","en":"Apartment living area","ru":"Гостиная апартаментов"}'::jsonb, 4);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000f', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000f', 'ac');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000f', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-00000000000f', 'workspace');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000008d', '11111111-0000-4000-8000-00000000000f', 'Sabina', 'https://i.pravatar.cc/120?img=41', 5, '{"az":"Sakit yer, yaxşı internet — iş üçün də əla seçimdir.","en":"Quiet place with good Wi-Fi — great for remote work too.","ru":"Тихо и хороший Wi-Fi — отлично и для удалённой работы."}'::jsonb, '2026-03-15');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000008e', '11111111-0000-4000-8000-00000000000f', 'Tural', 'https://i.pravatar.cc/120?img=15', 5, '{"az":"Qiymətinə görə çox dəyərli məkandır.","en":"Excellent value for the price.","ru":"Отличное соотношение цены и качества."}'::jsonb, '2026-07-16');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-00000000008f', '11111111-0000-4000-8000-00000000000f', 'Günel', 'https://i.pravatar.cc/120?img=48', 5, '{"az":"Mənzərə möhtəşəm idi, səhər qəhvəsi ayrı ləzzət verdi.","en":"The view was stunning — morning coffee felt special.","ru":"Потрясающий вид, утренний кофе был особенным."}'::jsonb, '2026-11-17');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000010', 'sheki-walnut-villa', '{"az":"Şəki Qoz Villası","en":"Sheki Walnut Villa","ru":"Ореховая вилла в Шеки"}'::jsonb, '{"az":"Qoz ağacları arasında, Qafqaz dağlarına baxan hovuzlu villa. Geniş otaqlar, rahat istirahət zonası və ailə ilə keçirmək üçün ideal məkan.","en":"A pool villa among walnut trees, facing the Caucasus. Spacious rooms, a relaxed lounge area and plenty of space for a family stay.","ru":"Вилла с бассейном среди ореховых деревьев с видом на Кавказ. Просторные комнаты, зона отдыха и много места для семейного отдыха."}'::jsonb, 'sheki', 'villa', 240, 8, 4, 5, 3, array['family','views']::text[], 'Tamilla', 'https://i.pravatar.cc/160?img=20', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2022, 4.87, false, true, 80, false, 3) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000010', 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=75', '{"az":"Villanın xarici görünüşü","en":"Villa exterior","ru":"Вид виллы снаружи"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000010', 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000010', 'https://images.unsplash.com/photo-1615874959474-d609969a20ed?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000010', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000010', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000010', 'pool');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000010', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000010', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000010', 'mountain_view');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000010', 'garden');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000010', 'bbq');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000010', 'ac');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000097', '11111111-0000-4000-8000-000000000010', 'Rashad', 'https://i.pravatar.cc/120?img=53', 5, '{"az":"Mətbəx tam təchiz olunmuşdu, özümüz yemək bişirdik.","en":"The kitchen was fully equipped, so we cooked ourselves.","ru":"Кухня полностью оборудована, готовили сами."}'::jsonb, '2026-04-16');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000098', '11111111-0000-4000-8000-000000000010', 'Anna', 'https://i.pravatar.cc/120?img=26', 5, '{"az":"Ev sahibi çox qayğıkeş idi, hər sualımıza tez cavab verdi.","en":"The host was very caring and answered every question quickly.","ru":"Хозяин очень внимательный, быстро отвечал на все вопросы."}'::jsonb, '2026-08-17');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-000000000099', '11111111-0000-4000-8000-000000000010', 'David', 'https://i.pravatar.cc/120?img=68', 4, '{"az":"Sakit yer, yaxşı internet — iş üçün də əla seçimdir.","en":"Quiet place with good Wi-Fi — great for remote work too.","ru":"Тихо и хороший Wi-Fi — отлично и для удалённой работы."}'::jsonb, '2026-12-18');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000011', 'shamakhi-sky-chalet', '{"az":"Şamaxı Səma Şalesi","en":"Shamakhi Sky Chalet","ru":"Небесное шале в Шамахы"}'::jsonb, '{"az":"Pirqulu rəsədxanası yolunda, gecə səmasını izləmək üçün şale. Taxta interyer, isti atmosfer və hər səhər dağ mənzərəsi.","en":"A chalet on the Pirgulu observatory road, made for night skies. Timber interiors, a warm atmosphere and mountain views every morning.","ru":"Шале на дороге к обсерватории Пиркули — для ночного неба. Деревянный интерьер, уютная атмосфера и вид на горы каждое утро."}'::jsonb, 'shamakhi', 'chalet', 155, 5, 2, 3, 2, array['views','weekend']::text[], 'Ruslan', 'https://i.pravatar.cc/160?img=65', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2023, 4.91, true, true, 60, false, 4) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000011', 'https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=75', '{"az":"Dağ şalesi","en":"Mountain chalet","ru":"Горное шале"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000011', 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000011', 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000011', 'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000011', 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=75', '{"az":"Dağ şalesi","en":"Mountain chalet","ru":"Горное шале"}'::jsonb, 4);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000011', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000011', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000011', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000011', 'mountain_view');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000011', 'fireplace');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000011', 'balcony');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000a1', '11111111-0000-4000-8000-000000000011', 'Aysel', 'https://i.pravatar.cc/120?img=47', 5, '{"az":"Ev şəkillərdəki kimi təmiz və rahat idi. Yenə gələcəyik!","en":"Just as clean and cosy as the photos. We''ll be back!","ru":"Чисто и уютно, как на фото. Обязательно вернёмся!"}'::jsonb, '2026-05-17');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000a2', '11111111-0000-4000-8000-000000000011', 'Murad', 'https://i.pravatar.cc/120?img=12', 5, '{"az":"Ailəmizlə çox rahat qaldıq, uşaqlar üçün də uyğun idi.","en":"Very comfortable for our family, and great for the kids.","ru":"Очень комфортно всей семьёй, детям тоже понравилось."}'::jsonb, '2026-09-18');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000a3', '11111111-0000-4000-8000-000000000011', 'Leyla', 'https://i.pravatar.cc/120?img=45', 5, '{"az":"Mətbəx tam təchiz olunmuşdu, özümüz yemək bişirdik.","en":"The kitchen was fully equipped, so we cooked ourselves.","ru":"Кухня полностью оборудована, готовили сами."}'::jsonb, '2026-01-19');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000012', 'shamakhi-vineyard-garden-house', '{"az":"Şamaxı Üzüm Bağı Evi","en":"Shamakhi Vineyard Garden House","ru":"Дом среди виноградников Шамахы"}'::jsonb, '{"az":"Üzüm bağlarının arasında, kölgəli eyvanı olan ev. Meyvə bağı, sakit həyət və açıq havada yemək üçün rahat guşə.","en":"A house among vineyards with a shaded veranda. A fruit garden, a quiet yard and a cosy corner for meals outdoors.","ru":"Дом среди виноградников с тенистой верандой. Фруктовый сад, тихий двор и уютный уголок для обедов на свежем воздухе."}'::jsonb, 'shamakhi', 'garden', 105, 6, 3, 3, 2, array['countryside','family']::text[], 'Gülnar', 'https://i.pravatar.cc/160?img=43', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2024, 4.82, false, true, 40, false, 4) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000012', 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1200&q=75', '{"az":"Bağ evi və həyət","en":"Garden house and yard","ru":"Садовый дом и двор"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000012', 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000012', 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000012', 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000012', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000012', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000012', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000012', 'garden');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000012', 'bbq');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000012', 'balcony');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000ab', '11111111-0000-4000-8000-000000000012', 'Elvin', 'https://i.pravatar.cc/120?img=33', 5, '{"az":"Mənzərə möhtəşəm idi, səhər qəhvəsi ayrı ləzzət verdi.","en":"The view was stunning — morning coffee felt special.","ru":"Потрясающий вид, утренний кофе был особенным."}'::jsonb, '2026-06-18');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000ac', '11111111-0000-4000-8000-000000000012', 'Nigar', 'https://i.pravatar.cc/120?img=44', 5, '{"az":"Yer bir az uzaqda idi, amma təbiət buna dəyər.","en":"A bit remote, but the nature makes it worth it.","ru":"Немного далеко, но природа того стоит."}'::jsonb, '2026-10-19');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000ad', '11111111-0000-4000-8000-000000000012', 'Kamran', 'https://i.pravatar.cc/120?img=59', 5, '{"az":"Ev şəkillərdəki kimi təmiz və rahat idi. Yenə gələcəyik!","en":"Just as clean and cosy as the photos. We''ll be back!","ru":"Чисто и уютно, как на фото. Обязательно вернёмся!"}'::jsonb, '2026-02-20');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000013', 'pirgulu-forest-aframe', '{"az":"Pirqulu Meşə A-Frame","en":"Pirgulu Forest A-Frame","ru":"Лесной A-frame в Пиркули"}'::jsonb, '{"az":"Pirqulu meşəsində, böyük şüşə fasadlı A-frame. Üçbucaq formalı memarlıq, böyük pəncərələr və təbiətlə iç-içə gecələr.","en":"An A-frame with a full glass façade in the Pirgulu forest. Triangular architecture, tall windows and nights surrounded by nature.","ru":"A-frame со стеклянным фасадом в лесу Пиркули. Треугольная архитектура, высокие окна и ночи наедине с природой."}'::jsonb, 'shamakhi', 'aframe', 120, 4, 1, 2, 1, array['views','countryside']::text[], 'Samir', 'https://i.pravatar.cc/160?img=3', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2016, 4.79, false, true, 25, false, 5) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000013', 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1200&q=75', '{"az":"A-çərçivəli ev","en":"A-frame cabin","ru":"Домик A-frame"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000013', 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000013', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000013', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000013', 'https://images.unsplash.com/photo-1520608421741-68228b76b6df?auto=format&fit=crop&w=1200&q=75', '{"az":"A-çərçivəli ev","en":"A-frame cabin","ru":"Домик A-frame"}'::jsonb, 4);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000013', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000013', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000013', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000013', 'mountain_view');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000013', 'fireplace');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000b5', '11111111-0000-4000-8000-000000000013', 'Sabina', 'https://i.pravatar.cc/120?img=41', 5, '{"az":"Sakit yer, yaxşı internet — iş üçün də əla seçimdir.","en":"Quiet place with good Wi-Fi — great for remote work too.","ru":"Тихо и хороший Wi-Fi — отлично и для удалённой работы."}'::jsonb, '2026-07-19');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000b6', '11111111-0000-4000-8000-000000000013', 'Tural', 'https://i.pravatar.cc/120?img=15', 5, '{"az":"Qiymətinə görə çox dəyərli məkandır.","en":"Excellent value for the price.","ru":"Отличное соотношение цены и качества."}'::jsonb, '2026-11-20');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000b7', '11111111-0000-4000-8000-000000000013', 'Günel', 'https://i.pravatar.cc/120?img=48', 4, '{"az":"Mənzərə möhtəşəm idi, səhər qəhvəsi ayrı ləzzət verdi.","en":"The view was stunning — morning coffee felt special.","ru":"Потрясающий вид, утренний кофе был особенным."}'::jsonb, '2026-03-21');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000014', 'shamakhi-hilltop-villa', '{"az":"Şamaxı Təpə Villası","en":"Shamakhi Hilltop Villa","ru":"Вилла на холме в Шамахы"}'::jsonb, '{"az":"Təpənin zirvəsində, sonsuzluq hovuzlu böyük ailə villası. Geniş otaqlar, rahat istirahət zonası və ailə ilə keçirmək üçün ideal məkan.","en":"A large family villa with an infinity pool on top of a hill. Spacious rooms, a relaxed lounge area and plenty of space for a family stay.","ru":"Большая семейная вилла с инфинити-бассейном на вершине холма. Просторные комнаты, зона отдыха и много места для семейного отдыха."}'::jsonb, 'shamakhi', 'villa', 320, 10, 5, 6, 4, array['family','views','weekend']::text[], 'Nərmin', 'https://i.pravatar.cc/160?img=31', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2017, 4.9, false, true, 150, true, 3) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000014', 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=75', '{"az":"Villanın xarici görünüşü","en":"Villa exterior","ru":"Вид виллы снаружи"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000014', 'https://images.unsplash.com/photo-1486304873000-235643847519?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000014', 'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000014', 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000014', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000014', 'pool');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000014', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000014', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000014', 'mountain_view');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000014', 'garden');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000014', 'bbq');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000014', 'ac');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000014', 'workspace');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000bf', '11111111-0000-4000-8000-000000000014', 'Rashad', 'https://i.pravatar.cc/120?img=53', 5, '{"az":"Mətbəx tam təchiz olunmuşdu, özümüz yemək bişirdik.","en":"The kitchen was fully equipped, so we cooked ourselves.","ru":"Кухня полностью оборудована, готовили сами."}'::jsonb, '2026-08-20');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000c0', '11111111-0000-4000-8000-000000000014', 'Anna', 'https://i.pravatar.cc/120?img=26', 5, '{"az":"Ev sahibi çox qayğıkeş idi, hər sualımıza tez cavab verdi.","en":"The host was very caring and answered every question quickly.","ru":"Хозяин очень внимательный, быстро отвечал на все вопросы."}'::jsonb, '2026-12-21');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000c1', '11111111-0000-4000-8000-000000000014', 'David', 'https://i.pravatar.cc/120?img=68', 5, '{"az":"Sakit yer, yaxşı internet — iş üçün də əla seçimdir.","en":"Quiet place with good Wi-Fi — great for remote work too.","ru":"Тихо и хороший Wi-Fi — отлично и для удалённой работы."}'::jsonb, '2026-04-22');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000015', 'lankaran-green-escape', '{"az":"Lənkəran Yaşıl Guşə","en":"Lankaran Green Escape","ru":"Зелёный уголок Ленкорани"}'::jsonb, '{"az":"Hirkan meşəsinin yaxınlığında, çay plantasiyasına baxan ev. Ağacların arasında sakitlik, təmiz hava və yürüş cığırlarına yaxınlıq.","en":"A home near the Hyrcanian forest overlooking a tea plantation. Quiet among the trees, fresh air and close to hiking trails.","ru":"Дом у Гирканского леса с видом на чайную плантацию. Тишина среди деревьев, свежий воздух и тропы для походов рядом."}'::jsonb, 'lankaran', 'forest', 100, 4, 2, 2, 1, array['countryside','family']::text[], 'Elşən', 'https://i.pravatar.cc/160?img=51', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2018, 4.84, true, true, 100, false, 5) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000015', 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=1200&q=75', '{"az":"Meşədə istirahət evi","en":"Forest retreat","ru":"Дом в лесу"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000015', 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000015', 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000015', 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000015', 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=75', '{"az":"Meşədə istirahət evi","en":"Forest retreat","ru":"Дом в лесу"}'::jsonb, 4);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000015', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000015', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000015', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000015', 'garden');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000015', 'bbq');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000015', 'ac');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000c9', '11111111-0000-4000-8000-000000000015', 'Aysel', 'https://i.pravatar.cc/120?img=47', 5, '{"az":"Ev şəkillərdəki kimi təmiz və rahat idi. Yenə gələcəyik!","en":"Just as clean and cosy as the photos. We''ll be back!","ru":"Чисто и уютно, как на фото. Обязательно вернёмся!"}'::jsonb, '2026-09-21');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000ca', '11111111-0000-4000-8000-000000000015', 'Murad', 'https://i.pravatar.cc/120?img=12', 5, '{"az":"Ailəmizlə çox rahat qaldıq, uşaqlar üçün də uyğun idi.","en":"Very comfortable for our family, and great for the kids.","ru":"Очень комфортно всей семьёй, детям тоже понравилось."}'::jsonb, '2026-01-22');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000cb', '11111111-0000-4000-8000-000000000015', 'Leyla', 'https://i.pravatar.cc/120?img=45', 5, '{"az":"Mətbəx tam təchiz olunmuşdu, özümüz yemək bişirdik.","en":"The kitchen was fully equipped, so we cooked ourselves.","ru":"Кухня полностью оборудована, готовили сами."}'::jsonb, '2026-05-23');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000016', 'caspian-shore-villa-lankaran', '{"az":"Xəzər Sahili Villası","en":"Caspian Shore Villa","ru":"Вилла на берегу Каспия"}'::jsonb, '{"az":"Dənizə 200 metr məsafədə, sitrus bağlı villa. Geniş otaqlar, rahat istirahət zonası və ailə ilə keçirmək üçün ideal məkan.","en":"A villa with a citrus garden, 200 metres from the sea. Spacious rooms, a relaxed lounge area and plenty of space for a family stay.","ru":"Вилла с цитрусовым садом в 200 метрах от моря. Просторные комнаты, зона отдыха и много места для семейного отдыха."}'::jsonb, 'lankaran', 'villa', 260, 8, 4, 4, 3, array['family','weekend']::text[], 'Fəxri', 'https://i.pravatar.cc/160?img=54', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2019, 4.88, false, true, 80, false, 3) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000016', 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=75', '{"az":"Villanın xarici görünüşü","en":"Villa exterior","ru":"Вид виллы снаружи"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000016', 'https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000016', 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000016', 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000016', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000016', 'pool');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000016', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000016', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000016', 'ac');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000016', 'garden');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000016', 'bbq');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000016', 'balcony');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000d3', '11111111-0000-4000-8000-000000000016', 'Elvin', 'https://i.pravatar.cc/120?img=33', 5, '{"az":"Mənzərə möhtəşəm idi, səhər qəhvəsi ayrı ləzzət verdi.","en":"The view was stunning — morning coffee felt special.","ru":"Потрясающий вид, утренний кофе был особенным."}'::jsonb, '2026-10-22');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000d4', '11111111-0000-4000-8000-000000000016', 'Nigar', 'https://i.pravatar.cc/120?img=44', 5, '{"az":"Yer bir az uzaqda idi, amma təbiət buna dəyər.","en":"A bit remote, but the nature makes it worth it.","ru":"Немного далеко, но природа того стоит."}'::jsonb, '2026-02-23');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000d5', '11111111-0000-4000-8000-000000000016', 'Kamran', 'https://i.pravatar.cc/120?img=59', 4, '{"az":"Ev şəkillərdəki kimi təmiz və rahat idi. Yenə gələcəyik!","en":"Just as clean and cosy as the photos. We''ll be back!","ru":"Чисто и уютно, как на фото. Обязательно вернёмся!"}'::jsonb, '2026-06-24');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000017', 'lankaran-tea-garden-tiny-home', '{"az":"Çay Bağında Kiçik Ev","en":"Tea Garden Tiny Home","ru":"Мини-дом в чайном саду"}'::jsonb, '{"az":"Çay kollarının arasında, cütlüklər üçün sakit kiçik ev. Kompakt, ağıllı planlaşdırılmış və cütlüklər üçün ideal kiçik ev.","en":"A quiet tiny home for couples between rows of tea bushes. Compact, cleverly planned and ideal for couples.","ru":"Тихий мини-дом для пары среди чайных кустов. Компактный, продуманный дом — идеально для пары."}'::jsonb, 'lankaran', 'tiny', 60, 2, 1, 1, 1, array['countryside']::text[], 'Aytən', 'https://i.pravatar.cc/160?img=39', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2020, 4.72, false, true, 60, false, 5) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000017', 'https://images.unsplash.com/photo-1521401830884-6c03c1c87ebb?auto=format&fit=crop&w=1200&q=75', '{"az":"Kiçik ev","en":"Tiny home","ru":"Мини-дом"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000017', 'https://images.unsplash.com/photo-1567767292278-a4f21aa2d36e?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000017', 'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000017', 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000017', 'https://images.unsplash.com/photo-1475855581690-80accde3ae2b?auto=format&fit=crop&w=1200&q=75', '{"az":"Kiçik ev","en":"Tiny home","ru":"Мини-дом"}'::jsonb, 4);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000017', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000017', 'parking');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000017', 'garden');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000017', 'ac');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000dd', '11111111-0000-4000-8000-000000000017', 'Sabina', 'https://i.pravatar.cc/120?img=41', 5, '{"az":"Sakit yer, yaxşı internet — iş üçün də əla seçimdir.","en":"Quiet place with good Wi-Fi — great for remote work too.","ru":"Тихо и хороший Wi-Fi — отлично и для удалённой работы."}'::jsonb, '2026-11-23');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000de', '11111111-0000-4000-8000-000000000017', 'Tural', 'https://i.pravatar.cc/120?img=15', 5, '{"az":"Qiymətinə görə çox dəyərli məkandır.","en":"Excellent value for the price.","ru":"Отличное соотношение цены и качества."}'::jsonb, '2026-03-24');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000df', '11111111-0000-4000-8000-000000000017', 'Günel', 'https://i.pravatar.cc/120?img=48', 5, '{"az":"Mənzərə möhtəşəm idi, səhər qəhvəsi ayrı ləzzət verdi.","en":"The view was stunning — morning coffee felt special.","ru":"Потрясающий вид, утренний кофе был особенным."}'::jsonb, '2026-07-25');
insert into public.listings (id, slug, title, description, region, type, price_per_night, max_guests, bedrooms, beds, bathrooms, tags, host_name, host_avatar, host_bio, host_since, rating, is_featured, is_active, wifi_mbps, has_desk, quiet_score) values ('11111111-0000-4000-8000-000000000018', 'lankaran-city-apartment', '{"az":"Lənkəran Mərkəz Mənzili","en":"Lankaran City Apartment","ru":"Апартаменты в центре Ленкорани"}'::jsonb, '{"az":"Şəhər mərkəzində, mayak və bazara yaxın mənzil. Şəhərin əsas yerlərinə yaxın, işgüzar və qısa səfərlər üçün rahat mənzil.","en":"A central apartment near the lighthouse and the bazaar. Close to the city''s highlights and comfortable for business or short trips.","ru":"Апартаменты в центре рядом с маяком и базаром. Рядом с главными местами города — удобно для деловых и коротких поездок."}'::jsonb, 'lankaran', 'apartment', 70, 4, 2, 2, 1, array['weekend']::text[], 'Cavid', 'https://i.pravatar.cc/160?img=6', '{"az":"Qonaqlarını yerli kimi qarşılamağı sevən farazi ev sahibi. Ən yaxşı restoranları və gəzinti yerlərini məsləhət görür.","en":"A fictional host who loves welcoming guests like locals and shares tips on the best food and walks nearby.","ru":"Вымышленный хозяин, который любит принимать гостей как местных и советует лучшие места и маршруты рядом."}'::jsonb, 2021, 4.66, false, true, 40, false, 2) on conflict (id) do update set slug = excluded.slug, title = excluded.title, description = excluded.description, price_per_night = excluded.price_per_night, wifi_mbps = excluded.wifi_mbps, has_desk = excluded.has_desk, quiet_score = excluded.quiet_score;
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000018', 'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1200&q=75', '{"az":"Mənzilin qonaq otağı","en":"Apartment living area","ru":"Гостиная апартаментов"}'::jsonb, 0);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000018', 'https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=1200&q=75', '{"az":"Qonaq otağı","en":"Living room","ru":"Гостиная"}'::jsonb, 1);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000018', 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=75', '{"az":"Yataq otağı","en":"Bedroom","ru":"Спальня"}'::jsonb, 2);
insert into public.listing_images (listing_id, url, alt, position) values ('11111111-0000-4000-8000-000000000018', 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=75', '{"az":"Əlavə görüntü","en":"Additional view","ru":"Дополнительный вид"}'::jsonb, 3);
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000018', 'wifi');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000018', 'ac');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000018', 'kitchen');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000018', 'balcony');
insert into public.listing_amenities (listing_id, amenity_code) values ('11111111-0000-4000-8000-000000000018', 'parking');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000e7', '11111111-0000-4000-8000-000000000018', 'Rashad', 'https://i.pravatar.cc/120?img=53', 5, '{"az":"Mətbəx tam təchiz olunmuşdu, özümüz yemək bişirdik.","en":"The kitchen was fully equipped, so we cooked ourselves.","ru":"Кухня полностью оборудована, готовили сами."}'::jsonb, '2026-12-24');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000e8', '11111111-0000-4000-8000-000000000018', 'Anna', 'https://i.pravatar.cc/120?img=26', 5, '{"az":"Ev sahibi çox qayğıkeş idi, hər sualımıza tez cavab verdi.","en":"The host was very caring and answered every question quickly.","ru":"Хозяин очень внимательный, быстро отвечал на все вопросы."}'::jsonb, '2026-04-25');
insert into public.reviews (id, listing_id, author_name, author_avatar, rating, comment, created_at) values ('00000000-0000-4000-8000-0000000000e9', '11111111-0000-4000-8000-000000000018', 'David', 'https://i.pravatar.cc/120?img=68', 5, '{"az":"Sakit yer, yaxşı internet — iş üçün də əla seçimdir.","en":"Quiet place with good Wi-Fi — great for remote work too.","ru":"Тихо и хороший Wi-Fi — отлично и для удалённой работы."}'::jsonb, '2026-08-26');
commit;
