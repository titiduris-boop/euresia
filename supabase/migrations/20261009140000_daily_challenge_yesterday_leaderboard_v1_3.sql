begin;
-- Private, opt-in public pseudonym. Masked players still count in the ranking.
create table public.daily_challenge_leaderboard_preferences_v1_3 (
 user_id uuid primary key references auth.users(id) on delete cascade,
 show_username boolean not null default false
);
alter table public.daily_challenge_leaderboard_preferences_v1_3 enable row level security;
revoke all on public.daily_challenge_leaderboard_preferences_v1_3 from public,anon,authenticated,service_role;

create function public.get_daily_challenge_visibility_v1_3(p_actor_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select coalesce((select show_username from public.daily_challenge_leaderboard_preferences_v1_3 where user_id=p_actor_id),false);
$$;
create function public.set_daily_challenge_visibility_v1_3(p_actor_id uuid,p_show_username boolean)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if p_actor_id is null or p_show_username is null then raise exception 'Invalid preference'; end if;
 insert into public.daily_challenge_leaderboard_preferences_v1_3(user_id,show_username)
 values(p_actor_id,p_show_username) on conflict(user_id) do update set show_username=excluded.show_username;
 return p_show_username;
end $$;

-- No date argument: even a forged server-action parameter cannot request today.
-- The cutoff is local midnight converted to timestamptz, rather than +24 hours:
-- Paris DST days can last 23 or 25 hours. Late completions never enter the cohort.
create function public.get_daily_challenge_yesterday_leaderboard_v1_3(p_actor_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_date date:=(current_timestamp at time zone 'Europe/Paris')::date-1; v_result jsonb;
begin
 with eligible as (
  select r.user_id,r.id,
   case when coalesce(pref.show_username,false) then p.username else null end username,
   count(*) filter(where a.is_correct)::integer correct_answers
  from public.daily_challenges_v1 c join public.daily_challenge_runs_v1 r on r.challenge_id=c.id
  join public.daily_challenge_answers_v1 a on a.run_id=r.id
  left join public.profiles p on p.id=r.user_id
  left join public.daily_challenge_leaderboard_preferences_v1_3 pref on pref.user_id=r.user_id
  where c.challenge_date=v_date and r.status='completed'
   and r.completed_at>=(v_date::timestamp at time zone 'Europe/Paris')
   and r.completed_at<((v_date+1)::timestamp at time zone 'Europe/Paris')
  group by r.user_id,r.id,p.username,pref.show_username having count(*)=7
 ), ranked as (
  select *,rank() over(order by correct_answers desc)::integer place,
   row_number() over(order by correct_answers desc,username collate "C" nulls last,id) seat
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

-- Only authenticated server code may call these RPCs, using its resolved actor.
-- No additional access to profiles, answers, runs or private solutions is granted.
revoke all on function public.get_daily_challenge_visibility_v1_3(uuid),
 public.set_daily_challenge_visibility_v1_3(uuid,boolean),
 public.get_daily_challenge_yesterday_leaderboard_v1_3(uuid) from public,anon,authenticated,service_role;
grant execute on function public.get_daily_challenge_visibility_v1_3(uuid),
 public.set_daily_challenge_visibility_v1_3(uuid,boolean),
 public.get_daily_challenge_yesterday_leaderboard_v1_3(uuid) to service_role;
commit;
