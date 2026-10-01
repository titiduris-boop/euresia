-- EMPTY disposable PostgreSQL only; minimal auth fixture, real Session foundation.
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
\ir ../supabase/migrations/20260928125140_core_foundation.sql
create table public.missions(id uuid primary key);
create table public.attempts(id uuid primary key, created_at timestamptz default now());
create table public.mission_steps(id uuid primary key);
\ir ../supabase/migrations/20260928173056_mission_runs.sql
\ir ../supabase/migrations/20260928181731_session_engine_foundation.sql
\ir ../supabase/migrations/20260928182349_session_lifecycle.sql
\ir ../supabase/migrations/20260928174217_xp_foundation.sql
\ir ../supabase/migrations/20260928180328_streak_foundation.sql
-- Remove the versioned legacy profile system before applying Weekly League.
drop trigger on_auth_user_created on auth.users;
drop function public.handle_new_user();
drop table public.profiles;
\ir ../supabase/migrations/20261001150000_weekly_leagues_v1.sql
create function public.test_uuid(n integer) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-' || lpad(n::text,12,'0'))::uuid $$;
insert into auth.users select test_uuid(n) from generate_series(1,100) n;
insert into missions values(test_uuid(900));
create function public.test_session(n integer, usr integer, at_time timestamptz, completed boolean default true) returns void language sql as $$
  insert into learning_sessions(id, user_id, status, completed_at, engine_version)
  values(test_uuid(n), test_uuid(usr), case when completed then 'completed' else 'in_progress' end, case when completed then at_time else null end, 'v1')
$$;
create function public.test_award(n integer, usr integer, expected integer) returns void language plpgsql as $$
declare a integer; begin
  select league_points_awarded into a from ensure_express_session_league_points_v1(test_uuid(usr),test_uuid(n));
  if a <> expected then raise exception 'Session % expected % got %',n,expected,a; end if;
end $$;
create function public.test_assert(ok boolean, label text) returns void language plpgsql as $$ begin if ok is distinct from true then raise exception '%',label; end if; end $$;
-- Empty read: no lazy writes on a visit, UTC even under another SQL timezone.
set timezone = 'Pacific/Auckland';
select test_assert(get_weekly_league_v1(test_uuid(1),'2026-10-04T23:59:59.999Z')->>'startsAt' = '2026-09-28T13:00:00+13:00','UTC season start');
select test_assert((get_weekly_league_v1(test_uuid(1),'2026-10-05T00:00Z')->>'participants')::int=0,'empty read');
select test_assert((select count(*) from league_seasons)=0,'read created season');
set timezone = 'UTC';
-- 25/10/5/0/0 + midnight reset + Monday boundary; retries use completion date.
select test_session(1000+n,1,'2026-10-04T12:00Z'::timestamptz + n * interval '1 minute') from generate_series(1,5) n;
select test_award(1001,1,25),test_award(1002,1,10),test_award(1003,1,5),test_award(1004,1,0),test_award(1005,1,0);
select test_award(1001,1,25), test_award(1005,1,0);
select test_assert((select sum(amount) from league_point_events where user_id=test_uuid(1))=40,'daily cap');
select test_session(1006,1,'2026-10-05T00:00Z');
select test_award(1006,1,25);
select test_assert((select count(*) from league_memberships where user_id=test_uuid(1))=2,'Monday season');
select test_session(1007,1,'2026-10-06T00:00Z'); select test_award(1007,1,25);
select test_assert((select count(*) from league_point_events where learning_session_id=test_uuid(1001))=1,'unique event');
-- Eligibility: wrong user, missing standalone/targeted/diagnostic id and incomplete.
select test_session(1008,1,'2026-10-06T12:00Z',false);
do $$ begin
  begin perform ensure_express_session_league_points_v1(test_uuid(2),test_uuid(1001)); raise exception 'wrong user accepted'; exception when raise_exception then if sqlerrm='wrong user accepted' then raise; end if; end;
  begin perform ensure_express_session_league_points_v1(test_uuid(1),test_uuid(9999)); raise exception 'non session accepted'; exception when raise_exception then if sqlerrm='non session accepted' then raise; end if; end;
  begin perform ensure_express_session_league_points_v1(test_uuid(1),test_uuid(1008)); raise exception 'incomplete accepted'; exception when raise_exception then if sqlerrm='incomplete accepted' then raise; end if; end;
end $$;
-- Actual Mission runs, answer score and difficulty cannot change economics.
insert into mission_runs(id,user_id,mission_id,status,completed_at,correct_answers,total_answers)
values(test_uuid(950),test_uuid(2),test_uuid(900),'completed','2026-10-06T12:00Z',3,3);
select test_assert((select count(*) from league_point_events where user_id=test_uuid(2))=0,'standalone LP');
select test_session(2000+n,n,'2026-09-28T12:00Z') from generate_series(10,30) n;
-- 1,9,10,20,21 participants; deterministic timestamps and seat order.
select test_award(2010,10,25);
select test_assert((get_weekly_league_v1(test_uuid(10),'2026-09-29T00:00Z')->>'participants')::int=2,'first group includes previous participant');
select test_award(2000+n,n,25) from generate_series(11,17) n;
select test_assert((get_weekly_league_v1(test_uuid(10),'2026-09-29T00:00Z')->>'participants')::int=9,'9 participants');
select test_assert(not exists(select 1 from jsonb_array_elements(get_weekly_league_v1(test_uuid(10),'2026-09-29T00:00Z')->'standings') r where r->>'zone'<>'maintien'),'9 zones');
select test_award(2018,18,25);
select test_assert((get_weekly_league_v1(test_uuid(10),'2026-09-29T00:00Z')->>'participants')::int=10,'10 participants');
select test_assert((select count(*) from jsonb_array_elements(get_weekly_league_v1(test_uuid(10),'2026-09-29T00:00Z')->'standings') r where r->>'zone'='promotion')=3,'top3');
select test_assert((select count(*) from jsonb_array_elements(get_weekly_league_v1(test_uuid(10),'2026-09-29T00:00Z')->'standings') r where r->>'zone'='relegation')=3,'bottom3');
select test_award(2000+n,n,25) from generate_series(19,30) n;
select test_assert((select max(c) from (select count(*) c from league_memberships group by group_id) s)=20,'max 20');
select test_assert((select count(*) from league_groups where season_id=(select id from league_seasons where starts_at='2026-09-28T00:00Z'))=2,'21st new group');
-- Privacy: A/B together, C separate, no ids/auth in RPC JSON.
do $$ declare a jsonb; b jsonb; c jsonb; begin
 a:=get_weekly_league_v1(test_uuid(10),'2026-09-29T00:00Z'); b:=get_weekly_league_v1(test_uuid(11),'2026-09-29T00:00Z'); c:=get_weekly_league_v1(test_uuid(30),'2026-09-29T00:00Z');
 perform test_assert(jsonb_array_length(a->'standings')=20 and jsonb_array_length(b->'standings')=20,'A/B same group');
 perform test_assert(jsonb_array_length(c->'standings')=2,'C different group');
 perform test_assert(a::text !~ '(email|metadata|group_id|membership_id)','private payload');
 perform test_assert((select count(*) from jsonb_array_elements(a->'standings') r where (r->>'isCurrentUser')::boolean)=1,'current highlight');
end $$;
-- Score tie uses positive total reached first; zero additions do not change order.
select test_assert((select user_id from league_group_ranking_v1((select group_id from league_memberships where user_id=test_uuid(10) and season_id=(select id from league_seasons where starts_at='2026-09-28T00:00Z'))) where rank=2)=test_uuid(10),'positive tie reached earlier');
-- Tier transition, clamp 1 and skipped week once (top user1, bottom user28).
select test_session(3001,10,'2026-10-19T00:00Z'); select test_award(3001,10,25);
select test_assert((get_weekly_league_v1(test_uuid(10),'2026-10-19T00:00Z')->>'tierLevel')::int=2,'missed weeks single promotion');
select test_award(3001,10,25);
select test_assert((get_weekly_league_v1(test_uuid(10),'2026-10-19T00:00Z')->>'tierLevel')::int=2,'retry no double promotion');
select test_session(3002,28,'2026-10-19T00:00Z'); select test_award(3002,28,25);
select test_assert((get_weekly_league_v1(test_uuid(28),'2026-10-19T00:00Z')->>'tierLevel')::int=1,'tier1 clamp');
-- Browser has neither table access nor function access; server read never accepts a group id.
do $$ declare t text; f text; begin
 foreach t in array array['league_settings','league_seasons','league_groups','league_memberships','league_point_events'] loop
  perform test_assert(not has_table_privilege('authenticated',t,'select,insert,update,delete') and not has_table_privilege('anon',t,'select,insert,update,delete'),'browser table '||t);
  perform test_assert((select relrowsecurity from pg_class where oid=('public.'||t)::regclass),'RLS '||t);
 end loop;
 foreach f in array array['ensure_express_session_league_points_v1(uuid,uuid)','get_weekly_league_v1(uuid,timestamptz)','league_group_ranking_v1(uuid)'] loop
  perform test_assert(not has_function_privilege('authenticated',f,'execute') and not has_function_privilege('anon',f,'execute'),'browser RPC '||f);
 end loop;
 perform test_assert(has_function_privilege('service_role','ensure_express_session_league_points_v1(uuid,uuid)','execute'),'server write RPC');
 perform test_assert(not has_table_privilege('service_role','league_point_events','insert,update,delete'),'no direct event writes');
 begin update league_point_events set amount=amount; raise exception 'mutation accepted'; exception when raise_exception then if sqlerrm='mutation accepted' then raise; end if; end;
 begin delete from league_point_events; raise exception 'delete accepted'; exception when raise_exception then if sqlerrm='delete accepted' then raise; end if; end;
end $$;
set role authenticated;
do $$ begin
 begin perform * from public.league_memberships; raise exception 'browser read accepted'; exception when insufficient_privilege then null; end;
 begin perform public.get_weekly_league_v1('00000000-0000-0000-0000-000000000030','2026-09-29T00:00Z'); raise exception 'browser group C accepted'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set role service_role;
select get_weekly_league_v1('00000000-0000-0000-0000-000000000010','2026-10-19T00:00Z');
select * from ensure_express_session_league_points_v1('00000000-0000-0000-0000-000000000010','00000000-0000-0000-0000-000000003001');
reset role;
-- Step 22 identity is the stable seat label, even when ranking differs from seats.
select test_assert(to_regclass('public.profiles') is null,'no profile table required');
select test_assert(pg_get_functiondef('get_weekly_league_v1(uuid,timestamptz)'::regprocedure) !~* '(profiles|display_name|email)','no profile identity dependency');
do $$ declare payload jsonb; g uuid; begin
 payload := get_weekly_league_v1(test_uuid(10),'2026-09-29T00:00Z');
 select group_id into g from league_memberships where user_id=test_uuid(10)
   and season_id=(select id from league_seasons where starts_at='2026-09-28T00:00Z');
 perform test_assert(not exists(
   select 1 from jsonb_array_elements(payload->'standings') row
   join league_group_ranking_v1(g) ranking on ranking.user_id=(row->>'userId')::uuid
   where row->>'displayName' <> 'Joueur ' || lpad(ranking.seat_number::text,2,'0')
 ),'Joueur XX from stable seat');
 perform test_assert(payload::text !~* '(email|@|metadata)','no email in RPC payload');
 -- Mirror the UI projection: internal userId is removed before browser delivery.
 perform test_assert(not exists(
   select 1 from jsonb_array_elements(payload->'standings') row
   where (row - 'userId')::text ~* '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
     or (select array_agg(key order by key) from jsonb_object_keys(row - 'userId') key)
       <> array['displayName','isCurrentUser','leaguePoints','rank','zone']
 ),'exact public contract without UUID');
end $$;
-- Full-week maximum: 3 sessions per UTC day, independent of XP/KR/streak facts.
select test_session(6000+n,80,'2026-12-07T00:00Z'::timestamptz + ((n-1)/3) * interval '1 day' + n * interval '1 minute') from generate_series(1,21) n;
select test_award(6000+n,80,case (n-1)%3 when 0 then 25 when 1 then 10 else 5 end) from generate_series(1,21) n;
select test_assert((select sum(amount) from league_point_events where user_id=test_uuid(80))=280,'weekly maximum');
-- Explicit tie-break reached_at -> joined_at -> membership id; isolated fixture writes only.
do $$ declare g uuid; u uuid; begin
 select group_id into g from league_memberships where user_id=test_uuid(10) and season_id=(select id from league_seasons where starts_at='2026-09-28T00:00Z');
 -- Do not update events: insert a separate score-less group for deterministic zero ties.
 insert into league_groups(season_id,tier_level,group_index,capacity) select id,5,1,20 from league_seasons where starts_at='2026-09-28T00:00Z' returning id into g;
 insert into league_memberships(id,season_id,group_id,user_id,seat_number,joined_at)
 select test_uuid(7000+n),season_id,g,test_uuid(81+n),n,'2026-09-28T12:00Z' from league_groups cross join generate_series(1,10) n where id=g;
 select user_id into u from league_group_ranking_v1(g) where rank=1;
 perform test_assert(u=test_uuid(82),'membership id final tie');
 update league_memberships set joined_at='2026-09-28T11:00Z' where user_id=test_uuid(83) and group_id=g;
 select user_id into u from league_group_ranking_v1(g) where rank=1;
 perform test_assert(u=test_uuid(83),'joined_at tie');
end $$;
select test_session(7101,83,'2026-10-05T00:00Z'); select test_award(7101,83,25);
select test_assert((get_weekly_league_v1(test_uuid(83),'2026-10-05T00:00Z')->>'tierLevel')::int=5,'tier5 promotion clamp');
select test_session(7102,91,'2026-10-05T00:00Z'); select test_award(7102,91,25);
select test_assert((get_weekly_league_v1(test_uuid(91),'2026-10-05T00:00Z')->>'tierLevel')::int=4,'real relegation');
select test_session(7103,86,'2026-10-05T00:00Z'); select test_award(7103,86,25);
select test_assert((get_weekly_league_v1(test_uuid(86),'2026-10-05T00:00Z')->>'tierLevel')::int=5,'middle maintains');
select test_session(7104,30,'2026-10-05T00:00Z'); select test_award(7104,30,25);
select test_assert((get_weekly_league_v1(test_uuid(30),'2026-10-05T00:00Z')->>'tierLevel')::int=1,'small group maintains');
-- Capacity is centrally configurable: new season allocates 10 + 1 without DDL.
update league_settings set group_capacity=10 where singleton;
select test_session(8000+n,n,'2027-01-04T12:00Z') from generate_series(50,60) n;
select test_award(8000+n,n,25) from generate_series(50,60) n;
select test_assert((select string_agg(c::text,',' order by c desc) from (select count(*) c from league_memberships m join league_seasons s on s.id=m.season_id where s.starts_at='2027-01-04T00:00Z' group by group_id) q)='10,1','configurable capacity');
update league_settings set group_capacity=20 where singleton;
-- Delayed /next repairs earlier eligible completions before deciding the tariff.
select test_session(9000+n,95,'2027-02-01T12:00Z'::timestamptz+n*interval '1 minute') from generate_series(1,5) n;
select test_award(9005,95,0);
select test_assert((select string_agg(amount::text,',' order by daily_ordinal) from league_point_events where user_id=test_uuid(95))='25,10,5,0,0','out-of-order repair');
select test_award(9001,95,25);
-- Real lifecycle, wrong/perfect answers, difficulty 1/5, XP 15/999, streak 1/99.
select test_session(9200+n,n,'2027-03-01T12:00Z',false) from generate_series(2,3) n;
insert into session_slots(id,learning_session_id,position,intention,mission_id,selection_reason,target_difficulty)
select test_uuid(9300+n),test_uuid(9200+n),1,'discovery',test_uuid(900),'fixture',case n when 2 then 1 else 5 end from generate_series(2,3) n;
insert into mission_runs(id,user_id,mission_id,learning_session_id,session_slot_id,status,completed_at,correct_answers,total_answers)
select test_uuid(9400+n),test_uuid(n),test_uuid(900),test_uuid(9200+n),test_uuid(9300+n),'completed','2027-03-01T12:00Z',case n when 2 then 0 else 3 end,3 from generate_series(2,3) n;
insert into xp_events(user_id,event_type,mission_run_id,amount)
select test_uuid(n),'mission_completed',test_uuid(9400+n),case n when 2 then 15 else 999 end from generate_series(2,3) n;
insert into user_streaks(user_id,current_streak,longest_streak) values(test_uuid(2),1,1),(test_uuid(3),99,99);
select test_award(9202,2,25),test_award(9203,3,25);
select test_assert((select sum(amount) from xp_events)=1014,'LP modified XP');
select test_assert((select sum(current_streak) from user_streaks)=100,'LP modified streak');
-- KR/Mastery/Confidence/premium tables do not even exist in this fixture:
-- successful awards and the dependency audit prove no such input is required.
select test_assert(to_regclass('public.user_global_ratings') is null and to_regclass('public.user_knowledge_states') is null,'independent fixture');
select test_assert(pg_get_functiondef('ensure_express_session_league_points_v1(uuid,uuid)'::regprocedure) !~* '(rating|mastery|confidence|premium|correct_answers|difficulty|xp_events|user_streaks)','all forbidden scoring dependencies');
select 'Weekly Leagues SQL: OK' as result;
