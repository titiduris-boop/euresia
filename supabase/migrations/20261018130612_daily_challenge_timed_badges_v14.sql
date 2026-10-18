begin;
-- V1.4: opt-in time-aware previous-day ranking. Do not replace the V1.3 RPC.
-- Official seven-question scoring/XP, medal thresholds and old ranks are untouched.
create or replace function public.get_daily_challenge_yesterday_leaderboard_v1_5(p_actor_id uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare
 v_date date:=(current_timestamp at time zone 'Europe/Paris')::date-1;
 v_result jsonb;
begin
 if p_actor_id is null then raise exception 'Authenticated actor required'; end if;
 with eligible as (
  select r.user_id,r.id,p.username,
   count(*) filter(where a.is_correct)::integer correct_answers,
   case when r.started_at is not null and r.completed_at>=r.started_at
    then greatest(1,ceil(extract(epoch from(r.completed_at-r.started_at))))::integer
    else null end elapsed_seconds
  from public.daily_challenges_v1 c
  join public.daily_challenge_runs_v1 r on r.challenge_id=c.id
  join public.daily_challenge_answers_v1 a on a.run_id=r.id
  left join public.profiles p on p.id=r.user_id
  where c.challenge_date=v_date and r.status='completed'
   and r.completed_at>=(v_date::timestamp at time zone 'Europe/Paris')
   and r.completed_at<((v_date+1)::timestamp at time zone 'Europe/Paris')
  group by r.user_id,r.id,p.username,r.started_at,r.completed_at
  having count(*)=7
 ), ranked as (
  select *,rank() over(order by correct_answers desc,elapsed_seconds asc nulls last)::integer place,
   row_number() over(order by correct_answers desc,elapsed_seconds asc nulls last,id) seat
  from eligible
 ), public_rows as (
  select seat,user_id,jsonb_build_object(
    'rank',place,'username',username,'correctAnswers',correct_answers,
    'elapsedSeconds',elapsed_seconds,'isSelf',user_id=p_actor_id
  ) item from ranked
 )
 select jsonb_build_object(
  'challengeDate',v_date,
  'participants',(select count(*) from ranked),
  'top',coalesce((select jsonb_agg(item order by seat) from public_rows where seat<=10),'[]'::jsonb),
  'personal',(select item||jsonb_build_object('inTopTen',seat<=10) from public_rows where user_id=p_actor_id)
 ) into v_result;
 return v_result;
end $$;

-- Lifetime badge facts: count only completed and fully answered seven-question
-- challenges. Read-only, server-controlled actor. No extra access to answers.
create or replace function public.get_profile_daily_badge_facts_v14(p_actor_id uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare v_result jsonb;
begin
 if p_actor_id is null then raise exception 'Authenticated actor required'; end if;
 with completed as (
  select r.id,
   count(*) filter(where a.is_correct)::integer correct_answers
  from public.daily_challenge_runs_v1 r
  join public.daily_challenge_answers_v1 a on a.run_id=r.id
  where r.user_id=p_actor_id and r.status='completed' and r.completed_at is not null
  group by r.id having count(*)=7
 )
 select jsonb_build_object(
   'completed_daily_challenges',count(*)::integer,
   'perfect_daily_challenges',count(*) filter(where correct_answers=7)::integer,
   'daily_correct_answers',coalesce(sum(correct_answers),0)::integer
 ) into v_result from completed;
 return v_result;
end $$;

revoke all on function public.get_daily_challenge_yesterday_leaderboard_v1_5(uuid),
 public.get_profile_daily_badge_facts_v14(uuid) from public,anon,authenticated,service_role;
grant execute on function public.get_daily_challenge_yesterday_leaderboard_v1_5(uuid),
 public.get_profile_daily_badge_facts_v14(uuid) to service_role;
commit;
