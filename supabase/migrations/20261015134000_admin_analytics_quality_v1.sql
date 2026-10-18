-- Private aggregated reporting. Runs only with server secret; no user rows or solutions returned.
create or replace function public.admin_analytics_v1()
returns jsonb language sql stable security invoker set search_path='' as $$
with days as (
 select generate_series((now() at time zone 'UTC')::date - 29,(now() at time zone 'UTC')::date, interval '1 day')::date as day
), activity as (
 select user_id,(created_at at time zone 'UTC')::date as day from public.attempts
 where created_at >= (now() at time zone 'UTC')::date - interval '29 days'
 union
 select user_id,(started_at at time zone 'UTC')::date as day from public.mission_runs
 where started_at >= (now() at time zone 'UTC')::date - interval '29 days'
 union
 select user_id,(started_at at time zone 'UTC')::date as day from public.daily_challenge_runs_v1
 where started_at >= (now() at time zone 'UTC')::date - interval '29 days'
), eligible_cohorts as (
 select u.id, (u.created_at at time zone 'UTC')::date signup_day
 from auth.users u
 where (u.created_at at time zone 'UTC')::date >= (now() at time zone 'UTC')::date-29
), retention as (
 select
 count(*) filter(where signup_day <= (now() at time zone 'UTC')::date-1) as eligible_d1,
 count(*) filter(where signup_day <= (now() at time zone 'UTC')::date-7) as eligible_d7,
 count(*) filter(where signup_day <= (now() at time zone 'UTC')::date-1 and exists (
  select 1 from activity a where a.user_id=c.id and a.day=c.signup_day+1
 )) as returned_d1,
 count(*) filter(where signup_day <= (now() at time zone 'UTC')::date-7 and exists (
  select 1 from activity a where a.user_id=c.id and a.day=c.signup_day+7
 )) as returned_d7
 from eligible_cohorts c
), difficulty as (
 select coalesce(round(interaction_difficulty)::integer,0) level,
 count(*) as answers, count(*) filter(where is_correct) correct
 from public.attempts where interaction_difficulty between 1 and 5
 group by 1
), daily as (
 select d.day, (select count(distinct a.user_id) from activity a where a.day=d.day) active,
 (select count(*) from auth.users u where (u.created_at at time zone 'UTC')::date=d.day) signups,
 (select count(*) from public.attempts a where (a.created_at at time zone 'UTC')::date=d.day) answers
 from days d
)
select jsonb_build_object(
 'registered', (select count(*) from auth.users),
 'profiles', (select count(*) from public.profiles),
 'new_7d', (select count(*) from auth.users where created_at >= now()-interval '7 days'),
 'new_30d', (select count(*) from auth.users where created_at >= now()-interval '30 days'),
 'active_today', (select count(distinct user_id) from activity where day=(now() at time zone 'UTC')::date),
 'active_7d', (select count(distinct user_id) from activity where day >= (now() at time zone 'UTC')::date-6),
 'active_30d', (select count(distinct user_id) from activity),
 'retention_d1', (select case when eligible_d1=0 then null else round(100.0*returned_d1/eligible_d1,1) end from retention),
 'retention_d1_base', (select eligible_d1 from retention),
 'retention_d1_returned', (select returned_d1 from retention),
 'retention_d7', (select case when eligible_d7=0 then null else round(100.0*returned_d7/eligible_d7,1) end from retention),
 'retention_d7_base', (select eligible_d7 from retention),
 'retention_d7_returned', (select returned_d7 from retention),
 'mission_abandoned_24h', (select count(*) from public.mission_runs where status='in_progress' and started_at < now()-interval '24 hours'),
 'mission_eligible_24h', (select count(*) from public.mission_runs where started_at < now()-interval '24 hours'),
 'difficulty_success', (select coalesce(jsonb_agg(jsonb_build_object('level',level,'answers',answers,'correct',correct,'rate',round(correct*100.0/nullif(answers,0),1)) order by level),'[]'::jsonb) from difficulty),
 'attempts_total', (select count(*) from public.attempts),
 'mission_completed', (select count(*) from public.mission_runs where status='completed'),
 'daily_started', (select count(*) from public.daily_challenge_runs_v1),
 'daily_completed', (select count(*) from public.daily_challenge_runs_v1 where status='completed'),
 'duels_total', (select count(*) from public.duels),
 'duels_completed', (select count(*) from public.duels where status='completed'),
 'reports_open', (select count(*) from public.question_reports_v1 where status='open'),
 'reports_total', (select count(*) from public.question_reports_v1),
 'daily', (select coalesce(jsonb_agg(jsonb_build_object('day',to_char(day,'YYYY-MM-DD'),'active',active,'signups',signups,'answers',answers) order by day),'[]'::jsonb) from daily)
);
$$;
revoke all on function public.admin_analytics_v1() from public,anon,authenticated;
grant execute on function public.admin_analytics_v1() to service_role;
