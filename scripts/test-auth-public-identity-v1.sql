-- Disposable PostgreSQL only. Real versioned public schema, minimal Supabase auth primitives.
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
\ir ../supabase/migrations/20260928125140_core_foundation.sql
create table public.missions(id uuid primary key);
create table public.attempts(id uuid primary key, created_at timestamptz default now());
create table public.mission_steps(id uuid primary key);
\ir ../supabase/migrations/20260928173056_mission_runs.sql
\ir ../supabase/migrations/20260928181731_session_engine_foundation.sql
\ir ../supabase/migrations/20260928182349_session_lifecycle.sql
\ir ../supabase/migrations/20260928174217_xp_foundation.sql
\ir ../supabase/migrations/20260928180328_streak_foundation.sql
\ir ../supabase/migrations/20261001150000_weekly_leagues_v1.sql
create function public.test_uuid(n integer) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-' || lpad(n::text,12,'0'))::uuid $$;
create function public.test_assert(ok boolean, label text) returns void language plpgsql as $$ begin if ok is distinct from true then raise exception '%',label; end if; end $$;
insert into auth.users select test_uuid(n) from generate_series(1,40) n;
update profiles set display_name='Historical private display name', timezone='Europe/Paris' where id=test_uuid(1);
insert into learning_sessions(id,user_id,status,completed_at,engine_version)
values(test_uuid(101),test_uuid(1),'completed','2026-10-01T12:00Z','v1');
select * from ensure_express_session_league_points_v1(test_uuid(1),test_uuid(101));
create table identity_before as select * from profiles;
create table membership_before as select * from league_memberships;
create table events_before as select * from league_point_events;
create table league_before as select get_weekly_league_v1(test_uuid(1),'2026-10-01T12:00Z') payload;
\ir ../supabase/migrations/20261001160000_auth_public_identity_v1.sql
select test_assert((select count(*)=40 from profiles where username is null),'legacy nullable');
select test_assert(not exists((select id,display_name,created_at,updated_at,timezone from profiles) except (select * from identity_before)),'legacy data preserved');
select test_assert((select payload=get_weekly_league_v1(test_uuid(1),'2026-10-01T12:00Z') from league_before),'legacy fallback identical');
set role service_role;
select test_assert(claim_username_v1(test_uuid(1),'  Titouan  ')='claimed','trim claim');
select test_assert(claim_username_v1(test_uuid(1),'titouan')='claimed','idempotent same identity');
select test_assert(claim_username_v1(test_uuid(1),'Different')='already_complete','immutable choice');
select test_assert(claim_username_v1(test_uuid(2),'TITOUAN')='taken','case insensitive uniqueness');
select test_assert(claim_username_v1(test_uuid(2),'ab')='invalid','length2');
select test_assert(claim_username_v1(test_uuid(2),'abc')='claimed','length3');
select test_assert(claim_username_v1(test_uuid(3),repeat('a',20))='claimed','length20');
select test_assert(claim_username_v1(test_uuid(4),repeat('a',21))='invalid','length21');
select test_assert(claim_username_v1(test_uuid(4),'mathis42_')='claimed','letters digits underscore');
select test_assert(claim_username_v1(test_uuid(5),'mon pseudo')='invalid','space');
select test_assert(claim_username_v1(test_uuid(5),'test@email.com')='invalid','email');
select test_assert(claim_username_v1(test_uuid(5),'pseudo!')='invalid','punctuation');
select test_assert(claim_username_v1(test_uuid(5),'ADMIN')='reserved','reserved');
select test_assert(claim_username_v1(test_uuid(6),E' \t\n\r\f' || chr(11) || 'vav' || chr(11))='claimed','ASCII whitespace trim preserves v');
reset role;
select test_assert((select username='Titouan' and display_name='Historical private display name' and timezone='Europe/Paris' from profiles where id=test_uuid(1)),'case and historical columns preserved');
select test_assert(not exists((select * from league_memberships) except (select * from membership_before)) and not exists((select * from membership_before) except (select * from league_memberships)),'membership unchanged');
select test_assert(not exists((select * from league_point_events) except (select * from events_before)) and not exists((select * from events_before) except (select * from league_point_events)),'events unchanged');
do $$ declare before_row jsonb; after_row jsonb; begin
 select payload->'standings'->0 into before_row from league_before;
 after_row:=get_weekly_league_v1(test_uuid(1),'2026-10-01T12:00Z')->'standings'->0;
 perform test_assert(after_row->>'displayName'='Titouan','League username immediate');
 perform test_assert(before_row-'displayName'=after_row-'displayName','rank points current flag zone unchanged');
 perform test_assert((after_row-'userId')::text !~* '(email|metadata|[0-9a-f]{8}-[0-9a-f]{4})','public projection privacy');
end $$;
-- DB constraints, even for privileged writes outside RPC.
do $$ begin
 begin update profiles set username='ab' where id=test_uuid(5); raise exception 'invalid DB write accepted'; exception when check_violation then null; end;
 begin update profiles set username='test@email.com' where id=test_uuid(5); raise exception 'characters DB write accepted'; exception when check_violation then null; end;
 begin update profiles set username='OpenAI' where id=test_uuid(5); raise exception 'reserved DB write accepted'; exception when check_violation then null; end;
 begin update profiles set username='titouan' where id=test_uuid(5); raise exception 'duplicate DB write accepted'; exception when unique_violation then null; end;
end $$;
select test_assert(not has_function_privilege('authenticated','claim_username_v1(uuid,text)','execute') and not has_function_privilege('anon','claim_username_v1(uuid,text)','execute'),'server-only RPC');
select test_assert(not has_column_privilege('authenticated','profiles','username','update'),'no browser username write');
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select test_assert((select count(*)=1 from profiles),'own profile RLS');
do $$ begin
 begin perform claim_username_v1('00000000-0000-0000-0000-000000000002','Hacked'); raise exception 'A claimed for B'; exception when insufficient_privilege then null; end;
 begin update profiles set username='Hacked' where id='00000000-0000-0000-0000-000000000002'; raise exception 'A updated B username'; exception when insufficient_privilege then null; end;
 begin update profiles set username='Hacked' where id='00000000-0000-0000-0000-000000000001'; raise exception 'browser bypassed claim'; exception when insufficient_privilege then null; end;
end $$;
update profiles set display_name='forbidden B update' where id='00000000-0000-0000-0000-000000000002';
reset role;
select test_assert((select display_name is null from profiles where id=test_uuid(2)),'A cannot update B historical column');
insert into auth.users values(test_uuid(41));
select test_assert((select username is null from profiles where id=test_uuid(41)),'new auth trigger unchanged');
select 'Step 23 SQL passed';
