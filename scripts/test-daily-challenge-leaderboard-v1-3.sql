\set ON_ERROR_STOP on
-- Runs only inside the existing network-isolated disposable PostgreSQL container.
create function public.assert_leaderboard_v1_3(ok boolean,label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception '%',label; end if; end $$;
do $$
declare day date:=(current_timestamp at time zone 'Europe/Paris')::date-1;
 cutoff timestamptz; ch uuid; today_ch uuid; actor uuid; run uuid; score integer; board jsonb; before_answers bigint;
begin
 cutoff:=(day+1)::timestamp at time zone 'Europe/Paris';
 ch:=public.ensure_daily_challenge_v1(day);today_ch:=public.ensure_daily_challenge_v1(day+1);
 perform public.assert_leaderboard_v1_3((public.get_daily_challenge_yesterday_leaderboard_v1_3('70000000-0000-0000-0000-000000000001')->>'participants')::integer=0,'empty yesterday');
 for i in 1..19 loop
  actor:=('83000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid;
  insert into auth.users(id) values(actor);
  update public.profiles set username='BoardPlayer'||lpad(i::text,3,'0'),display_name='private@email.invalid' where id=actor;
  perform public.assert_leaderboard_v1_3(not public.get_daily_challenge_visibility_v1_3(actor),'default pseudonym is masked');
  if i<=15 then perform public.set_daily_challenge_visibility_v1_3(actor,true); end if;
  score:=case when i in(1,17,18,19) then 7 when i in(2,3) then 6 when i=4 then 3 when i=15 then 0 else 2 end;
  insert into public.daily_challenge_runs_v1(challenge_id,user_id,status,started_at,completed_at)
  values(case when i=19 then today_ch else ch end,actor,case when i=16 then 'active' else 'completed' end,
   cutoff-interval '10 hours',case when i=16 then null when i=17 then cutoff when i=18 then cutoff+interval '1 second' when i=19 then cutoff+interval '1 hour' else cutoff-interval '1 second' end)
  returning id into run;
  if i<>16 then
   insert into public.daily_challenge_answers_v1(run_id,challenge_id,question_id,position,user_answer,is_correct)
   select run,q.challenge_id,q.id,q.position,'{"value":"private answer"}'::jsonb,q.position<=score
   from public.daily_challenge_questions_v1 q where q.challenge_id=case when i=19 then today_ch else ch end;
  end if;
 end loop;
 board:=public.get_daily_challenge_yesterday_leaderboard_v1_3('83000000-0000-0000-0000-000000000015');
 perform public.assert_leaderboard_v1_3(board->>'challengeDate'=day::text,'yesterday only');
 perform public.assert_leaderboard_v1_3((board->>'participants')::integer=15,'completed in time only');
 perform public.assert_leaderboard_v1_3(jsonb_array_length(board->'top')=10,'ten seats');
 perform public.assert_leaderboard_v1_3(board->'top'->0->>'rank'='1' and board->'top'->0->>'correctAnswers'='7','7/7 rank one');
 perform public.assert_leaderboard_v1_3(board->'top'->1->>'rank'='2' and board->'top'->2->>'rank'='2','6/7 shared rank');
 perform public.assert_leaderboard_v1_3(board->'top'->3->>'rank'='4' and board->'top'->3->>'correctAnswers'='3','competition rank after tie');
 perform public.assert_leaderboard_v1_3(board->'personal'->>'rank'='15' and board->'personal'->>'correctAnswers'='0' and board->'personal'->>'inTopTen'='false','personal outside top ten');
 perform public.assert_leaderboard_v1_3(board::text !~* 'private|email|solution|accepted_answers|[a-f0-9]{8}-[a-f0-9]{4}-','no private fields or UUIDs');
 perform public.assert_leaderboard_v1_3(public.get_daily_challenge_yesterday_leaderboard_v1_3('83000000-0000-0000-0000-000000000016')->'personal'='null'::jsonb,'active run excluded');
 perform public.assert_leaderboard_v1_3(public.get_daily_challenge_yesterday_leaderboard_v1_3('83000000-0000-0000-0000-000000000017')->'personal'='null'::jsonb,'exact midnight excluded');
 perform public.assert_leaderboard_v1_3(public.get_daily_challenge_yesterday_leaderboard_v1_3('83000000-0000-0000-0000-000000000018')->'personal'='null'::jsonb,'late completion excluded');
 perform public.set_daily_challenge_visibility_v1_3('83000000-0000-0000-0000-000000000002',false);
 board:=public.get_daily_challenge_yesterday_leaderboard_v1_3('83000000-0000-0000-0000-000000000002');
 perform public.assert_leaderboard_v1_3(board->'personal'->'username'='null'::jsonb and board->'personal'->>'rank'='2','hidden identity retains rank');
 perform public.assert_leaderboard_v1_3((board->>'participants')::integer=15 and board::text not like '%BoardPlayer002%','mask never changes cohort or leaks pseudonym');
 perform public.assert_leaderboard_v1_3(public.get_daily_challenge_visibility_v1_3('83000000-0000-0000-0000-000000000003'),'other preference unchanged');
 -- Completing an old active run after the board was read cannot add a late winner.
 select id into run from public.daily_challenge_runs_v1 where challenge_id=ch and user_id='83000000-0000-0000-0000-000000000016';
 insert into public.daily_challenge_answers_v1(run_id,challenge_id,question_id,position,user_answer,is_correct)
 select run,ch,q.id,q.position,'{"value":true}'::jsonb,true from public.daily_challenge_questions_v1 q where q.challenge_id=ch;
 update public.daily_challenge_runs_v1 set status='completed',completed_at=cutoff+interval '2 seconds' where id=run;
 perform public.assert_leaderboard_v1_3(public.get_daily_challenge_yesterday_leaderboard_v1_3('83000000-0000-0000-0000-000000000002')=board,'late completion does not change published standings');
 select count(*) into before_answers from public.daily_challenge_answers_v1;
 perform public.get_daily_challenge_yesterday_leaderboard_v1_3('83000000-0000-0000-0000-000000000003');
 perform public.assert_leaderboard_v1_3((select count(*) from public.daily_challenge_answers_v1)=before_answers,'reader does not mutate answers');
end $$;
-- DST midnight conversion, not an assumed 24-hour duration.
select public.assert_leaderboard_v1_3(('2026-03-30'::timestamp at time zone 'Europe/Paris')='2026-03-29 22:00Z'::timestamptz,'spring cutoff');
select public.assert_leaderboard_v1_3(('2026-10-26'::timestamp at time zone 'Europe/Paris')='2026-10-25 23:00Z'::timestamptz,'autumn cutoff');
select public.assert_leaderboard_v1_3(extract(epoch from (('2026-03-30'::timestamp at time zone 'Europe/Paris')-('2026-03-29'::timestamp at time zone 'Europe/Paris')))=23*3600,'spring day is 23 hours');
select public.assert_leaderboard_v1_3(extract(epoch from (('2026-10-26'::timestamp at time zone 'Europe/Paris')-('2026-10-25'::timestamp at time zone 'Europe/Paris')))=25*3600,'autumn day is 25 hours');
select public.assert_leaderboard_v1_3(to_regprocedure('public.get_daily_challenge_yesterday_leaderboard_v1_3(uuid,date)') is null,'no date override');
select public.assert_leaderboard_v1_3(relrowsecurity,'preferences RLS') from pg_class where oid='public.daily_challenge_leaderboard_preferences_v1_3'::regclass;
do $$
declare role_name text; fn text;
begin
 foreach role_name in array array['anon','authenticated'] loop
  perform public.assert_leaderboard_v1_3(not has_table_privilege(role_name,'public.daily_challenge_leaderboard_preferences_v1_3','select,update,insert'),'no direct preference access');
  perform public.assert_leaderboard_v1_3(not has_table_privilege(role_name,'public.daily_challenge_answers_v1','select') and not has_table_privilege(role_name,'public.daily_challenge_runs_v1','select') and not has_table_privilege(role_name,'public.daily_challenge_question_solutions_v1','select'),'private tables remain inaccessible');
  foreach fn in array array['public.get_daily_challenge_visibility_v1_3(uuid)','public.set_daily_challenge_visibility_v1_3(uuid,boolean)','public.get_daily_challenge_yesterday_leaderboard_v1_3(uuid)'] loop
   perform public.assert_leaderboard_v1_3(not has_function_privilege(role_name,fn,'execute'),'no forged actor call');
  end loop;
 end loop;
end $$;
select public.assert_leaderboard_v1_3(prosecdef and proconfig=array['search_path=""'] and has_function_privilege('service_role',oid,'execute'),'secured server RPC') from pg_proc where proname in('get_daily_challenge_visibility_v1_3','set_daily_challenge_visibility_v1_3','get_daily_challenge_yesterday_leaderboard_v1_3');
