-- =========================================================
-- Culture Point G — Session Engine foundation
-- =========================================================
--
-- learning_sessions = a planned gameplay session
-- session_slots     = decisions made by the Session Engine
--
-- V0 Express:
-- one Session may initially contain only one Mission,
-- but the model already supports several slots.
-- =========================================================


-- ---------------------------------------------------------
-- Learning sessions
-- ---------------------------------------------------------

create table public.learning_sessions (
  id uuid primary key
    default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  session_type text not null
    default 'express'
    check (
      session_type in (
        'express'
      )
    ),

  status text not null
    default 'planned'
    check (
      status in (
        'planned',
        'in_progress',
        'completed',
        'abandoned'
      )
    ),

  engine_version text not null
    default 'v0',

  started_at timestamptz,

  completed_at timestamptz,

  created_at timestamptz not null
    default now(),

  updated_at timestamptz not null
    default now(),

  check (
    (
      status = 'completed'
      and completed_at is not null
    )
    or
    status <> 'completed'
  )
);


create trigger learning_sessions_set_updated_at
before update on public.learning_sessions
for each row
execute function public.set_updated_at();


-- ---------------------------------------------------------
-- Only one active Express session per user
-- ---------------------------------------------------------

create unique index learning_sessions_one_active_express_idx
on public.learning_sessions (
  user_id,
  session_type
)
where status in (
  'planned',
  'in_progress'
);


-- ---------------------------------------------------------
-- Session slots
-- ---------------------------------------------------------
--
-- A slot records WHY the engine selected a Mission.
--
-- This is important for:
-- debugging,
-- analytics,
-- future personalization.
-- ---------------------------------------------------------

create table public.session_slots (
  id uuid primary key
    default gen_random_uuid(),

  learning_session_id uuid not null
    references public.learning_sessions(id)
    on delete cascade,

  position smallint not null
    check (
      position >= 1
    ),

  intention text not null
    check (
      intention in (
        'consolidation',
        'progression',
        'discovery',
        'surprise'
      )
    ),

  mission_id uuid not null
    references public.missions(id)
    on delete restrict,

  status text not null
    default 'pending'
    check (
      status in (
        'pending',
        'in_progress',
        'completed',
        'skipped'
      )
    ),

  -- Score produced by Session Engine.
  priority_score numeric,

  -- Human-readable explanation useful for dev/analytics.
  selection_reason text not null,

  -- Number of candidates considered before selection.
  candidate_count integer not null
    default 0
    check (
      candidate_count >= 0
    ),

  -- Difficulty zone requested by engine.
  target_difficulty numeric
    check (
      target_difficulty is null
      or (
        target_difficulty >= 1
        and target_difficulty <= 5
      )
    ),

  started_at timestamptz,

  completed_at timestamptz,

  created_at timestamptz not null
    default now(),

  unique (
    learning_session_id,
    position
  )
);


-- ---------------------------------------------------------
-- Link Mission runs to Sessions
-- ---------------------------------------------------------

alter table public.mission_runs
add column learning_session_id uuid
references public.learning_sessions(id)
on delete set null;


alter table public.mission_runs
add column session_slot_id uuid
references public.session_slots(id)
on delete set null;


-- ---------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------

create index learning_sessions_user_created_idx
on public.learning_sessions (
  user_id,
  created_at desc
);


create index session_slots_session_position_idx
on public.session_slots (
  learning_session_id,
  position
);


create index mission_runs_learning_session_idx
on public.mission_runs (
  learning_session_id,
  started_at
);


-- ---------------------------------------------------------
-- RLS
-- ---------------------------------------------------------

alter table public.learning_sessions
enable row level security;

alter table public.session_slots
enable row level security;


create policy "Users can read own learning sessions"
on public.learning_sessions
for select
to authenticated
using (
  (select auth.uid()) = user_id
);


create policy "Users can read own session slots"
on public.session_slots
for select
to authenticated
using (
  exists (
    select 1
    from public.learning_sessions
    where learning_sessions.id =
      session_slots.learning_session_id
      and learning_sessions.user_id =
        (select auth.uid())
  )
);


-- ---------------------------------------------------------
-- Browser permissions
-- ---------------------------------------------------------
--
-- The Session Engine is authoritative.
-- Browser cannot create its own Session or choose its Mission.
-- ---------------------------------------------------------

revoke insert, update, delete
on table
  public.learning_sessions,
  public.session_slots
from anon, authenticated;


grant select, insert, update
on table
  public.learning_sessions,
  public.session_slots
to service_role;