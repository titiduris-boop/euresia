-- Run only in an empty disposable PostgreSQL database:
-- psql -v ON_ERROR_STOP=1 -f scripts/test-mission-xp-cooldown-v1.sql
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
do $$ begin create role service_role; exception when duplicate_object then null; end $$;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
create table public.missions (id uuid primary key);
create table public.attempts (id uuid primary key, created_at timestamptz default now());
create table public.mission_steps (id uuid primary key);
create function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end; $$;
\ir ../supabase/migrations/20260928173056_mission_runs.sql
\ir ../supabase/migrations/20260928174217_xp_foundation.sql
\ir ../supabase/migrations/20260930120000_mission_xp_cooldown_v1.sql

create function public.test_uuid(n integer) returns uuid language sql as $$
  select ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid
$$;
insert into auth.users values (test_uuid(1)), (test_uuid(2));
insert into public.missions select test_uuid(n) from generate_series(1, 20) n;
create function public.test_run(n integer, mission integer, completed timestamptz, usr integer default 1)
returns void language sql as $$
  insert into public.mission_runs (id, user_id, mission_id, status, completed_at)
  values (test_uuid(n), test_uuid(usr), test_uuid(mission), 'completed', completed)
$$;
create function public.test_xp(n integer, expected integer, created boolean, usr integer default 1)
returns void language plpgsql as $$
declare result record;
begin
  select * into result from public.ensure_mission_completion_xp_v1(test_uuid(usr), test_uuid(n), 50, 'v0');
  if result.xp_awarded <> expected or result.xp_event_created <> created then
    raise exception 'Run %: expected %/%, got %/%', n, expected, created, result.xp_awarded, result.xp_event_created;
  end if;
  if result.total_xp <> (select coalesce(sum(amount), 0) from public.xp_events where user_id = test_uuid(usr)) then
    raise exception 'Wrong total XP';
  end if;
end; $$;

-- First completion, retry, repeated run, unrewarded completion resets cooldown.
select test_run(101, 1, '2026-09-27 12:00Z');
select test_xp(101, 50, true);
select test_run(102, 1, '2026-09-27 14:00Z');
select test_xp(102, 0, false);
select test_xp(101, 50, false);
select test_run(103, 1, '2026-09-28 13:00Z');
select test_xp(103, 0, false);
select test_run(104, 1, '2026-09-29 13:00Z');
select test_xp(104, 50, true);
select test_xp(102, 0, false); -- much later retry still uses stored completion time

-- Exactly around the 24h boundary, independent histories.
select test_run(201, 2, '2026-09-29 12:00Z');
select test_xp(201, 50, true);
select test_run(202, 2, '2026-09-30 11:59:59.999Z');
select test_xp(202, 0, false);
select test_run(301, 3, '2026-09-29 12:00Z');
select test_xp(301, 50, true);
select test_run(302, 3, '2026-09-30 12:00Z');
select test_xp(302, 50, true);
select test_run(401, 4, '2026-09-29 12:00Z');
select test_xp(401, 50, true);
select test_run(402, 4, '2026-09-30 12:00:00.001Z');
select test_xp(402, 50, true);

-- Other user and other mission remain eligible.
select test_run(501, 1, '2026-09-29 13:01Z', 2);
select test_xp(501, 50, true, 2);
select test_run(502, 5, '2026-09-29 13:01Z');
select test_xp(502, 50, true);

-- Equal timestamps have a deterministic winner, regardless of request order.
select test_run(601, 6, '2026-09-30 12:00Z');
select test_run(602, 6, '2026-09-30 12:00Z');
select test_xp(602, 0, false);
select test_xp(601, 50, true);

-- Repair out of order: a later awarded run blocks an older nearby reward.
select test_run(702, 7, '2026-09-30 12:00Z');
select test_xp(702, 50, true);
select test_run(701, 7, '2026-09-30 11:00Z');
select test_xp(701, 0, false);
select test_xp(702, 50, false);

-- Preserve old immutable rewards even if this policy would now suppress them.
select test_run(801, 8, '2026-09-30 11:00Z');
select test_run(802, 8, '2026-09-30 12:00Z');
insert into public.xp_events (user_id, event_type, mission_run_id, amount)
values (test_uuid(1), 'mission_completed', test_uuid(802), 50);
select test_xp(802, 50, false);

do $$ begin
  if has_function_privilege('authenticated', 'public.ensure_mission_completion_xp_v1(uuid,uuid,integer,text)', 'execute')
     or has_function_privilege('anon', 'public.ensure_mission_completion_xp_v1(uuid,uuid,integer,text)', 'execute') then
    raise exception 'Browser must not execute XP RPC';
  end if;
  begin
    perform public.ensure_mission_completion_xp_v1(test_uuid(2), test_uuid(101), 50, 'v0');
    raise exception 'Wrong user should fail';
  exception when raise_exception then
    if sqlerrm <> 'Completed mission run required' then raise; end if;
  end;
end $$;
select 'XP SQL scenarios: OK' as result;
