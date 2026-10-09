\set ON_ERROR_STOP on
-- Uses the isolated V1.3 fixtures, including an explicitly hidden player.
begin;
do $$
declare actor uuid:='83000000-0000-0000-0000-000000000002'; board jsonb; unchanged jsonb;
begin
 board:=public.get_daily_challenge_yesterday_leaderboard_v1_3(actor);
 perform public.assert_leaderboard_v1_3(board->'personal'->>'username'='BoardPlayer002','formerly hidden public pseudonym is returned');
 perform public.assert_leaderboard_v1_3(board->'personal'->>'rank'='2','shared rank unchanged');
 perform public.assert_leaderboard_v1_3(board->'top'->1->>'rank'='2' and board->'top'->2->>'rank'='2','tied top players retain rank');
 perform public.assert_leaderboard_v1_3((board->>'participants')::integer=15 and jsonb_array_length(board->'top')=10,'cohort and Top 10 unchanged');
 perform public.assert_leaderboard_v1_3(board::text !~* 'private|email|solution|accepted_answers|[a-f0-9]{8}-[a-f0-9]{4}-','no private data or UUIDs');
 perform public.assert_leaderboard_v1_3(board->>'challengeDate'=((current_timestamp at time zone 'Europe/Paris')::date-1)::text,'yesterday only');
 unchanged:=board;
 -- Legacy preference updates and deletion have no effect on the public reader.
 update public.daily_challenge_leaderboard_preferences_v1_3 set show_username=false;
 perform public.assert_leaderboard_v1_3(public.get_daily_challenge_yesterday_leaderboard_v1_3(actor)=unchanged,'all false preferences ignored');
 delete from public.daily_challenge_leaderboard_preferences_v1_3;
 perform public.assert_leaderboard_v1_3(public.get_daily_challenge_yesterday_leaderboard_v1_3(actor)=unchanged,'absent preferences ignored');
 board:=public.get_daily_challenge_yesterday_leaderboard_v1_3('83000000-0000-0000-0000-000000000015');
 perform public.assert_leaderboard_v1_3(board->'personal'->>'username'='BoardPlayer015' and board->'personal'->>'rank'='15' and board->'personal'->>'inTopTen'='false','public personal row outside Top 10');
 for i in 16..19 loop
  perform public.assert_leaderboard_v1_3(public.get_daily_challenge_yesterday_leaderboard_v1_3(('83000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid)->'personal'='null'::jsonb,'late and current-day results excluded');
 end loop;
 -- A historical unclaimed profile must never reveal display_name (fixture email).
 update public.profiles set username=null where id=actor;
 board:=public.get_daily_challenge_yesterday_leaderboard_v1_3(actor);
 perform public.assert_leaderboard_v1_3(board->'personal'->'username'='null'::jsonb and board::text not like '%private@email.invalid%','legacy missing pseudonym has no private fallback');
end $$;
rollback;

-- Small cohorts and ties use deterministic run IDs whose order is deliberately
-- opposite to the usernames. All changes are disposable and rolled back.
begin;
do $$
declare day date:=(current_timestamp at time zone 'Europe/Paris')::date-1;
 cutoff timestamptz:=(day+1)::timestamp at time zone 'Europe/Paris';
 ch uuid; actor uuid; run uuid; board jsonb; scores integer[]; expected jsonb;
 expected_names jsonb; previous_board jsonb;
begin
 select id into ch from public.daily_challenges_v1 where challenge_date=day;
 update public.daily_challenge_runs_v1 set completed_at=cutoff where challenge_id=ch;
 for i in 1..12 loop
  actor:=('84000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid;
  run:=('85000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid;
  insert into auth.users(id) values(actor);
  update public.profiles set username='StablePlayer'||lpad((13-i)::text,2,'0'),display_name='private@email.invalid' where id=actor;
  insert into public.daily_challenge_runs_v1(id,challenge_id,user_id,status,started_at,completed_at)
  values(run,ch,actor,'completed',cutoff-interval '2 hours',cutoff);
  insert into public.daily_challenge_answers_v1(run_id,challenge_id,question_id,position,user_answer,is_correct)
  select run,ch,q.id,q.position,'{"value":"private answer"}'::jsonb,false
  from public.daily_challenge_questions_v1 q where q.challenge_id=ch;
 end loop;
 for scenario in 0..5 loop
  scores:=case scenario when 0 then array[]::integer[] when 1 then array[7]
   when 2 then array[7,6] when 3 then array[7,7,6] when 4 then array[7,6,6]
   else array_fill(7,array[12]) end;
  expected:=case scenario when 0 then '[]'::jsonb when 1 then '[1]'::jsonb
   when 2 then '[1,2]'::jsonb when 3 then '[1,1,3]'::jsonb when 4 then '[1,2,2]'::jsonb
   else '[1,1,1,1,1,1,1,1,1,1]'::jsonb end;
  update public.daily_challenge_runs_v1 set completed_at=cutoff where challenge_id=ch;
  for i in 1..cardinality(scores) loop
   run:=('85000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid;
   update public.daily_challenge_runs_v1 set completed_at=cutoff-interval '1 second' where id=run;
   update public.daily_challenge_answers_v1 set is_correct=position<=scores[i] where run_id=run;
  end loop;
  board:=public.get_daily_challenge_yesterday_leaderboard_v1_3('84000000-0000-0000-0000-000000000012');
  perform public.assert_leaderboard_v1_3((board->>'participants')::integer=cardinality(scores),'actual cohort size scenario '||scenario);
  perform public.assert_leaderboard_v1_3(jsonb_array_length(board->'top')=least(10,cardinality(scores)),'Top 10 limit scenario '||scenario);
  perform public.assert_leaderboard_v1_3(coalesce((select jsonb_agg(value->'rank' order by ord) from jsonb_array_elements(board->'top') with ordinality t(value,ord)),'[]'::jsonb)=expected,'competition ranks scenario '||scenario);
  perform public.assert_leaderboard_v1_3(coalesce((select jsonb_agg(value->'correctAnswers' order by ord) from jsonb_array_elements(board->'top') with ordinality t(value,ord)),'[]'::jsonb)=coalesce(to_jsonb(scores[1:10]),'[]'::jsonb),'correct answers unchanged scenario '||scenario);
  select coalesce(jsonb_agg(name order by id),'[]'::jsonb) into expected_names from (
   select r.id,p.username name from public.daily_challenge_runs_v1 r join public.profiles p on p.id=r.user_id
   where r.challenge_id=ch and r.completed_at<cutoff order by r.id limit 10
  ) ordered;
  perform public.assert_leaderboard_v1_3(coalesce((select jsonb_agg(value->'username' order by ord) from jsonb_array_elements(board->'top') with ordinality t(value,ord)),'[]'::jsonb)=expected_names,'stable run ID seats despite reversed names scenario '||scenario);
  perform public.assert_leaderboard_v1_3(board::text !~* 'private|email|solution|accepted_answers|[a-f0-9]{8}-[a-f0-9]{4}-','safe small-cohort and boundary output');
  if scenario<5 then
   perform public.assert_leaderboard_v1_3(board->'personal'='null'::jsonb,'unranked observer');
  else
   perform public.assert_leaderboard_v1_3(board->'personal'->>'rank'='1' and board->'personal'->>'inTopTen'='false','tied player outside Top 10');
   perform public.assert_leaderboard_v1_3(public.get_daily_challenge_yesterday_leaderboard_v1_3('84000000-0000-0000-0000-000000000010')->'personal'->>'inTopTen'='true','tenth seat included');
   perform public.assert_leaderboard_v1_3(public.get_daily_challenge_yesterday_leaderboard_v1_3('84000000-0000-0000-0000-000000000011')->'personal'->>'inTopTen'='false','eleventh seat excluded');
  end if;
 end loop;
 -- Changing public names must never change seat membership or competition ranks.
 for i in 1..12 loop
  update public.profiles set username='RenamedPlayer'||lpad(i::text,2,'0')
   where id=('84000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid;
 end loop;
 board:=public.get_daily_challenge_yesterday_leaderboard_v1_3('84000000-0000-0000-0000-000000000011');
 perform public.assert_leaderboard_v1_3(board->'top'->0->>'username'='RenamedPlayer01' and board->'top'->9->>'username'='RenamedPlayer10' and board->'personal'->>'inTopTen'='false','renaming preserves seats and cutoff');
 perform public.assert_leaderboard_v1_3(board->'personal'->>'rank'='1','renaming never breaks tie');
 previous_board:=board;
 perform public.set_daily_challenge_visibility_v1_3('84000000-0000-0000-0000-000000000011',false);
 perform public.assert_leaderboard_v1_3(public.get_daily_challenge_yesterday_leaderboard_v1_3('84000000-0000-0000-0000-000000000011')=previous_board,'legacy preference never changes seats or pseudonyms');
end $$;
rollback;

do $$
declare role_name text; fn regprocedure:='public.get_daily_challenge_yesterday_leaderboard_v1_3(uuid)'::regprocedure;
begin
 foreach role_name in array array['anon','authenticated'] loop
  perform public.assert_leaderboard_v1_3(not has_function_privilege(role_name,fn,'execute'),'reader remains server-only');
  perform public.assert_leaderboard_v1_3(not has_table_privilege(role_name,'public.daily_challenge_answers_v1','select') and not has_table_privilege(role_name,'public.daily_challenge_runs_v1','select') and not has_table_privilege(role_name,'public.daily_challenge_question_solutions_v1','select'),'private tables remain inaccessible');
 end loop;
 perform public.assert_leaderboard_v1_3((select prosecdef and proconfig=array['search_path=""'] from pg_proc where oid=fn) and has_function_privilege('service_role',fn,'execute'),'SECURITY DEFINER search_path and service role preserved');
 perform public.assert_leaderboard_v1_3((select relrowsecurity from pg_class where oid='public.daily_challenge_leaderboard_preferences_v1_3'::regclass),'legacy preference RLS unchanged');
end $$;
