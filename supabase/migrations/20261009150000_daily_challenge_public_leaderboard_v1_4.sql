begin;
-- V1.4: all participants use their public Euresia pseudonym.
-- Keep the V1.3 RPC contract, cutoff and ranking; legacy preferences are inert.
-- V1.3 seats used score DESC, visible username COLLATE "C" NULLS LAST, run ID.
-- Immutable run ID preserves the former order among masked tied players and
-- removes name/preference dependency. Exact preservation of all old seats is
-- impossible without freezing the former names/preferences. IDs stay private.
create or replace function public.get_daily_challenge_yesterday_leaderboard_v1_3(p_actor_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_date date:=(current_timestamp at time zone 'Europe/Paris')::date-1; v_result jsonb;
begin
 with eligible as (
  select r.user_id,r.id,
   p.username,
   count(*) filter(where a.is_correct)::integer correct_answers
  from public.daily_challenges_v1 c join public.daily_challenge_runs_v1 r on r.challenge_id=c.id
  join public.daily_challenge_answers_v1 a on a.run_id=r.id
  left join public.profiles p on p.id=r.user_id
  where c.challenge_date=v_date and r.status='completed'
   and r.completed_at>=(v_date::timestamp at time zone 'Europe/Paris')
   and r.completed_at<((v_date+1)::timestamp at time zone 'Europe/Paris')
  group by r.user_id,r.id,p.username having count(*)=7
 ), ranked as (
  select *,rank() over(order by correct_answers desc)::integer place,
   row_number() over(order by correct_answers desc,id) seat
  from eligible
 ), public_rows as (
  select seat,user_id,jsonb_build_object('rank',place,'username',username,
   'correctAnswers',correct_answers,'isSelf',user_id=p_actor_id) item from ranked
 )
 select jsonb_build_object('challengeDate',v_date,'participants',(select count(*) from ranked),
  'top',coalesce((select jsonb_agg(item order by seat) from public_rows where seat<=10),'[]'::jsonb),
  'personal',(select item||jsonb_build_object('inTopTen',seat<=10) from public_rows where user_id=p_actor_id))
 into v_result;
 return v_result;
end $$;


revoke all on function public.get_daily_challenge_yesterday_leaderboard_v1_3(uuid) from public,anon,authenticated,service_role;
grant execute on function public.get_daily_challenge_yesterday_leaderboard_v1_3(uuid) to service_role;
commit;
