\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users(id uuid primary key);
create table public.profiles(id uuid primary key references auth.users(id));
create table public.learning_sessions(id uuid primary key, user_id uuid, session_type text, status text);
create table public.themes(id uuid primary key);
create table public.chapters(id uuid primary key, theme_id uuid references public.themes(id));
create table public.knowledge_nodes(id uuid primary key, chapter_id uuid references public.chapters(id));
create table public.user_knowledge_states(user_id uuid, knowledge_node_id uuid references public.knowledge_nodes(id));
create table public.user_streaks(user_id uuid primary key, longest_streak integer);
create table public.xp_events(user_id uuid, amount integer);
create table public.user_rating_history(user_id uuid, rating_scope text, rating numeric);
create table public.duels(id uuid primary key, challenger_id uuid, opponent_id uuid, status text);
create table public.duel_answers(duel_id uuid, user_id uuid, is_correct boolean);
insert into auth.users values ('70000000-0000-0000-0000-000000000001'), ('70000000-0000-0000-0000-000000000002');
insert into public.profiles values ('70000000-0000-0000-0000-000000000001'), ('70000000-0000-0000-0000-000000000002');
insert into public.themes values ('70000000-0000-0000-0000-000000000010');
insert into public.chapters values ('70000000-0000-0000-0000-000000000011','70000000-0000-0000-0000-000000000010');
insert into public.knowledge_nodes select ('70000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid,'70000000-0000-0000-0000-000000000011' from generate_series(1,37) n;
insert into public.user_knowledge_states select '70000000-0000-0000-0000-000000000001',id from public.knowledge_nodes;
insert into public.learning_sessions select ('70000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid,'70000000-0000-0000-0000-000000000001','express','completed' from generate_series(1,8) n;
insert into public.user_streaks values ('70000000-0000-0000-0000-000000000001',4);
insert into public.xp_events select '70000000-0000-0000-0000-000000000001',150 from generate_series(1,10);
insert into public.user_rating_history values ('70000000-0000-0000-0000-000000000001','global',532.4);
insert into public.duels select ('70000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid,'70000000-0000-0000-0000-000000000001','70000000-0000-0000-0000-000000000002','completed' from generate_series(101,112) n;
insert into public.duel_answers select d.id,(case when d.id::text like '%000000000101' or d.id::text like '%000000000102' then '70000000-0000-0000-0000-000000000001' else '70000000-0000-0000-0000-000000000002' end)::uuid,true from public.duels d;
insert into public.duel_answers select id,'70000000-0000-0000-0000-000000000002',false from public.duels where id::text like '%000000000101' or id::text like '%000000000102';
\i /workspace/supabase/migrations/20261007140000_player_reward_events_v1.sql
do $$
declare s public.player_reward_state_v1%rowtype;
begin
  select * into s from public.player_reward_state_v1 where user_id='70000000-0000-0000-0000-000000000001';
  if s.completed_express_sessions<>8 or s.total_known<>37 or s.longest_streak<>4 or s.total_xp<>1500 or s.completed_duels<>12 or s.won_duels<>2 or s.best_global_rating<>532.4 then raise exception 'Historical reward baseline mismatch: %', row_to_json(s); end if;
  if exists(select 1 from public.player_reward_events_v1 where user_id=s.user_id) then raise exception 'Backfill created historical celebrations'; end if;
  insert into auth.users values ('70000000-0000-0000-0000-000000000003');
  insert into public.profiles values ('70000000-0000-0000-0000-000000000003');
  select * into s from public.player_reward_state_v1 where user_id='70000000-0000-0000-0000-000000000003';
  if s.completed_express_sessions<>0 or s.total_known<>0 or s.longest_streak<>0 or s.total_xp<>0 or s.completed_duels<>0 or s.won_duels<>0 or s.best_global_rating is not null then raise exception 'New player baseline is not zero'; end if;
  if not (select relrowsecurity from pg_class where oid='public.player_reward_events_v1'::regclass) then raise exception 'Rewards RLS is disabled'; end if;
  if has_table_privilege('anon','public.player_reward_events_v1','select') or has_table_privilege('authenticated','public.player_reward_events_v1','select') or not has_table_privilege('service_role','public.player_reward_events_v1','select') then raise exception 'Reward table ACL mismatch'; end if;
end $$;
