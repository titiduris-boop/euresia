-- =========================================================
-- Culture Point G — Session lifecycle
-- =========================================================

-- One Session slot can have only one Mission run.

create unique index mission_runs_session_slot_unique_idx
on public.mission_runs (
  session_slot_id
)
where session_slot_id is not null;


-- ---------------------------------------------------------
-- Keep Session lifecycle synchronized with Mission runs.
-- ---------------------------------------------------------

create or replace function public.sync_session_lifecycle_from_mission_run()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin

  -- Standalone Mission:
  -- nothing to synchronize.

  if new.learning_session_id is null
     or new.session_slot_id is null then
    return new;
  end if;


  -- -------------------------------------------------------
  -- Mission started
  -- -------------------------------------------------------

  if new.status = 'in_progress' then

    update public.session_slots
    set
      status = 'in_progress',
      started_at = coalesce(
        started_at,
        new.started_at,
        now()
      )
    where id = new.session_slot_id
      and learning_session_id =
        new.learning_session_id
      and mission_id =
        new.mission_id
      and status in (
        'pending',
        'in_progress'
      );


    update public.learning_sessions
    set
      status = 'in_progress',
      started_at = coalesce(
        started_at,
        new.started_at,
        now()
      )
    where id =
      new.learning_session_id
      and user_id =
        new.user_id
      and status in (
        'planned',
        'in_progress'
      );

  end if;


  -- -------------------------------------------------------
  -- Mission completed
  -- -------------------------------------------------------

  if new.status = 'completed' then

    update public.session_slots
    set
      status = 'completed',

      started_at = coalesce(
        started_at,
        new.started_at,
        now()
      ),

      completed_at = coalesce(
        completed_at,
        new.completed_at,
        now()
      )

    where id =
      new.session_slot_id

      and learning_session_id =
        new.learning_session_id

      and mission_id =
        new.mission_id;


    -- Complete the Learning Session only when
    -- every slot has been completed or skipped.

    if not exists (
      select 1
      from public.session_slots
      where learning_session_id =
        new.learning_session_id

        and status not in (
          'completed',
          'skipped'
        )
    ) then

      update public.learning_sessions
      set
        status = 'completed',

        started_at = coalesce(
          started_at,
          new.started_at,
          now()
        ),

        completed_at = coalesce(
          completed_at,
          new.completed_at,
          now()
        )

      where id =
        new.learning_session_id

        and user_id =
          new.user_id;

    end if;

  end if;


  return new;
end;
$$;


create trigger mission_runs_sync_session_lifecycle
after insert or update of status
on public.mission_runs
for each row
execute function public.sync_session_lifecycle_from_mission_run();