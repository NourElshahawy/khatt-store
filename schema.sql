-- Khatt — run once in Supabase → SQL Editor

create table if not exists reservations (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  drop_name text not null,
  name_ar text, name_en text,
  font text, metal text, price numeric, chain text,
  gift boolean default false, gift_note text,
  full_name text, phone text, country text not null, city text, address text, postal_code text,
  email text not null, lang text,
  ref_code text unique not null, referred_by text,
  status text not null default 'new'
);

create table if not exists site_content (
  lang text primary key,
  data jsonb not null default '{}',
  updated_at timestamptz default now()
);

create table if not exists site_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}',
  updated_at timestamptz default now()
);

alter table reservations  enable row level security;
alter table site_content  enable row level security;
alter table site_settings enable row level security;

-- visitors: can add a reservation, can read site text and prices
create policy "visitors reserve"   on reservations  for insert to anon with check (status = 'new');
create policy "read content"       on site_content  for select to anon, authenticated using (true);
create policy "read settings"      on site_settings for select to anon, authenticated using (true);

-- you (logged in to the dashboard): read and manage everything
create policy "admin reservations" on reservations  for all to authenticated using (true) with check (true);
create policy "admin content"      on site_content  for all to authenticated using (true) with check (true);
create policy "admin settings"     on site_settings for all to authenticated using (true) with check (true);

-- public counters without exposing anyone's email
create or replace function drop_stats(d text) returns json
language sql security definer set search_path = public as $$
  select json_build_object('reserved', (select count(*) from reservations where drop_name = d and status <> 'cancelled'));
$$;
create or replace function ref_count(code text) returns int
language sql security definer set search_path = public as $$
  select count(*)::int from reservations where referred_by = code and status <> 'cancelled';
$$;
grant execute on function drop_stats(text), ref_count(text) to anon, authenticated;

-- table access for the website (row rules above still decide what each one can do)
grant insert on reservations to anon;
grant select on site_content, site_settings to anon;
grant all on reservations, site_content, site_settings to authenticated;

-- live "new order" alerts in the dashboard
alter publication supabase_realtime add table reservations;

-- ===== order lifecycle (payments, drawing approval, shipping) =====
alter table reservations
  add column if not exists paid numeric not null default 0,
  add column if not exists payments jsonb not null default '[]',
  add column if not exists drawing_url text,
  add column if not exists approval_token text,
  add column if not exists customer_note text,
  add column if not exists carrier text,
  add column if not exists tracking text,
  add column if not exists history jsonb not null default '[]';

-- the customer's approval page reads and answers only with the secret link
create or replace function get_approval(ref text, tok text) returns json
language sql security definer set search_path = public as $$
  select json_build_object('name_ar',name_ar,'name_en',name_en,'font',font,'metal',metal,'chain',chain,
    'drawing_url',drawing_url,'status',status,'lang',lang)
  from reservations where ref_code = ref and approval_token = tok and approval_token is not null;
$$;
create or replace function answer_approval(ref text, tok text, ok boolean, note text) returns text
language sql security definer set search_path = public as $$
  update reservations set
    status = case when ok then 'approved' else 'changes_requested' end,
    customer_note = case when ok then customer_note else left(note, 500) end,
    history = history || jsonb_build_array(jsonb_build_object('at', now(),
      'e', case when ok then 'العميل وافق على الرسم' else 'العميل طلب تعديل: ' || left(note, 200) end))
  where ref_code = ref and approval_token = tok and approval_token is not null
    and status in ('drawing_sent', 'changes_requested')
  returning status;
$$;
grant execute on function get_approval(text, text), answer_approval(text, text, boolean, text) to anon, authenticated;

-- drawings shown to customers (public images, only admins upload)
insert into storage.buckets (id, name, public) values ('drawings', 'drawings', true) on conflict (id) do nothing;
create policy "admins upload drawings" on storage.objects for insert to authenticated with check (bucket_id = 'drawings');
create policy "admins update drawings" on storage.objects for update to authenticated using (bucket_id = 'drawings');

-- visitors can only create a fresh, unpaid order
drop policy if exists "visitors reserve" on reservations;
create policy "visitors reserve" on reservations for insert to anon
  with check (status = 'new' and paid = 0 and payments = '[]'::jsonb and history = '[]'::jsonb
              and drawing_url is null and approval_token is null and carrier is null and tracking is null);
create policy "admins read drawings" on storage.objects for select to authenticated using (bucket_id = 'drawings');

-- ===== international shipping, server-side prices, customer tracking =====
alter table reservations
  add column if not exists shipping numeric not null default 0,
  add column if not exists view_token text;

-- which shipping zone a country belongs to (keep in step with "zones" in content.js)
create or replace function ship_zone(cc text) returns text language sql immutable as $$
  select case
    when cc in ('EG') then 'EG'
    when cc in ('AE', 'SA', 'KW', 'QA', 'BH', 'OM') then 'GULF'
    when cc in ('AT', 'BE', 'BG', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IS', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK') then 'EU'
    when cc in ('US', 'CA', 'MX', 'PA', 'CR', 'GT', 'HN', 'SV', 'NI', 'DO', 'JM', 'TT', 'BS', 'CO', 'VE', 'EC', 'PE', 'BR', 'BO', 'PY', 'UY', 'AR', 'CL') then 'AM'
    else 'ROW' end;
$$;

-- the price and shipping always come from the dashboard settings, never from the browser
create or replace function set_order_prices() returns trigger
language plpgsql security definer set search_path = public as $$
declare s jsonb := '{"prices":{"silver":49,"gold":69},"shipping":{"EG":4,"GULF":12,"EU":15,"AM":18,"ROW":20}}'::jsonb
                   || coalesce((select data from site_settings where id = 1), '{}'::jsonb);
begin
  if new.metal not in ('silver','gold') then raise exception 'unknown metal'; end if;
  new.price    := (s->'prices'->>new.metal)::numeric;
  new.shipping := coalesce((s->'shipping'->>ship_zone(new.country))::numeric, (s->'shipping'->>'ROW')::numeric, 0);
  return new;
end $$;
drop trigger if exists set_order_prices on reservations;
create trigger set_order_prices before insert on reservations for each row execute function set_order_prices();

-- the customer's tracking page (secret link from the order confirmation)
create or replace function get_order(ref text, tok text) returns json
language sql security definer set search_path = public as $$
  select json_build_object('ref_code',ref_code,'created_at',created_at,'status',status,'name_ar',name_ar,'name_en',name_en,
    'font',font,'metal',metal,'chain',chain,'country',country,'price',price,'shipping',shipping,'paid',paid,
    'carrier',carrier,'tracking',tracking,'drawing_url',drawing_url,'lang',lang,
    'approval_token', case when status in ('drawing_sent','changes_requested') then approval_token end)
  from reservations where ref_code = ref and view_token = tok and view_token is not null;
$$;
grant execute on function get_order(text, text) to anon, authenticated;

-- visitors: fresh unpaid order with its own tracking secret
drop policy if exists "visitors reserve" on reservations;
create policy "visitors reserve" on reservations for insert to anon
  with check (status = 'new' and paid = 0 and payments = '[]'::jsonb and history = '[]'::jsonb
              and drawing_url is null and approval_token is null and carrier is null and tracking is null
              and length(view_token) >= 24);

-- ===== silver-only switch: refuse orders for a metal that is switched off in the dashboard =====
create or replace function set_order_prices() returns trigger
language plpgsql security definer set search_path = public as $$
declare s jsonb := '{"prices":{"silver":49,"gold":69},"metals":["silver"],"shipping":{"EG":4,"GULF":12,"EU":15,"AM":18,"ROW":20}}'::jsonb
                   || coalesce((select data from site_settings where id = 1), '{}'::jsonb);
begin
  if new.metal not in ('silver','gold') then raise exception 'unknown metal'; end if;
  if not ((s->'metals') ? new.metal) then raise exception 'metal not available'; end if;
  new.price    := (s->'prices'->>new.metal)::numeric;
  new.shipping := coalesce((s->'shipping'->>ship_zone(new.country))::numeric, (s->'shipping'->>'ROW')::numeric, 0);
  return new;
end $$;

-- ===== 2026-12-09 hardening (phase 1) =====
-- Idempotent: safe to run more than once. Adds columns, constraints, a guard trigger and
-- readable order numbers. Removes no access and deletes nothing: the anon INSERT policy and
-- the admin aal2 rule live in their own files, applied only after the owner says yes.

-- ---------- readable order numbers (shown as KH-0001) ----------
create sequence if not exists reservations_order_no_seq;
alter table reservations add column if not exists order_no bigint;
-- number existing orders in the order they were placed
with base as (select coalesce(max(order_no), 0) as m from reservations),
     todo as (select id, row_number() over (order by created_at, id) as n from reservations where order_no is null)
update reservations r set order_no = base.m + todo.n from base, todo where r.id = todo.id;
select setval('reservations_order_no_seq',
              greatest((select coalesce(max(order_no), 0) from reservations), 1),
              (select count(*) > 0 from reservations));
alter sequence reservations_order_no_seq owned by reservations.order_no;
alter table reservations alter column order_no set not null;
create unique index if not exists reservations_order_no_key on reservations (order_no);

-- ---------- duplicate and abuse protection ----------
alter table reservations
  add column if not exists client_order_id uuid,  -- one id per order form session in the browser
  add column if not exists ip_hash text;          -- sha256(ip + secret salt), never the raw ip
create unique index if not exists reservations_client_order_id_key on reservations (client_order_id);
create index if not exists reservations_ip_hash_created_idx on reservations (ip_hash, created_at);
create index if not exists reservations_email_created_idx on reservations (lower(email), created_at);

-- the countries the order form offers (keep in step with "countries" in content.js)
create or replace function khatt_is_country(cc text) returns boolean language sql immutable as $$
  select cc = any (array['AE', 'AF', 'AL', 'AM', 'AO', 'AR', 'AT', 'AU', 'AZ', 'BA', 'BD', 'BE', 'BG', 'BH', 'BJ', 'BN', 'BO', 'BR', 'BS', 'BW', 'BY', 'CA', 'CH', 'CI', 'CL', 'CM', 'CN', 'CO', 'CR', 'CY', 'CZ', 'DE', 'DJ', 'DK', 'DO', 'DZ', 'EC', 'EE', 'EG', 'ES', 'ET', 'FI', 'FJ', 'FR', 'GA', 'GB', 'GE', 'GH', 'GR', 'GT', 'HK', 'HN', 'HR', 'HU', 'ID', 'IE', 'IL', 'IN', 'IQ', 'IR', 'IS', 'IT', 'JM', 'JO', 'JP', 'KE', 'KG', 'KH', 'KR', 'KW', 'KZ', 'LB', 'LK', 'LT', 'LU', 'LV', 'LY', 'MA', 'MD', 'ME', 'MG', 'MK', 'ML', 'MR', 'MT', 'MU', 'MV', 'MX', 'MY', 'MZ', 'NA', 'NE', 'NG', 'NI', 'NL', 'NO', 'NP', 'NZ', 'OM', 'PA', 'PE', 'PH', 'PK', 'PL', 'PS', 'PT', 'PY', 'QA', 'RO', 'RS', 'RU', 'RW', 'SA', 'SD', 'SE', 'SG', 'SI', 'SK', 'SN', 'SO', 'SV', 'SY', 'TD', 'TG', 'TH', 'TJ', 'TN', 'TR', 'TT', 'TW', 'TZ', 'UA', 'UG', 'US', 'UY', 'UZ', 'VE', 'VN', 'YE', 'ZA', 'ZM', 'ZW']);
$$;

-- field rules: bad data is refused even if someone skips /api/order.
-- NOT VALID = enforced for every new or changed row, existing rows are left as they are.
do $$
declare c record;
begin
  for c in select * from (values
    ('reservations_name_ck',      $x$check (coalesce(nullif(name_ar, ''), nullif(name_en, '')) is not null and char_length(coalesce(name_ar, '')) <= 12 and char_length(coalesce(name_en, '')) <= 40)$x$),
    ('reservations_font_ck',      $x$check (font in ('ruqaa', 'kufi', 'naskh', 'bold'))$x$),
    ('reservations_metal_ck',     $x$check (metal in ('silver', 'gold'))$x$),
    ('reservations_chain_ck',     $x$check (chain in ('40', '45', '50'))$x$),
    ('reservations_full_name_ck', $x$check (char_length(full_name) between 3 and 80)$x$),
    ('reservations_email_ck',     $x$check (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')$x$),
    ('reservations_phone_ck',     $x$check (char_length(phone) <= 24 and phone ~ '^[0-9+()./ -]+$' and char_length(regexp_replace(phone, '[^0-9]', '', 'g')) >= 7)$x$),
    ('reservations_country_ck',   $x$check (khatt_is_country(country))$x$),
    ('reservations_city_ck',      $x$check (char_length(city) between 1 and 80)$x$),
    ('reservations_address_ck',   $x$check (char_length(address) between 5 and 200)$x$),
    ('reservations_postal_ck',    $x$check (postal_code is null or char_length(postal_code) <= 16)$x$),
    ('reservations_gift_note_ck', $x$check (gift_note is null or char_length(gift_note) <= 200)$x$),
    ('reservations_note_ck',      $x$check (customer_note is null or char_length(customer_note) <= 500)$x$),
    ('reservations_lang_ck',      $x$check (lang is null or lang in ('en', 'ar', 'fr', 'es', 'de', 'tr', 'id', 'ms', 'ur', 'nl'))$x$),
    ('reservations_ref_ck',       $x$check (ref_code ~ '^[a-z0-9]{4,16}$' and (referred_by is null or referred_by ~ '^[a-z0-9]{1,16}$'))$x$),
    ('reservations_tokens_ck',    $x$check ((view_token is null or char_length(view_token) between 24 and 128) and (approval_token is null or char_length(approval_token) between 16 and 128))$x$),
    ('reservations_drop_ck',      $x$check (char_length(drop_name) <= 40)$x$),
    ('reservations_status_ck',    $x$check (status in ('new', 'deposit_paid', 'drawing_sent', 'changes_requested', 'approved', 'cutting', 'shipped', 'delivered', 'cancelled'))$x$),
    ('reservations_ip_hash_ck',   $x$check (ip_hash is null or ip_hash ~ '^[0-9a-f]{64}$')$x$),
    ('reservations_money_ck',     $x$check (price >= 0 and shipping >= 0 and paid >= 0)$x$)
  ) v(name, def) loop
    if not exists (select 1 from pg_constraint where conname = c.name and conrelid = 'public.reservations'::regclass) then
      execute format('alter table public.reservations add constraint %I %s not valid', c.name, c.def);
    end if;
  end loop;
end $$;

-- ---------- guard: runs before every new order, one at a time ----------
-- Error messages are codes that /api/order turns into a message in the customer's language.
create or replace function reservation_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  s jsonb := '{"dropName":"drop-01","dropSize":100}'::jsonb || coalesce((select data from site_settings where id = 1), '{}'::jsonb);
  cap int := coalesce(nullif(s->>'dropSize', '')::numeric, 100)::int;
begin
  -- one insert at a time, so two orders can never both take the last place in a drop
  perform pg_advisory_xact_lock(hashtext('khatt:reservations:insert'));
  new.order_no   := nextval('reservations_order_no_seq');  -- the browser never picks it
  new.created_at := now();                                  -- nor the time (rate limit and duplicate window rely on it)
  new.drop_name  := coalesce(nullif(s->>'dropName', ''), 'drop-01');
  -- a referral code from a ?ref= link: keep it only if it looks like one, never refuse the order for it
  if new.referred_by is not null and new.referred_by !~ '^[a-z0-9]{1,16}$' then new.referred_by := null; end if;

  if new.client_order_id is not null and exists (select 1 from reservations where client_order_id = new.client_order_id) then
    raise exception 'duplicate_client_order' using errcode = '23505';
  end if;
  -- same email + same name + same metal within 15 minutes = the same order sent twice
  if exists (select 1 from reservations r
             where lower(r.email) = lower(new.email)
               and coalesce(r.name_ar, '') = coalesce(new.name_ar, '') and coalesce(r.name_en, '') = coalesce(new.name_en, '')
               and r.metal = new.metal and r.status <> 'cancelled'
               and r.created_at > now() - interval '15 minutes') then
    raise exception 'soft_duplicate';
  end if;
  -- at most 3 orders per connection per hour (re-checks what /api/order already checked)
  if new.ip_hash is not null and (select count(*) from reservations
                                  where ip_hash = new.ip_hash and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'rate_limited';
  end if;
  if (select count(*) from reservations where drop_name = new.drop_name and status <> 'cancelled') >= cap then
    raise exception 'drop_full';
  end if;
  return new;
end $$;
drop trigger if exists reservation_guard on reservations;
create trigger reservation_guard before insert on reservations for each row execute function reservation_guard();

-- ---------- order number on the tracking and approval pages ----------
create or replace function get_order(ref text, tok text) returns json
language sql security definer set search_path = public as $$
  select json_build_object('ref_code',ref_code,'order_no',order_no,'created_at',created_at,'status',status,'name_ar',name_ar,'name_en',name_en,
    'font',font,'metal',metal,'chain',chain,'country',country,'price',price,'shipping',shipping,'paid',paid,
    'carrier',carrier,'tracking',tracking,'drawing_url',drawing_url,'lang',lang,
    'approval_token', case when status in ('drawing_sent','changes_requested') then approval_token end)
  from reservations where ref_code = ref and view_token = tok and view_token is not null;
$$;
create or replace function get_approval(ref text, tok text) returns json
language sql security definer set search_path = public as $$
  select json_build_object('order_no',order_no,'name_ar',name_ar,'name_en',name_en,'font',font,'metal',metal,'chain',chain,
    'drawing_url',drawing_url,'status',status,'lang',lang)
  from reservations where ref_code = ref and approval_token = tok and approval_token is not null;
$$;

-- ===== 2026-12-09 track lookup =====
-- Idempotent. For POST /api/track: a customer without their tracking link types the order number
-- and email; the function checks both and answers with the tracking link. Each try is recorded by
-- hashed IP (never the raw IP) so a connection gets at most 5 tries an hour. Removes no access.

create table if not exists track_lookups (
  id         bigint generated always as identity primary key,
  ip_hash    text not null check (ip_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);
create index if not exists track_lookups_ip_created_idx on track_lookups (ip_hash, created_at);
-- only the service role (the Pages Function) touches it: RLS on, no policies
alter table track_lookups enable row level security;
revoke all on track_lookups from anon, authenticated;

-- records one try and returns how many tries this hashed IP made in the last hour, this one included
create or replace function track_lookup_hit(h text) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if h !~ '^[0-9a-f]{64}$' then raise exception 'bad_hash'; end if;
  perform pg_advisory_xact_lock(hashtext('khatt:track:' || h));  -- two parallel tries cannot both see 4
  delete from track_lookups where created_at < now() - interval '1 day';
  select count(*) into n from track_lookups where ip_hash = h and created_at > now() - interval '1 hour';
  insert into track_lookups (ip_hash) values (h);
  return n + 1;
end $$;
revoke execute on function track_lookup_hit(text) from public, anon, authenticated;
grant execute on function track_lookup_hit(text) to service_role;

