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
