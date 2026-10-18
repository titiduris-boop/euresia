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
