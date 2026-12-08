# Khatt — Arabic name necklaces (pre-order store)

Static site, no build step.

| File | What it is |
|---|---|
| `index.html` | The store: live name preview, 5-step order form, invite ranks, share card |
| `admin.html` | Dashboard: edit every text in 10 languages, prices, product photos, orders |
| `content.js` | All texts (10 languages), default prices, Supabase URL + anon key |
| `schema.sql` | Database tables, security rules and counters — run once in Supabase SQL editor |
| `photos/` | Product photos (paths listed in the dashboard → settings) |

Live: https://khatt-store-sigma.vercel.app — dashboard at `/admin` (email login link, only invited admins).

## Search engines and AI crawlers
Crawlers do not run JavaScript, so the text is pre-rendered. **After editing `index.html` or `content.js`, run `python3 build.py`** — it rewrites `index.html` (English), one page per language (`/ar`, `/fr` …), `robots.txt`, `sitemap.xml` and `llms.txt`. A test fails if you forget.
