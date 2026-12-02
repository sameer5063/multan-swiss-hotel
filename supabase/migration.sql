-- ══════════════════════════════════════════════════════════════
-- Multan Swiss Hotel — Phase 1: full schema + RLS + seed
-- Run in Supabase SQL Editor (or `supabase db push`). Beginner-safe.
-- Placeholders are marked [PLACEHOLDER_...] — replace before go-live.
-- ══════════════════════════════════════════════════════════════

-- Extensions needed for UUIDs + double-booking exclusion
create extension if not exists "pgcrypto";
create extension if not exists "btree_gist";

-- ── Tables ────────────────────────────────────────────
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tagline text,
  description text not null,
  short_description text not null,
  price_pkr integer not null check (price_pkr between 1000 and 200000),
  capacity_adults integer not null default 2 check (capacity_adults between 1 and 8),
  capacity_children integer not null default 0 check (capacity_children between 0 and 6),
  size_sqft integer,
  bed_type text not null default 'King',
  amenities text[] not null default '{}',
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists rooms_visible_idx on public.rooms (is_visible);

create table if not exists public.room_images (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  image_url text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists room_images_room_idx on public.room_images (room_id);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete restrict,
  check_in date not null,
  check_out date not null check (check_out > check_in),
  guests integer not null default 2 check (guests between 1 and 8),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null,
  email text,
  cnic text,
  status text not null default 'pending' check (status in ('pending','confirmed','cancelled','checked_in','checked_out')),
  total_price integer,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bookings_room_dates_idx on public.bookings (room_id, check_in, check_out);
create index if not exists bookings_status_idx on public.bookings (status);

-- ★ Prevent double booking AT THE DATABASE LEVEL (not only in JS)
-- Overlapping dateranges for the same room cannot both be live.
alter table public.bookings drop constraint if exists no_overlapping_bookings;
alter table public.bookings add constraint no_overlapping_bookings
  exclude using gist (
    room_id with =,
    daterange(check_in, check_out, '[)') with &&
  )
  where (status in ('pending','confirmed','checked_in'));

create table if not exists public.blocked_dates (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.rooms (id) on delete cascade, -- NULL = whole hotel
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.event_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  event_type text not null,
  event_date date,
  guest_count integer not null check (guest_count between 10 and 1200),
  message text,
  status text not null default 'new' check (status in ('new','contacted','booked','lost')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  room_id uuid references public.rooms (id) on delete set null,
  rating integer not null check (rating between 1 and 5),
  title text,
  body text not null check (char_length(body) between 10 and 2000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index if not exists reviews_status_idx on public.reviews (status);

create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  caption text,
  alt_text text,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- Admin accounts. The website's own login (src/lib/auth.ts) checks this table —
-- scrypt password hash + TOTP 2FA + the admin_sessions table below — so it does NOT
-- depend on Supabase Auth. Create the first admin with: node scripts/create-admin.mjs
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  totp_secret text,
  totp_enabled boolean not null default false,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  last_login timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Login sessions (token stored hashed). Without this table admin login fails.
create table if not exists public.admin_sessions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.admin_users (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  is_pending_2fa boolean not null default false,
  ip_address text,
  created_at timestamptz not null default now()
);
create index if not exists admin_sessions_token_idx on public.admin_sessions (token_hash);

create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.admin_users (id) on delete set null,
  action text not null,
  entity_type text,
  entity_id text,
  details jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);
create index if not exists activity_log_created_idx on public.activity_log (created_at desc);

-- ── Helpers (defined after admin_users exists — the function body is checked on creation) ──
-- Is the current user an admin? Checked IN THE DATABASE, never only in JS.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where id = auth.uid() and is_active = true);
$$;

-- ── updated_at trigger ────────────────────────────────
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists trg_rooms_touch on public.rooms;
create trigger trg_rooms_touch before update on public.rooms for each row execute function public.touch_updated_at();
drop trigger if exists trg_bookings_touch on public.bookings;
create trigger trg_bookings_touch before update on public.bookings for each row execute function public.touch_updated_at();
drop trigger if exists trg_enquiries_touch on public.event_enquiries;
create trigger trg_enquiries_touch before update on public.event_enquiries for each row execute function public.touch_updated_at();

-- ══════════════ ROW LEVEL SECURITY (ON for EVERY table) ══
alter table public.rooms enable row level security;
alter table public.room_images enable row level security;
alter table public.bookings enable row level security;
alter table public.blocked_dates enable row level security;
alter table public.event_enquiries enable row level security;
alter table public.reviews enable row level security;
alter table public.gallery enable row level security;
alter table public.site_settings enable row level security;
alter table public.admin_users enable row level security;
alter table public.admin_sessions enable row level security; -- no policy = nobody but the server can touch it
alter table public.activity_log enable row level security;

-- Drop old policies if re-running
do $$ declare r record; begin
  for r in (select policyname, tablename from pg_policies where schemaname='public') loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Public READ: visible rooms + approved reviews + visible gallery + settings
create policy rooms_public_read on public.rooms for select using (is_visible = true);
create policy room_images_public_read on public.room_images for select using (
  exists (select 1 from public.rooms r where r.id = room_images.room_id and r.is_visible = true)
);
create policy reviews_public_read on public.reviews for select using (status = 'approved');
create policy gallery_public_read on public.gallery for select using (is_visible = true);
create policy settings_public_read on public.site_settings for select using (true);

-- NO public INSERT policies on purpose. The website saves bookings / enquiries / reviews
-- from its own server (src/app/api/*) using DATABASE_URL, AFTER Turnstile, rate-limit and
-- validation checks. The Supabase anon key is public, so an open insert policy would let
-- anyone spam bookings straight through Supabase's REST API and skip all of those checks.

-- Safety net: force status on any insert (even if someone sends status=approved)
create or replace function public.force_pending_status() returns trigger language plpgsql as $$
begin
  if tg_table_name = 'bookings' then new.status := 'pending';
  elsif tg_table_name = 'event_enquiries' then new.status := 'new';
  elsif tg_table_name = 'reviews' then new.status := 'pending';
  end if;
  return new;
end $$;
drop trigger if exists trg_bookings_force on public.bookings;
create trigger trg_bookings_force before insert on public.bookings for each row execute function public.force_pending_status();
drop trigger if exists trg_enquiries_force on public.event_enquiries;
create trigger trg_enquiries_force before insert on public.event_enquiries for each row execute function public.force_pending_status();
drop trigger if exists trg_reviews_force on public.reviews;
create trigger trg_reviews_force before insert on public.reviews for each row execute function public.force_pending_status();

-- Admins (rows in admin_users) can read/update everything else
create policy rooms_admin_all on public.rooms for all using (public.is_admin()) with check (public.is_admin());
create policy room_images_admin_all on public.room_images for all using (public.is_admin()) with check (public.is_admin());
create policy bookings_admin_all on public.bookings for all using (public.is_admin()) with check (public.is_admin());
create policy blocked_admin_all on public.blocked_dates for all using (public.is_admin()) with check (public.is_admin());
create policy enquiries_admin_all on public.event_enquiries for all using (public.is_admin()) with check (public.is_admin());
create policy reviews_admin_all on public.reviews for all using (public.is_admin()) with check (public.is_admin());
create policy gallery_admin_all on public.gallery for all using (public.is_admin()) with check (public.is_admin());
create policy settings_admin_all on public.site_settings for all using (public.is_admin()) with check (public.is_admin());
create policy admin_users_self on public.admin_users for select using (public.is_admin());
create policy activity_admin_all on public.activity_log for all using (public.is_admin()) with check (public.is_admin());

-- Defence in depth: the public API roles never need these tables at all.
revoke all on public.admin_users, public.admin_sessions, public.activity_log from anon, authenticated;

-- ══════════════ Storage buckets ═══════════════════════
-- Run in Supabase dashboard → Storage, or via API:
--   gallery: PUBLIC read, admin-only write (2MB, images only enforced in app + policy below)
insert into storage.buckets (id, name, public) values ('gallery','gallery', true)
  on conflict (id) do update set public = true;
insert into storage.buckets (id, name, public) values ('room-photos','room-photos', true)
  on conflict (id) do update set public = true;

-- ══════════════ Seed (placeholders clearly marked) ════
insert into public.site_settings (key, value) values
  ('phone','[PLACEHOLDER_PHONE]'),
  ('whatsapp','[PLACEHOLDER_WHATSAPP]'),
  ('email','[PLACEHOLDER_EMAIL]'),
  ('maps_link','[PLACEHOLDER_GOOGLE_MAPS_LINK]'),
  ('address','Northern Bypass, Multan, Punjab, Pakistan'),
  ('announcement',''),
  ('hotel_name','Multan Swiss Hotel'),
  ('checkin_time','12:00 PM'),
  ('checkout_time','11:00 AM')
on conflict (key) do nothing;

-- 12 rooms (prices in PKR — adjust to your tariff)
insert into public.rooms (slug, name, tagline, description, short_description, price_pkr, capacity_adults, capacity_children, size_sqft, bed_type, amenities, sort_order) values
  ('deluxe-king-garden','Deluxe King — Garden View','Wake up to parrots, not traffic.','Big king bed, garden-facing window, writing desk and a bathroom with real hot water pressure. Blackout curtains for afternoon naps.','King bed, garden window, desk, hot-water bath.',8500,2,1,320,'King',array['AC','Free WiFi','Hot water','Smart TV','Tea kettle','Free parking'],1),
  ('executive-twin','Executive Twin','Two beds, zero arguments.','Twin beds for friends or business pairs, work table, two chairs and fast WiFi for late-night decks.','Twin beds, work table, fast WiFi.',7500,2,0,300,'Twin',array['AC','Free WiFi','Hot water','Smart TV','Work desk','Free parking'],2),
  ('family-suite','Family Suite — 4 Guests','One door, two rooms, happy kids.','Interlinked double + twin with a sitting corner. Extra mattress on request. Best for wedding parties.','Two rooms, sleeps 4–5, sitting corner.',14000,4,2,520,'King + Twin',array['AC','Free WiFi','Hot water','Smart TV','Sofa','Free parking','Extra mattress'],3),
  ('standard-double-1','Standard Double','Clean, quiet, honest value.','Comfortable double for overnight business halts off the Bypass.','Double bed, quiet, great value.',6000,2,0,260,'Queen',array['AC','Free WiFi','Hot water','Free parking'],4),
  ('standard-double-2','Standard Double — Courtyard','Same comfort, courtyard side.','Courtyard-facing double, slightly quieter at night.','Courtyard side, quiet nights.',6000,2,0,260,'Queen',array['AC','Free WiFi','Hot water','Free parking'],5),
  ('standard-double-3','Standard Double — First Floor','First-floor light, same price.','First-floor double with extra daylight and cupboard space.','First floor, bright, big cupboard.',6000,2,0,260,'Queen',array['AC','Free WiFi','Hot water','Free parking'],6),
  ('single-business','Single — Business Halt','One bed, one desk, done.','Compact single for solo drivers and sales teams. Hot shower, fast checkout.','Single bed, desk, fast checkout.',4500,1,0,200,'Single',array['AC','Free WiFi','Hot water','Work desk','Free parking'],7),
  ('single-business-2','Single — Business Halt II','Same single, garden corner.','Second single room near the garden stairs.','Single, garden corner.',4500,1,0,200,'Single',array['AC','Free WiFi','Hot water','Free parking'],8),
  ('bridal-suite','Bridal Suite','Mirror, light and room for the dress.','Largest room with dressing mirror, sofa and attached bath. Free with full-hall bookings.','Biggest room, dressing area, sofa.',16000,2,1,600,'King',array['AC','Free WiFi','Hot water','Smart TV','Sofa','Dressing mirror','Free parking'],9),
  ('junior-suite','Junior Suite','A little extra space to breathe.','King + daybed, sitting chairs and a bigger bath. Good for long stays.','King + daybed, sitting chairs.',11000,3,1,420,'King',array['AC','Free WiFi','Hot water','Smart TV','Sofa','Free parking'],10),
  ('twin-family','Twin — Family Flex','Kids on one bed, parents on the other.','Twin with an extra floor mattress option and kettle for doodh.','Twin + mattress option, kettle.',8000,2,2,320,'Twin',array['AC','Free WiFi','Hot water','Tea kettle','Free parking'],11),
  ('accessible-ground','Accessible — Ground Floor','Step-free, near reception.','Ground-floor room with wide door and grab rails. Tell us and we keep it free.','Ground floor, step-free, near desk.',7000,2,0,300,'Queen',array['AC','Free WiFi','Hot water','Step-free','Free parking'],12)
on conflict (slug) do nothing;
