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
-- EXPECTED: UPDATE 0 (RLS hides the rows, so nothing changes; price stays the same).

-- 3) Anonymous CANNOT approve reviews ───────────────────
-- set role anon;
update public.reviews set status = 'approved' where status = 'pending';
-- EXPECTED: UPDATE 0 (anon cannot even see pending reviews).

-- 4) Logged-in NON-admin cannot either ──────────────────
-- Log in as any normal user (not in admin_users), then:
select public.is_admin();           -- EXPECTED: false
select * from public.bookings;      -- EXPECTED: 0 rows
update public.rooms set price_pkr = 1 where slug = 'deluxe-king-garden';
-- EXPECTED: UPDATE 0.

-- 5) Admin access goes through the website server, not Supabase's REST API ─────
-- The admin panel connects with DATABASE_URL (postgres role, bypasses RLS) after its own
-- password + 2FA login. Through Supabase Auth/REST nobody is an admin:
select public.is_admin();           -- EXPECTED: false (for everyone)
-- Proof the admin tables are sealed from the public API (run as anon):
-- set role anon;
select * from public.admin_users;   -- EXPECTED: ERROR 42501 permission denied
select * from public.admin_sessions;-- EXPECTED: ERROR 42501 permission denied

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

-- 7) Anonymous CANNOT insert directly (must go through the website server) ─────
-- set role anon;
insert into public.bookings (room_id, check_in, check_out, name, phone) values ('[ROOM_UUID_1]','2027-01-10','2027-01-11','Spam','03000000000');
insert into public.reviews (name, rating, body) values ('Spam', 5, 'Direct REST insert should be refused by RLS.');
insert into public.event_enquiries (name, phone, event_type, guest_count) values ('Spam','03000000000','Wedding / Barat',100);
-- EXPECTED: all three ERROR 42501 new row violates row-level security policy.

-- 8) Status forcing (safety-net trigger) ───────────────
-- Run as the SQL Editor default role (postgres), which bypasses RLS:
insert into public.reviews (name, rating, body, status) values ('Hacker', 5, 'Trying to approve myself, this is long enough.', 'approved') returning status;
-- EXPECTED: status comes back 'pending' (trigger rewrote it).
-- delete from public.reviews where name = 'Hacker';

-- 9) XSS is stored as plain text ────────────────────────
insert into public.reviews (name, rating, body) values ('<script>alert(1)</script>', 5, '<script>alert(1)</script> hello, this is a real review text.') returning id, name, body;
-- EXPECTED: row stores the literal string. Frontend renders with textContent/React escaping,
-- so the browser shows "<script>alert(1)</script>" as text and NEVER executes it.
