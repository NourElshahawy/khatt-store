# Khatt on Cloudflare Pages: setup record

What runs where, which secrets exist, and how to undo each step. Keep this file in step with the dashboards.

## 1. Pages project

| Setting | Value |
|---|---|
| Project name | `khatt-store` → `https://khatt-store.pages.dev` (TODO: confirm, Cloudflare adds a suffix if the name is taken) |
| Git repository | `NourElshahawy/khatt-store` (connected in the dashboard, not created with wrangler) |
| Production branch | `main` |
| Preview branches | all other branches; `cloudflare-migration` → `https://cloudflare-migration.khatt-store.pages.dev` |
| Framework preset | None |
| Build command | *(empty)*: `python build.py` is run locally and its output is committed |
| Build output directory | `/` (the repo root) |
| Root directory | *(empty)* |
| Functions | `functions/` (auto-detected): `POST /api/order`, `POST /api/track` (find an order by number + email, 5 tries/hour per hashed IP), plus `functions/[[path]].js` which answers 404 for repo files (`tests/`, `migrations/`, `functions/`, `docs/`, `scripts/`, `build.py`, `schema.sql`, dotfiles) |
| `_routes.json` | Functions run only for `/api/*` and those private paths; every other request is a free static hit |
| `_headers` | CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy; `noindex` on `/admin`, `/approve`, `/track` |
| Clean URLs | built in: `/ar` → `ar.html`, `/guide/chain-length` → `guide/chain-length.html`, `/ar/guide/…` → `ar/guide/….html`; `.html` URLs redirect (308) |
| Web Analytics / Zaraz | **leave off**: they inject a script the CSP would block |

## 2. Variables and secrets

Set in **both** environments (Settings → Variables and Secrets → Production *and* Preview). Type = **Secret**.
Values never go in the repo, in `content.js`, or in chat.

| Name | What | Where it comes from |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | lets `/api/order` insert orders and `/api/track` look one up | Supabase → Project Settings → API Keys → **Secret key** (`sb_secret_…`; the legacy `service_role` JWT also works) |
| `TURNSTILE_SECRET` | server-side Turnstile check | Cloudflare → Turnstile → widget `khatt-order` → Secret key |
| `IP_SALT` | makes stored IP hashes useless without it | random, e.g. `python -c "import secrets;print(secrets.token_hex(32))"`. Changing it resets the rate limit history |
| `SUPABASE_URL` *(optional, plain text)* | defaults to `https://rdfgvdsfkxywlzsjywnr.supabase.co` from content.js | n/a |

Production, from PowerShell (each command asks for the value; nothing is echoed):

```powershell
npx wrangler login
npx wrangler pages secret put SUPABASE_SERVICE_ROLE_KEY --project-name khatt-store
npx wrangler pages secret put TURNSTILE_SECRET --project-name khatt-store
python -c "import secrets;print(secrets.token_hex(32))" | npx wrangler pages secret put IP_SALT --project-name khatt-store
npx wrangler pages secret list --project-name khatt-store
```

Preview: add the same three in the dashboard (Settings → Variables and Secrets → Preview), using the same values,
then redeploy the preview (Deployments → … → Retry deployment). Secrets apply only to deployments made after they are set.

If a secret is missing, `/api/order` or `/api/track` answers `500 server_error` and logs which name is missing; it never falls back to an open mode.

## 3. Turnstile

| Setting | Value |
|---|---|
| Widget name | `khatt-order` |
| Hostnames | `khatt-store.pages.dev` (also covers preview subdomains such as `cloudflare-migration.khatt-store.pages.dev`); later the custom domain |
| Widget mode | **Managed** (the page renders it `interaction-only`, so most visitors never see it) |
| Site key | public: `config.TURNSTILE_SITE_KEY` in `content.js` |
| Secret key | `TURNSTILE_SECRET` (above) |

The store loads Turnstile only when the visitor reaches step 5. The function checks the token, the action (`order`) and the hostname.

## 4. Supabase

* Auth → Sign In / Providers: **Allow new users to sign up = off** (admin is invite + magic link only).
* Auth → URL Configuration → Redirect URLs: add `https://khatt-store.pages.dev/admin` and `https://*.khatt-store.pages.dev/admin`.
  At the final switch, set **Site URL** to `https://khatt-store.pages.dev`.
* Auth → Multi-Factor: TOTP enabled (default).
* Dashboard → Settings → "رابط الموقع" (site address): set to `https://khatt-store.pages.dev` at the final switch
  (it is stored in `site_settings` and overrides content.js for invite and tracking links).

### Migration order

| # | File | When | Removes access? |
|---|---|---|---|
| 1 | `migrations/2026-12-09-hardening.sql` | before the preview is tested | no (adds columns, CHECKs NOT VALID, guard trigger, order numbers) |
| 1b | `migrations/2026-12-09-track-lookup.sql` | before the track lookup is tested on the preview | no (adds the `track_lookups` table and `track_lookup_hit()`, for the service key only) |
| 2 | `migrations/2026-12-09-hardening-admin-aal2.sql` | after the owner has enrolled an authenticator on the live dashboard, and says yes | yes: dashboard data needs the 6-digit code |
| 3 | `migrations/2026-12-09-hardening-drop-anon-insert.sql` | after main is live on Cloudflare and Vercel redirects there, and the owner says yes | yes: only `/api/order` can create orders |

Each file is idempotent and is appended to `schema.sql` once applied. Each gated file ends with its rollback SQL.

## 5. Checking a deployment

```powershell
$env:KHATT_URL = "https://cloudflare-migration.khatt-store.pages.dev"
python -m pytest tests/test_live_site.py -q              # every page, zero CSP errors, fonts, Turnstile, realtime, share card
$env:KHATT_ORDER = "1"; python -m pytest tests/test_live_site.py -q -k real_order   # places a real test order
python scripts/indexnow.py                               # after production deploys only
```

## 6. Switch-over and rollback

Switch-over (final step, after the preview is confirmed):
1. Merge `cloudflare-migration` into `main` and push → Cloudflare deploys production.
2. Set Supabase Site URL and the dashboard site address to the pages.dev URL.
3. Commit `vercel.json` with a permanent redirect of every path to the same path on pages.dev.
4. With the owner's yes, apply migration 3.

Rollback:
* **Cloudflare deploy broke something:** Pages → Deployments → pick the last good one → *Rollback to this deployment*.
* **Back to Vercel:** revert the `vercel.json` redirect commit and push; Vercel serves the site again.
  If migration 3 was applied, run its rollback block first: the Vercel build has no `/api/order`, so its store inserts with the publishable key.
* **Locked out of the dashboard after migration 2:** run the rollback block at the end of `2026-12-09-hardening-admin-aal2.sql`
  in the Supabase SQL editor (the SQL editor works without the dashboard).
* **Migration 1** only adds things. To relax a CHECK: `alter table reservations drop constraint <name>;`.
  To turn off the guard: `drop trigger reservation_guard on reservations;`.
