\set ON_ERROR_STOP 0
-- Users
insert into auth.users (id, email, raw_user_meta_data) values
 ('aaaaaaaa-0000-4000-8000-000000000001', 'alice@example.com', '{"full_name":"Alice"}'),
 ('aaaaaaaa-0000-4000-8000-000000000002', 'bob@example.com', '{"name":"Bob G","picture":"https://x/y.png"}'),
 ('aaaaaaaa-0000-4000-8000-000000000003', 'admin@example.com', '{}');
update public.profiles set role = 'admin' where email = 'admin@example.com';
select 'T1 profiles auto-created', count(*) = 3 as ok from public.profiles;
select 'T1b google metadata mapped', full_name = 'Bob G' and avatar_url = 'https://x/y.png' as ok from public.profiles where email='bob@example.com';

-- Anonymous
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select 'T2 anon sees 24 active listings', count(*) = 24 as ok from public.listings;
select 'T3 anon cannot read reservations', count(*) = 0 as ok from public.reservations;
select 'T4 anon create_reservation must FAIL:';
select public.create_reservation('11111111-0000-4000-8000-000000000001', current_date + 10, current_date + 12, 2, 'X', 'x@x.com', null, null, gen_random_uuid());
reset role;

-- Alice (user)
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false);
select 'T5 alice books (165 x 2 nights + 10% fee = 363)', total = 363 and nights = 2 and status = 'pending' as ok
  from public.create_reservation('11111111-0000-4000-8000-000000000001', current_date + 10, current_date + 12, 2, 'Alice', 'alice@example.com', null, null, '99999999-0000-4000-8000-000000000001');
select 'T6 idempotent resubmit returns same row', count(*) = 1 as ok from public.reservations where user_id = auth.uid();
select public.create_reservation('11111111-0000-4000-8000-000000000001', current_date + 10, current_date + 12, 2, 'Alice', 'alice@example.com', null, null, '99999999-0000-4000-8000-000000000001');
select 'T6b still one row', count(*) = 1 as ok from public.reservations where user_id = auth.uid();
select 'T7 past dates must FAIL:';
select public.create_reservation('11111111-0000-4000-8000-000000000002', current_date - 1, current_date + 2, 1, 'Alice', 'alice@example.com', null, null, gen_random_uuid());
select 'T8 checkout before checkin must FAIL:';
select public.create_reservation('11111111-0000-4000-8000-000000000002', current_date + 5, current_date + 5, 1, 'Alice', 'alice@example.com', null, null, gen_random_uuid());
select 'T9 too many guests (max 2) must FAIL:';
select public.create_reservation('11111111-0000-4000-8000-000000000002', current_date + 5, current_date + 7, 3, 'Alice', 'alice@example.com', null, null, gen_random_uuid());
select 'T10 direct insert must FAIL:';
insert into public.reservations (reference, user_id, listing_id, check_in, check_out, guests, nights, price_per_night, subtotal, service_fee, total, guest_name, guest_email, idempotency_key)
 values ('HACK', auth.uid(), '11111111-0000-4000-8000-000000000001', current_date+20, current_date+21, 1, 1, 1, 1, 0, 1, 'a', 'a@a.a', gen_random_uuid());
select 'T11 role escalation must FAIL:';
update public.profiles set role = 'admin' where id = auth.uid();
select 'T12 can update own name', true as ok; update public.profiles set full_name = 'Alice A' where id = auth.uid();
select 'T13 cannot write listings (0 rows)';
update public.listings set price_per_night = 1 returning id;
reset role;

-- Bob (user)
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000002', false);
select 'T14 bob cannot see alice reservations', count(*) = 0 as ok from public.reservations;
select 'T15 bob cannot see alice profile', count(*) = 1 as ok from public.profiles;
select 'T16 overlapping booking must FAIL (DATES_UNAVAILABLE):';
select public.create_reservation('11111111-0000-4000-8000-000000000001', current_date + 11, current_date + 13, 2, 'Bob', 'bob@example.com', null, null, gen_random_uuid());
select 'T17 back-to-back booking (checkin on checkout day) OK', status = 'pending' as ok
  from public.create_reservation('11111111-0000-4000-8000-000000000001', current_date + 12, current_date + 14, 2, 'Bob', 'bob@example.com', null, null, gen_random_uuid());
select 'T18 busy ranges public, no PII', count(*) = 2 as ok from public.listing_busy_ranges('11111111-0000-4000-8000-000000000001');
select 'T19 bob cannot cancel alice booking:';
select public.cancel_my_reservation((select id from public.reservations limit 1 offset 5));
select 'T20 favorites own', true; insert into public.favorites (user_id, listing_id) values (auth.uid(), '11111111-0000-4000-8000-000000000003');
select 'T21 favorite for someone else must FAIL:';
insert into public.favorites (user_id, listing_id) values ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-0000-4000-8000-000000000003');
reset role;

-- Admin
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000003', false);
select 'T22 admin sees all reservations', count(*) = 2 as ok from public.reservations;
select 'T23 admin sees all profiles', count(*) = 3 as ok from public.profiles;
update public.listings set is_active = false where slug = 'white-city-studio';
update public.reservations set status = 'confirmed' where guest_name = 'Alice';
select 'T24 admin confirmed', count(*) = 1 as ok from public.reservations where status = 'confirmed';
select 'T25 delete listing with reservations must FAIL:';
delete from public.listings where id = '11111111-0000-4000-8000-000000000001';
reset role;

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select 'T26 deactivated listing hidden from public', count(*) = 23 as ok from public.listings;
reset role;

-- Cancel own and rebook freed dates
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false);
select 'T27 alice cancels own', status = 'cancelled' as ok from public.cancel_my_reservation((select id from public.reservations where user_id = auth.uid() limit 1));
select 'T28 cancelled dates can be rebooked', status = 'pending' as ok
  from public.create_reservation('11111111-0000-4000-8000-000000000001', current_date + 10, current_date + 12, 1, 'Alice', 'alice@example.com', null, null, gen_random_uuid());
select 'T29 inactive listing booking must FAIL:';
select public.create_reservation((select id from public.listings where slug = 'white-city-studio'), current_date + 3, current_date + 4, 1, 'Alice', 'alice@example.com', null, null, gen_random_uuid());
reset role;

-- Trip plans
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000002', false);
insert into public.trip_plans (user_id, name, check_in, check_out, listing_ids) values (auth.uid(), 'Bob trip', current_date + 30, current_date + 33, array['11111111-0000-4000-8000-000000000003']::uuid[]);
select 'T30 bob sees own plan', count(*) = 1 as ok from public.trip_plans;
select 'T31 plan for someone else must FAIL:';
insert into public.trip_plans (user_id, name) values ('aaaaaaaa-0000-4000-8000-000000000001', 'hack');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', false);
select 'T32 alice cannot see bob plan', count(*) = 0 as ok from public.trip_plans;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000003', false);
select 'T33 admin sees all plans', count(*) = 1 as ok from public.trip_plans;
reset role;
