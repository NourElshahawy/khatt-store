-- ===== 2026-12-09 hardening, step 2 of 3: admin needs a second factor (aal2) =====
-- Apply ONLY after the owner has enrolled an authenticator app on the live dashboard
-- and confirmed with "yes". Until then the dashboard works with the magic link alone.
-- Rollback: run the "before" block at the end of this file.

drop policy if exists "admin reservations" on reservations;
create policy "admin reservations" on reservations for all to authenticated
  using ((auth.jwt() ->> 'aal') = 'aal2') with check ((auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "admin content" on site_content;
create policy "admin content" on site_content for all to authenticated
  using ((auth.jwt() ->> 'aal') = 'aal2') with check ((auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "admin settings" on site_settings;
create policy "admin settings" on site_settings for all to authenticated
  using ((auth.jwt() ->> 'aal') = 'aal2') with check ((auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "admins upload drawings" on storage.objects;
create policy "admins upload drawings" on storage.objects for insert to authenticated
  with check (bucket_id = 'drawings' and (auth.jwt() ->> 'aal') = 'aal2');
drop policy if exists "admins update drawings" on storage.objects;
create policy "admins update drawings" on storage.objects for update to authenticated
  using (bucket_id = 'drawings' and (auth.jwt() ->> 'aal') = 'aal2');
drop policy if exists "admins read drawings" on storage.objects;
create policy "admins read drawings" on storage.objects for select to authenticated
  using (bucket_id = 'drawings' and (auth.jwt() ->> 'aal') = 'aal2');

-- Rollback (back to magic link only):
-- drop policy if exists "admin reservations" on reservations;  create policy "admin reservations" on reservations  for all to authenticated using (true) with check (true);
-- drop policy if exists "admin content" on site_content;       create policy "admin content"      on site_content  for all to authenticated using (true) with check (true);
-- drop policy if exists "admin settings" on site_settings;     create policy "admin settings"     on site_settings for all to authenticated using (true) with check (true);
-- drop policy if exists "admins upload drawings" on storage.objects; create policy "admins upload drawings" on storage.objects for insert to authenticated with check (bucket_id = 'drawings');
-- drop policy if exists "admins update drawings" on storage.objects; create policy "admins update drawings" on storage.objects for update to authenticated using (bucket_id = 'drawings');
-- drop policy if exists "admins read drawings" on storage.objects;   create policy "admins read drawings"   on storage.objects for select to authenticated using (bucket_id = 'drawings');
