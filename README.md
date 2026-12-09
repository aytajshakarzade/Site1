# Yurd — educational stay-booking platform for Azerbaijan

An Airbnb-inspired **educational** project (not affiliated with Airbnb, Inc.). All listings, hosts, reviews and prices are fictional; photos are illustrative Unsplash images; no real bookings or payments.

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · Motion · Lucide · next-intl (AZ/EN/RU) · Supabase (Postgres, Auth, RLS) · Google OAuth via Supabase · React Hook Form + Zod · Recharts · Sonner.

> Branding: the assignment PDF asks for *your own name and visual style*, so the platform is called **Yurd**, with an original logo mark. The name is in `src/lib/brand.ts`.

---

## 1. Run locally

```bash
npm install
cp .env.example .env.local     # fill in the Supabase values (section 2)
npm run dev                    # http://localhost:3000  → redirects to /az
```

Without Supabase variables the app runs in **demo mode**: browsing, search/filters, favourites (localStorage), comparison and the budget calculator work; login, checkout and admin show a "not configured" notice.

## 2. Supabase setup

1. Create a project at supabase.com.
2. **SQL editor** → run `supabase/migrations/20261209000000_init.sql`, then `supabase/migrations/20261209010000_features.sql` (work metrics + trip plans).
3. **SQL editor** → run `supabase/seed.sql` (24 listings, 108 images, 11 amenities, 72 reviews).
   *(Alternative: `SUPABASE_SERVICE_ROLE_KEY=… NEXT_PUBLIC_SUPABASE_URL=… npm run db:seed`. The service-role key is used only by this local script and is never shipped to the browser.)*
4. **Project Settings → API**: copy the URL and the `anon` key into `.env.local`.
5. **Authentication → URL Configuration**
   - Site URL: `http://localhost:3000` (later your Vercel URL)
   - Redirect URLs: `http://localhost:3000/auth/callback`, `https://YOUR-APP.vercel.app/auth/callback`
6. **Authentication → Providers → Email**: enabled. "Confirm email" may be on or off; the UI handles both.

Regenerate `seed.sql` after editing `src/lib/catalog.ts`: `npm run gen:seed`.

## 3. Google OAuth (real, via Supabase)

1. **Google Cloud Console** → create or select a project.
2. **APIs & Services → OAuth consent screen**: External; app name "Yurd (educational)"; support email; scopes `email`, `profile`, `openid`; add yourself as a test user while in "Testing".
3. **Credentials → Create credentials → OAuth client ID → Web application**
   - Authorized JavaScript origins: `http://localhost:3000`, `https://YOUR-APP.vercel.app`
   - Authorized redirect URI: **`https://YOUR-PROJECT.supabase.co/auth/v1/callback`** (Google redirects to Supabase, not to the app)
4. **Supabase → Authentication → Providers → Google**: enable it and paste the Client ID and Client Secret. The secret lives only in Supabase. It is never in this repo or the browser.
5. Optional: download Google's official "G" mark from Google's sign-in branding guidelines and save it as `public/google-g.svg`. The button shows it automatically.

Flow: button → `supabase.auth.signInWithOAuth` → Google → Supabase → `/auth/callback?next=/{locale}/…` → session cookie → back to the same page (or checkout), with language preserved. Name, email and avatar are synced to `profiles` by database triggers.

## 4. First admin (secure)

There is no public admin sign-up. Register normally, then in the **Supabase SQL editor** (runs as `postgres`):

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

Clients cannot change `role`: column-level grants allow users to update only `full_name`, `phone` and `avatar_url`. Admin routes are checked on the server (`requireAdmin`), and every admin table operation is enforced by RLS (`is_admin()`).

## 5. Deploy to Vercel

1. Push to GitHub → Vercel → **New Project** → import.
2. Environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL=https://YOUR-APP.vercel.app`. Do **not** add the service-role key.
3. Deploy, then add the Vercel URL to Supabase redirect URLs and to the Google OAuth origins (sections 2.5 and 3.3).

## 6. Security model

| Concern | Where it is enforced |
|---|---|
| Booking requires login | Reserve button → auth modal (UI) · middleware + checkout page redirect (server) · `/api/reservations` returns 401 · `create_reservation` checks `auth.uid()` and `EXECUTE` is revoked from `anon` |
| Price can't be tampered with | The client never sends a price; the RPC computes nights × DB price + 10% fee |
| Double booking (even concurrent) | `EXCLUDE USING gist (listing_id =, daterange &&) WHERE status <> 'cancelled'` |
| Duplicate submit | Button lock + `(user_id, idempotency_key)` unique constraint, so a resubmit returns the same reservation |
| Users see only their data | RLS on profiles, reservations and favorites; direct `INSERT` on reservations is revoked |
| Role escalation | Column grants (`role` not updatable) |
| Open redirects | `safeNext()` allows only same-origin relative paths |

## 7. Tests that were actually run

- `supabase/tests/rls_and_booking.test.sql`: **29 checks passed** on local PostgreSQL 16 with a stub of the Supabase `auth` schema (`supabase/tests/local_auth_stub.sql`). Covers profile auto-creation and Google metadata mapping, anonymous users blocked, correct price (165 × 2 + 10% = 363), idempotency, past, reversed and over-capacity bookings rejected, direct insert blocked, role escalation blocked, overlap rejected, back-to-back allowed, cross-user isolation, admin confirm and deactivate, FK-protected delete, cancel and re-book, inactive listing rejected.
- `next build` succeeds; TypeScript is clean; AZ/EN/RU message files have identical keys (463).
- Headless Chrome flow (demo mode): favourites persist after reload, compare bar and 3-item limit, comparison table, category filter + URL params, combined filter (Qəbələ + 4 guests + ≤150 AZN + Wi-Fi → 1 result), empty state, live count in the filter drawer, language switch keeping the query, locale cookie, date validation, price calculation (130 × 3 + 39 = 429), guest Reserve → login with the draft saved. No horizontal overflow at 375px and 1440px.

## 8. Extra features (PDF section 4: all five)

| Feature | Route | Problem it solves |
|---|---|---|
| Compare stays | `/compare` | Up to 3 stays side by side; lowest price and top rating highlighted |
| Group budget | `/budget`, listing page, checkout | Splits total trip cost per person |
| Work-friendly stays | `/work`, listing page panel | Filter by internet speed, desk and quietness (fictional metrics, editable in admin) |
| Surprise pick | `/surprise` | Random stay within region, guests and nightly budget |
| Trip plans | `/plans`, "Add to trip plan" on listings | Group saved stays per trip with dates, cost estimate and cheapest badge; synced to Supabase when logged in; admin page `/admin/plans` |

The buta (paisley) ornament in `src/components/brand/Buta.tsx` is an original line drawing of the traditional Azerbaijani motif.

## 9. Feature status

**Built and tested here:** catalogue, search and filters, details, gallery, favourites (local), comparison, budget calculator, AZ/EN/RU, booking validation and pricing, auth gate for guests, all database rules (RLS, RPC, overlap, idempotency).

**Built but not tested end-to-end here** (the sandbox can't reach Supabase or Google): email sign-up and login, password reset, Google OAuth, session persistence, favourites sync and merge, checkout → reservation → success page, My reservations and cancellation, admin dashboard, CRUD, reservation management, users and reviews. Run these after section 2.

**Not verified:** the Unsplash photo URLs (no network access from the sandbox). Broken images fall back to a neutral placeholder; replace any that fail in `src/lib/catalog.ts` and re-run `npm run gen:seed`.

**Not deployed:** there was no Vercel access from the sandbox.
