-- ===== 2026-12-09 hardening, step 3 of 3: orders only through /api/order =====
-- Apply ONLY after main is deployed on Cloudflare Pages (the site posts to /api/order)
-- and the owner has confirmed with "yes". After this, the publishable key can no longer
-- create orders; only the Pages Function (service role key, Turnstile, rate limit) can.
-- Rollback: run the "before" block at the end of this file.

drop policy if exists "visitors reserve" on reservations;
revoke insert on reservations from anon;

-- Rollback:
-- grant insert on reservations to anon;
-- create policy "visitors reserve" on reservations for insert to anon
--   with check (status = 'new' and paid = 0 and payments = '[]'::jsonb and history = '[]'::jsonb
--               and drawing_url is null and approval_token is null and carrier is null and tracking is null
--               and length(view_token) >= 24);
