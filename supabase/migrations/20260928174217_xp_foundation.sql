-- =========================================================
-- Culture Point G — XP foundation
-- =========================================================
--
-- XP events are immutable facts.
-- Player level will be derived from total XP.
-- =========================================================

create table public.xp_events (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  event_type text not null
    check (
      event_type in (
        'mission_completed'
      )
    ),

  mission_run_id uuid not null
    references public.mission_runs(id)
    on delete cascade,

  amount integer not null
    check (amount > 0),

  metadata jsonb not null
    default '{}'::jsonb,

  created_at timestamptz not null
    default now(),

  -- A Mission can award XP only once.
  unique (mission_run_id)
);


-- ---------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------

create index xp_events_user_created_idx
on public.xp_events (
  user_id,
  created_at desc
);


-- ---------------------------------------------------------
-- RLS
-- ---------------------------------------------------------

alter table public.xp_events
enable row level security;


create policy "Users can read own XP events"
on public.xp_events
for select
to authenticated
using (
  (select auth.uid()) = user_id
);


-- ---------------------------------------------------------
-- Browser permissions
-- ---------------------------------------------------------
--
-- XP can never be awarded directly by the browser.
-- ---------------------------------------------------------

revoke insert, update, delete
on table public.xp_events
from anon, authenticated;


-- Server may create XP facts.

grant select, insert
on table public.xp_events
to service_role;