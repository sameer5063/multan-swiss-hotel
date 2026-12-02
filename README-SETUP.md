# Multan Swiss Hotel — Setup for Beginners (Supabase + Vercel)

This repo runs **two ways**: local demo (Next.js + Postgres, what you see in preview)
and production (Supabase + Vercel, the stack you asked for). Same code, same SQL.

> Public site is `noindex` until you say to remove it (`src/app/layout.tsx` → robots).

## Placeholders you must replace

| Placeholder | Where | What to put |
|---|---|---|
| `[PLACEHOLDER_PHONE]` | Site settings / seed | Hotel front-desk number, e.g. `061 6512345` |
| `[PLACEHOLDER_WHATSAPP]` | Site settings | WhatsApp in intl format, e.g. `923001234567` |
| `[PLACEHOLDER_EMAIL]` | Site settings | e.g. `stay@multanswiss.example` |
| `[PLACEHOLDER_GOOGLE_MAPS_LINK]` | Site settings | Google Maps share URL of the hotel |
| `[PLACEHOLDER_SUPABASE_REF]` / `_SERVICE_ROLE_KEY` | Vercel env | Supabase → Project Settings → API (service role is server-only, used for gallery photo uploads) |
| `[PLACEHOLDER_TURNSTILE_SITE_KEY]` / `_SECRET` | `.env` | From Cloudflare → Turnstile → Add site |
| `[PLACEHOLDER_ADMIN_EMAIL]` / `_PASSWORD` | Command line, once | First admin login — passed to `scripts/create-admin.mjs` (no public sign-up exists) |

Environment variables needed on Vercel (see `.env.example`): `DATABASE_URL`,
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`,
`TURNSTILE_SECRET_KEY`. That is all. The website does **not** use Supabase Auth or the
Supabase browser client, so `NEXT_PUBLIC_SUPABASE_*` keys are not needed.

## 1) Supabase (15 min)

1. Go to **supabase.com → New project** (region Singapore is fastest from Multan). Save the DB password.
2. **SQL Editor → New query** → paste all of `supabase/migration.sql` → **Run**. It creates tables, the anti-double-booking rule, RLS policies, seed rooms + settings.
3. **Connect → Transaction pooler**: copy the connection string (port **6543**), put your DB password in it. This is your `DATABASE_URL` (use the pooler, not the "Direct connection", because Vercel opens many short connections).
4. **Create the first admin** from your own computer (needs Node installed):
   ```bash
   DATABASE_URL="paste-pooler-string" ADMIN_EMAIL="you@example.com" \
   ADMIN_PASSWORD="a-long-password-12-chars-or-more" node scripts/create-admin.mjs
   ```
   The admin login is the website's own (password + authenticator code). It does not use Supabase Auth, so do **not** create users under Authentication.
5. **Authentication → Sign In/Up**: turn OFF "Enable sign ups" (nothing on the site uses Supabase Auth, so nobody should be able to register).
6. Two-factor is turned on inside the site: log in at `/admin` → **Security** tab (see Daily use).
7. **Storage**: buckets `gallery` + `room-photos` are created (public read) by the migration. There are no public upload policies, so only the website server (using the service-role key) can add photos.
8. **Run the proof tests**: open `supabase/tests.sql` and follow it — it shows anon cannot read bookings, edit rooms, approve reviews or insert directly, the admin tables are sealed, double booking is rejected (`23P01`), and XSS is stored as plain text.

## 2) Vercel (10 min)

1. Push this repo to GitHub. **Vercel → Add New → Project → Import**.
2. **Environment Variables**: add the keys listed above (service_role only here — never `NEXT_PUBLIC_`, never in frontend code). Do **not** add `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
3. Deploy. `vercel.json` sends HSTS, `X-Frame-Options: DENY` and `noindex` on `/admin`. The strict Content-Security-Policy (nonce-based, no `unsafe-inline` for scripts) is set per request by `src/proxy.ts` — a fixed header in `vercel.json` cannot work with Next.js because Next needs a fresh nonce on every page.
4. **Cloudflare Turnstile**: create a widget for your domain, paste keys into Vercel envs. Until keys exist, forms still work locally (honeypot + rate limit active) but production must have Turnstile on.
5. Remove `noindex` only when real photos + real phone numbers are in: delete `robots: {index:false}` in `src/app/layout.tsx` and the `<meta name=robots>` there.

## 3) Daily use (for the hotel manager)

- Admin is at `yourdomain.com/admin` — **not linked** from the public site.
- First login → **Security tab → Generate QR → scan → Enable**. From then on every login needs password + 6-digit code.
- Dashboard shows today's check-ins, pending bookings, new enquiries, month occupancy.
- Rooms: change price inline, Hide/Show instantly. Bookings: Confirm/Cancel/Check-in/Check-out, Export CSV. Calendar: block maintenance dates. Gallery: photos compress to WebP ≤2MB in the browser before upload. Reviews: Approve/Reject. Settings: phone/WhatsApp/banner. Everything is written to Activity log. Idle 30 min = auto logout.

## 4) Local demo in this sandbox

```bash
npm install
export DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
npx drizzle-kit push                 # creates tables
node scripts/seed-local.mjs          # rooms, settings, gallery + a local admin (ADMIN_EMAIL / ADMIN_PASSWORD, or defaults)
npm run build && npm start
```

Admin login locally: `ADMIN_EMAIL` / `ADMIN_PASSWORD`, then enable 2FA in the Security tab.
