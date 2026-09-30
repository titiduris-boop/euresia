-- Atomic XP decision using existing mission_runs and immutable xp_events.
-- No new table, no change to the XP amount. Deploy before the API change.
create or replace function public.ensure_mission_completion_xp_v1(
  p_user_id uuid,
  p_mission_run_id uuid,
  p_amount integer,
  p_model_version text
)
returns table (xp_awarded integer, xp_event_created boolean, total_xp bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_run public.mission_runs%rowtype;
  v_amount integer;
  v_created boolean := false;
  v_blocked boolean;
begin
  select * into v_run from public.mission_runs
  where id = p_mission_run_id and user_id = p_user_id;
  if not found or v_run.status <> 'completed' or v_run.completed_at is null then
    raise exception 'Completed mission run required';
  end if;

  -- Serialize rewards for this user + mission across API processes.
  -- Hash collisions only serialize unrelated decisions; they never award XP.
  perform pg_advisory_xact_lock(hashtextextended(
    p_user_id::text || ':' || v_run.mission_id::text, 0
  ));

  -- Existing rewards always win, including rewards predating this policy.
  select amount into v_amount from public.xp_events
  where mission_run_id = p_mission_run_id and user_id = p_user_id;

  if not found then
    -- Every previous completion counts, even if it earned no XP.
    -- Equal timestamps use run id as a deterministic chronological tie break.
    select exists (
      select 1 from public.mission_runs r
      where r.user_id = p_user_id and r.mission_id = v_run.mission_id
        and r.status = 'completed' and r.id <> v_run.id
        and r.completed_at > v_run.completed_at - interval '24 hours'
        and (r.completed_at, r.id) < (v_run.completed_at, v_run.id)
    ) into v_blocked;

    -- A delayed/out-of-order request must not award a second nearby reward
    -- after a later run already won the lock and received its immutable XP.
    if not v_blocked then
      select exists (
        select 1 from public.xp_events x
        join public.mission_runs r on r.id = x.mission_run_id
        where r.user_id = p_user_id and r.mission_id = v_run.mission_id
          and (r.completed_at, r.id) > (v_run.completed_at, v_run.id)
          and r.completed_at < v_run.completed_at + interval '24 hours'
      ) into v_blocked;
    end if;

    if not v_blocked then
      insert into public.xp_events (user_id, event_type, mission_run_id, amount, metadata)
      values (p_user_id, 'mission_completed', p_mission_run_id, p_amount,
        jsonb_build_object('model_version', p_model_version, 'eligibility_version', 'v1'))
      on conflict (mission_run_id) do nothing
      returning amount into v_amount;
      v_created := found;
      if not v_created then
        select amount into v_amount from public.xp_events
        where mission_run_id = p_mission_run_id and user_id = p_user_id;
      end if;
    end if;
  end if;

  return query select coalesce(v_amount, 0), v_created,
    coalesce((select sum(x.amount) from public.xp_events x where x.user_id = p_user_id), 0);
end;
$$;

revoke all on function public.ensure_mission_completion_xp_v1(uuid, uuid, integer, text)
from public, anon, authenticated;
grant execute on function public.ensure_mission_completion_xp_v1(uuid, uuid, integer, text)
to service_role;
