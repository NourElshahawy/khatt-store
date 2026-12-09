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

-- Rollback:
--   drop function if exists track_lookup_hit(text);
--   drop table if exists track_lookups;
