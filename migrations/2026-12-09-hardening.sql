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
