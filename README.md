# Khatt — Arabic name necklaces (pre-order store)

Static site plus one Cloudflare Pages Function. No build step on the server: `build.py` runs locally and its output is committed.

| File | What it is |
|---|---|
| `index.html` + `js/store.js` | The store: live name preview, order form, share card on the success screen |
| `js/pendant.js` | The live pendant (letters, chain, rings), fitted inside its card; used by the store, tracking and approval pages |
| `admin.html` + `js/admin.js` | Dashboard: edit every text in 10 languages, prices, product photos, orders. Magic link + authenticator app |
| `track.html`, `approve.html` (+ `js/`, `css/sheet.css`) | Customer tracking page (also the order lookup form) and drawing approval page (secret links). `build.py` fills their header, footer and pendant slots; `js/chrome.js` translates the header and footer |
| `css/chrome.css` | Site header and footer, shared by every page |
| `functions/api/order.js` | `POST /api/order`: Turnstile, validation, IP-hash rate limit, insert with the service key |
| `functions/api/track.js` | `POST /api/track`: order number + email → the tracking link (never address or phone), 5 tries/hour per IP hash |
| `content.js` | All texts (10 languages), countries, zones, default prices, Supabase URL + publishable key, Turnstile site key, footer contact handles (`contact`: empty ones show a marked TODO slot and `build.py` warns) |
| `schema.sql`, `migrations/` | Database tables, security rules, triggers. New changes go in a dated migration, then into `schema.sql` |
| `_headers`, `_routes.json` | Security headers (CSP) and which paths run functions on Cloudflare Pages |
| `docs/DEPLOY-CLOUDFLARE.md` | Hosting setup, secret names, migration order, rollback |
| `photos/` | Product photos (paths listed in the dashboard → settings) |

Live: https://khatt-store.pages.dev (moving from https://khatt-store-sigma.vercel.app), dashboard at `/admin` (only invited admins).

## Build
After editing `index.html` or `content.js`, run:

```powershell
python build.py
```

It rewrites the store page per language (`/`, `/ar`, `/fr` …), the guides (`/guide/…`, `/shipping`, and `/<lang>/…`),
`robots.txt`, `sitemap.xml`, `llms.txt`, the IndexNow key file, `functions/_lib/data.js`, and the header, footer and pendant
slots of `track.html` and `approve.html`. A test fails if you forget.
The site address is one setting, `settings.site` in `content.js`.

## Tests

```powershell
pip install pytest playwright; python -m playwright install chromium
python -m pytest tests -q
```

Offline: Supabase and `/api/order` are faked (`tests/fake_supabase.js`, `tests/fake_rest.js` mirror the database rules;
the browser tests run the real function code against them). `node --test tests/unit/order.test.mjs` runs the endpoint unit tests on their own.
`tests/test_live_site.py` checks a running deployment when `KHATT_URL` is set (see the deploy doc).
