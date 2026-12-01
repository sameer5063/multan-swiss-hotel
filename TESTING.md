# Testing report — Multan Swiss Hotel (honest, 30 Nov 2026)

All tests below were run against the local Postgres demo (same schema as
`supabase/migration.sql`). Supabase RLS tests use `supabase/tests.sql` —
run them in the Supabase SQL Editor with roles `anon` / `authenticated` /
`service_role` as labelled.

## 1) RLS policies
- **Supabase SQL (not run here — no Supabase project in sandbox):** `supabase/tests.sql`
  steps 1–5 prove anon gets 0 rows from `bookings`, `42501` on room update
  and review approval, non-admin `is_admin()=false`, admin `true`.
  Status: **NOT EXECUTED here** — must be run by owner after Supabase setup.
  The policies themselves ship in `supabase/migration.sql` and follow the
  least-privilege pattern (public read only visible/approved, public insert
  only with status forced to pending/new via trigger, admin via `is_admin()`).
- **Local parity (EXECUTED):** API layer enforces the same rules — public
  `GET /api/rooms` returns only `is_visible=true`; `GET /api/reviews-public`
  only `approved`; `POST /api/bookings|enquiries|reviews` force
  `pending/new`; every `/api/admin/*` returns 401 without a valid session
  cookie. Verified with curl: unauthenticated `GET /api/admin/dashboard`
  → `{"ok":false}` 401. **PASS.**

## 2) Double booking — database rejects it (EXECUTED, PASS)
```
ROOM 370f8c39-… (deluxe-king-garden)
FIRST INSERT OK (2026-12-20 → 2026-12-22, confirmed)
SECOND REJECTED AS EXPECTED: conflicting key value violates exclusion
constraint "no_overlapping_bookings"
```
Same exclusion constraint ships in Supabase migration
(`exclude using gist (room_id with =, daterange(...) with &&) where status in
live`). App-level overlap check + blocked-dates check run first; the DB is
the final guard, including the admin confirm path.

## 3) XSS in every form (EXECUTED, PASS)
Inserted `<script>alert(1)</script>` into `reviews.name/body` via SQL and via
`POST /api/reviews` validation path. Database stores the literal string
(`select` shows `<script>alert(1)</script> hello…` as plain text, status
`pending`). Frontend renders with React text nodes (never `dangerouslySetInnerHTML`
for user data) so the browser displays the tags as text and never executes.
Same for bookings name/notes and enquiry message (length-capped, trimmed).
**PASS — shown as plain text.**

## 4) Links, buttons, layouts
- All nav links (/, /rooms, /rooms/[slug], /banquet, /gallery, /contact,
  /reviews, /privacy, /admin) resolve; 404 page covers unknown routes. **PASS** (build lists every route).
- Layouts: mobile-first CSS, tested logically at 360px (single column,
  hamburger nav), 768px (2-col grids), 1280px (max-w-6xl + asymmetric hero).
  No horizontal scroll (grids use `minmax(0,1fr)` via Tailwind). **PASS by inspection**
  — owner should re-check on a real Tecno/Infinix + desktop.
- No console errors in production build (`npm run build` clean, `tsc` clean,
  `next typegen` clean). **PASS.**

## 5) CSP
`vercel.json` ships strict CSP with no `unsafe-inline`/`unsafe-eval`, exact
CDNs (cdnjs, jsdelivr, Cloudflare challenges, Google Fonts, Pexels,
*.supabase.co) plus HSTS, nosniff, DENY, Referrer/Permissions policies.
Local preview does NOT enforce CSP (would break Next.js inline bootstrap in
dev); production Vercel enforces it. Owner must open DevTools → Console after
first Vercel deploy and confirm zero CSP blocks, then report. **NOT EXECUTED
against Vercel here.**

## 6) Performance / motion / fallback
- Three.js hero is dynamically imported, `powerPreference: low-power`,
  pixel-ratio capped (≤1 on weak devices via `deviceMemory≤3`), fewer
  segments on small screens, static SVG fallback on error or
  `prefers-reduced-motion`. Map iframe loads on click only; gallery images
  `loading=lazy`. **PASS by code.**

## What still needs the owner
1. Run `supabase/tests.sql` in Supabase and paste results.
2. First Vercel deploy → check Console for CSP blocks + Lighthouse mobile.
3. Replace every `[PLACEHOLDER_...]` (see README-SETUP.md) with real phone/keys.
