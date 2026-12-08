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
