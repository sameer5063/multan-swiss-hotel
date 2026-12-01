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
| `[PLACEHOLDER_SUPABASE_REF]` / `_ANON_KEY` / `_SERVICE_ROLE_KEY` | `.env` | From Supabase → Project Settings → API |
| `[PLACEHOLDER_TURNSTILE_SITE_KEY]` / `_SECRET` | `.env` | From Cloudflare → Turnstile → Add site |
| `[PLACEHOLDER_ADMIN_EMAIL]` / `_PASSWORD` | `.env` / Supabase Auth | First admin login (no public sign-up exists) |

Environment variables needed (see `.env.example`): `DATABASE_URL`,
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`,
`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`,
`ADMIN_EMAIL`, `ADMIN_PASSWORD`.

## 1) Supabase (15 min)

1. Go to **supabase.com → New project** (region Singapore is fastest from Multan). Save the DB password.
2. **SQL Editor → New query** → paste all of `supabase/migration.sql` → **Run**. It creates tables, the anti-double-booking rule, RLS policies, seed rooms + settings.
3. **Authentication → Users → Add user**: email = your admin email, password = strong password. Copy the user **UUID**.
4. Back in SQL Editor, run:
   ```sql
   insert into public.admin_users (id, email) values ('PASTE-UUID-HERE','you@example.com');
   ```
5. **Authentication → Sign In/Up**: turn OFF "Enable sign ups" (there is no public sign-up by design).
6. **Authentication → MFA**: enable TOTP (admins scan the QR on first dashboard visit → Security tab).
7. **Storage**: buckets `gallery` + `room-photos` are created by the migration; set `gallery` to **Public**, keep upload policies admin-only (already in SQL).
8. **Run the proof tests**: open `supabase/tests.sql` and follow it — it shows anon cannot read bookings/edit rooms/approve reviews, non-admin cannot either, double booking is rejected (`23P01`), and XSS is stored as plain text.

## 2) Vercel (10 min)

1. Push this repo to GitHub. **Vercel → Add New → Project → Import**.
2. **Environment Variables**: add every key from `.env.example` (service_role only here — never `NEXT_PUBLIC_`, never in frontend code).
3. Deploy. `vercel.json` already sends strict CSP (no `unsafe-inline`/`unsafe-eval`), HSTS, `X-Frame-Options: DENY`, `noindex` on `/admin`.
4. **Cloudflare Turnstile**: create a widget for your domain, paste keys into Vercel envs. Until keys exist, forms still work locally (honeypot + rate limit active) but production must have Turnstile on.
5. Remove `noindex` only when real photos + real phone numbers are in: delete `robots: {index:false}` in `src/app/layout.tsx` and the `<meta name=robots>` there.

## 3) Daily use (for the hotel manager)

- Admin is at `yourdomain.com/admin` — **not linked** from the public site.
- First login → **Security tab → Generate QR → scan → Enable**. From then on every login needs password + 6-digit code.
- Dashboard shows today's check-ins, pending bookings, new enquiries, month occupancy.
- Rooms: change price inline, Hide/Show instantly. Bookings: Confirm/Cancel/Check-in/Check-out, Export CSV. Calendar: block maintenance dates. Gallery: photos compress to WebP ≤2MB in the browser before upload. Reviews: Approve/Reject. Settings: phone/WhatsApp/banner. Everything is written to Activity log. Idle 30 min = auto logout.

## 4) Local demo in this sandbox

```bash
npx drizzle-kit push
# seed + create admin (uses ADMIN_EMAIL/ADMIN_PASSWORD or defaults, prints TOTP note)
npx tsx scripts/seed-local.ts || node scripts/seed-local.mjs
npm run build
```

Admin login locally: `ADMIN_EMAIL` / `ADMIN_PASSWORD`, then enable 2FA in the Security tab.
