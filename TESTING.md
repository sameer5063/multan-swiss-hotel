# Testing report — Multan Swiss Hotel (2 Dec 2026, review pass)

Everything marked EXECUTED was run against the production build (`next build` + `next start`)
with a local Postgres 16, a real headless Chromium, and a scratch Postgres standing in for
Supabase (stub `auth`/`storage` schemas + `anon`/`authenticated` roles).

## What the review found and fixed
| # | Problem | Impact | Fixed in |
|---|---|---|---|
| 1 | `next@16.4.2` is on npm's advisory list; `next build` itself refuses to build | Cannot deploy | `package.json` → 16.4.6 |
| 2 | Strict CSP in `vercel.json` has no nonce — Next.js inline start-up scripts are blocked | **Whole site dead on Vercel**: no menu, forms, 3D hero (reproduced in browser) | `src/proxy.ts` (nonce CSP), CSP removed from `vercel.json`, `layout.tsx` renders per request |
| 3 | `supabase/migration.sql` fails on a fresh database (`is_admin()` created before `admin_users`) | Setup stops at line 16 | Function moved after tables |
| 4 | Migration has no `admin_sessions` table and `admin_users` is tied to Supabase Auth with an empty `password_hash` | Admin login could never work in production | Standalone `admin_users`, new `admin_sessions`, `scripts/create-admin.mjs`, README steps |
| 5 | Public INSERT policies + public anon key | Anyone could spam bookings/reviews straight through Supabase REST, skipping Turnstile/rate-limit/validation | Policies removed (site inserts server-side) |
| 6 | 2FA: 6-digit code could be guessed (limiter is per-IP, in memory); re-logging in reset the counter | Brute-forceable by someone with the password | Per-account lockout (5 fails / 15 min), counter no longer reset by password login |
| 7 | `POST /api/admin/setup-2fa` accepted a browser-supplied secret and worked while 2FA was already on | Stolen session could replace the owner's authenticator | Uses stored secret only; refused when 2FA is on; rate-limited |
| 8 | CSV export wrote guest-typed names raw | Excel formula injection when the manager opens the file | Cells starting `= + - @` are prefixed with `'` |
| 9 | Settings (maps link, phone…) unvalidated and placed in `href=""` | `javascript:` link if an admin account is abused | Validated per field |
| 10 | Static pages (`/contact`, `/banquet`, `/privacy`) were prerendered at build time | Phone/WhatsApp changed in admin stayed old on those pages | Layout renders per request |
| 11 | Gallery upload wrote to local disk | Fails on Vercel (read-only disk) | Uploads to Supabase Storage when keys are set; clear error otherwise; real file extension; stricter magic-byte and URL checks |
| 12 | Session cookie fixed at 30 min from login | Admin logged out mid-work although "idle" timeout was intended | Cookie refreshed with each admin request |
| 13 | DB client: no SSL setup for Supabase, large pool per serverless instance | Connection errors / connection exhaustion | `src/db/index.ts` |
| 14 | 2 ESLint errors (`<a href="/">`) | `npm run lint` failed | `<Link>` |
| 15 | README/.env listed Supabase Auth & `NEXT_PUBLIC_SUPABASE_*` keys the code never uses | Confusing; extra secrets on Vercel for nothing | README-SETUP.md, .env.example |

## Results (EXECUTED)
- `tsc --noEmit`: clean. `eslint .`: 0 errors (1 harmless font warning). `next build`: passes.
- **Browser, nonce CSP active:** `/`, `/rooms`, `/contact`, `/banquet`, `/admin` all hydrate (mobile menu opens, admin form types) with **0 CSP violations**. Before the fix: inline-script violation and a dead page.
- **API/E2E (26 checks, all pass):** every admin endpoint 401 without login; login, 2FA setup/enable, wrong-code lockout, locked login → 423, correct code → session; booking priced server-side; overlapping booking → 409; past dates rejected; CSV formula neutralised; `javascript:` link rejected; `/contact` shows a changed phone instantly; gallery accepts a real PNG and rejects fake bytes and `//host` URLs; HTML in a review stored as text and hidden until approved.
- **Migration on scratch Postgres:** runs clean from empty, and a second time (idempotent). As `anon`: 0 bookings visible; insert into bookings/reviews/enquiries → `42501`; `admin_users` and `admin_sessions` → `42501`; `UPDATE rooms` changes 0 rows; `is_admin()` false; double booking → `23P01`; server can use `admin_sessions`.

## NOT executed — you must check these
1. Real Supabase project: run `supabase/migration.sql`, then `supabase/tests.sql`. (Scratch Postgres is close, not identical.)
2. First Vercel deploy: open DevTools → Console on `/`, `/rooms`, `/contact` and confirm no CSP errors (Turnstile, Google Maps iframe and Google Fonts could not be loaded in the test sandbox, so their CSP entries are untested).
3. Gallery upload to Supabase Storage (needs your real keys).
4. Lighthouse on a real low-end Android phone; the 3D hero fallback was only checked in headless Chromium.

## Known limits (by design, not fixed)
- Rate limiting is in memory per serverless instance; Turnstile + the 2FA lockout are the real protection. Use Upstash/Vercel KV if bots become a problem.
- Anyone can create *pending* bookings that hold a room until staff cancel them (Turnstile slows this down).
- CNIC numbers are stored as plain text and visible to admins; consider whether you need them at all (privacy).
