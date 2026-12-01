-- ══════════════════════════════════════════════════════════
-- RLS + double-booking proof tests. Run as different roles.
-- Honest method: Supabase SQL Editor lets you run as `anon`,
-- `authenticated` (non-admin) and `service_role`.
-- ══════════════════════════════════════════════════════════

-- 1) Anonymous CANNOT read bookings ─────────────────────
-- Run with role: anon
-- set role anon;
select * from public.bookings limit 1;
-- EXPECTED: 0 rows (policy blocks; no error, just empty).

-- 2) Anonymous CANNOT edit rooms ────────────────────────
-- set role anon;
update public.rooms set price_pkr = 1 where slug = 'deluxe-king-garden';
-- EXPECTED: ERROR 42501 new row violates row-level security policy.

-- 3) Anonymous CANNOT approve reviews ───────────────────
-- set role anon;
update public.reviews set status = 'approved' where status = 'pending';
-- EXPECTED: ERROR 42501.

-- 4) Logged-in NON-admin cannot either ──────────────────
-- Log in as any normal user (not in admin_users), then:
select public.is_admin();           -- EXPECTED: false
select * from public.bookings;      -- EXPECTED: 0 rows
update public.rooms set price_pkr = 1 where slug = 'deluxe-king-garden';
-- EXPECTED: ERROR 42501.

-- 5) Admin CAN ──────────────────────────────────────────
-- Log in as admin_users member:
select public.is_admin();           -- EXPECTED: true
select count(*) from public.bookings;

-- 6) Double booking is REJECTED by the database ─────────
-- Pick a real room id first:
-- select id, slug from public.rooms limit 3;
-- Then as service_role (or admin), insert twice overlapping:
insert into public.bookings (room_id, check_in, check_out, guests, name, phone, status)
values ('[ROOM_UUID_1]', '2026-12-20', '2026-12-22', 2, 'Test One', '03010000001', 'confirmed');
insert into public.bookings (room_id, check_in, check_out, guests, name, phone, status)
values ('[ROOM_UUID_1]', '2026-12-21', '2026-12-23', 2, 'Test Two', '03010000002', 'confirmed');
-- EXPECTED second insert: ERROR 23P01 exclusion constraint "no_overlapping_bookings".
-- Cleanup:
-- delete from public.bookings where phone in ('03010000001','03010000002');

-- 7) Status forcing ─────────────────────────────────────
-- As anon, try to sneak status=approved:
insert into public.reviews (name, rating, body, status) values ('Hacker', 5, 'Trying to approve myself, this is long enough.', 'approved') returning status;
-- EXPECTED: status comes back 'pending' (trigger rewrote it).
-- delete from public.reviews where name = 'Hacker';

-- 8) XSS is stored as plain text ────────────────────────
insert into public.reviews (name, rating, body) values ('<script>alert(1)</script>', 5, '<script>alert(1)</script> hello, this is a real review text.') returning id, name, body;
-- EXPECTED: row stores the literal string. Frontend renders with textContent/React escaping,
-- so the browser shows "<script>alert(1)</script>" as text and NEVER executes it.
