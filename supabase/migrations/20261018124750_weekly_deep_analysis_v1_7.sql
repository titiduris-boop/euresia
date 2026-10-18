-- V1.7 weekly optional deep diagnostics. Existing history and ratings stay immutable.
-- This is additive to player data: replace the single-deep unique index with
-- a single-initial unique index, while retaining the one-active-run index.
-- Old ensure_diagnostic_run_v1_6 / v3 entrypoints still return an existing
-- completed deep analysis. Only the new, private v1.7 RPC allows repetition.

drop index if exists public.diagnostic_runs_stage_v1_6_unique;
create unique index if not exists diagnostic_runs_initial_stage_unique_v1_7
 on public.diagnostic_runs(user_id) where analysis_kind='initial';

create index if not exists diagnostic_runs_deep_completed_recent_v1_7
 on public.diagnostic_runs(user_id,completed_at desc)
 where analysis_kind='deep' and status='completed';

create or replace function public.ensure_deep_retake_v1_7(
 p_actor_id uuid, p_expected_release text
) returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
 r public.diagnostic_runs%rowtype;
 v_initial uuid;
 v_last_completed timestamptz;
 v_active_release text;
begin
 if p_actor_id is null or nullif(btrim(p_expected_release),'') is null then
  raise exception 'Invalid deep analysis request';
 end if;

 -- Serialize with the legacy initial/deep creation and persistence lock.
 perform pg_catalog.pg_advisory_xact_lock(
  pg_catalog.hashtextextended('diagnostic-v1.6:'||p_actor_id::text,0)
 );

 -- Reuse the V3 release binding and reject stale content selections.
 select release_id into strict v_active_release
 from public.content_activation_v2 where singleton for share;
 if v_active_release is distinct from p_expected_release then
  raise exception 'Selection release changed; retry diagnostic';
 end if;
 perform pg_catalog.set_config('euresia.v3_expected_release',v_active_release,true);

 -- Active analysis ALWAYS resumes. Never create a second active run.
 select * into r from public.diagnostic_runs
 where user_id=p_actor_id and status='in_progress'
 for update;
 if found then
  if r.analysis_kind='deep' then return to_jsonb(r); end if;
  raise exception 'Another analysis is in progress';
 end if;

 if not exists(select 1 from public.user_onboarding_profiles
    where user_id=p_actor_id and completed_at is not null) then
   raise exception 'Onboarding required';
 end if;

 select max(completed_at) into v_last_completed
 from public.diagnostic_runs
 where user_id=p_actor_id and analysis_kind='deep' and status='completed';
 if v_last_completed is not null
    and pg_catalog.clock_timestamp() < v_last_completed + interval '7 days' then
  raise exception 'WEEKLY_DEEP_COOLDOWN'
    using errcode='P0001';
 end if;

 select id into v_initial from public.diagnostic_runs
 where user_id=p_actor_id and analysis_kind in ('initial','legacy_initial')
   and status='completed'
 order by completed_at asc,id limit 1;
 if v_initial is null then raise exception 'Initial analysis required'; end if;

 insert into public.diagnostic_runs(
   user_id,analysis_kind,initial_run_id,status,target_question_count,engine_version
 )
 values (p_actor_id,'deep',v_initial,'in_progress',30,'v1.7')
 returning * into r;
 return to_jsonb(r);
end
$$;

revoke all on function public.ensure_deep_retake_v1_7(uuid,text)
 from public,anon,authenticated,service_role;
grant execute on function public.ensure_deep_retake_v1_7(uuid,text) to service_role;

-- Safety invariants retained: diagnostic_runs_active_user_unique_idx,
-- diagnostic_run_facts_v1_6, immutable completed snapshots and the existing
-- exclusion checks in persist_diagnostic_plan_v1_6.
