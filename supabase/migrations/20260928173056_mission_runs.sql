-- =========================================================
-- Culture Point G — Mission runs
-- =========================================================

create table public.mission_runs (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  mission_id uuid not null
    references public.missions(id)
    on delete cascade,

  status text not null default 'in_progress'
    check (
      status in (
        'in_progress',
        'completed',
        'abandoned'
      )
    ),

  started_at timestamptz not null default now(),
  completed_at timestamptz,

  correct_answers integer not null default 0
    check (correct_answers >= 0),

  total_answers integer not null default 0
    check (total_answers >= 0),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  check (
    (
      status = 'completed'
      and completed_at is not null
    )
    or
    (
      status <> 'completed'
    )
  )
);

create trigger mission_runs_set_updated_at
before update on public.mission_runs
for each row
execute function public.set_updated_at();


-- ---------------------------------------------------------
-- Link attempts to mission runs
-- ---------------------------------------------------------

alter table public.attempts
add column mission_run_id uuid
references public.mission_runs(id)
on delete set null;

alter table public.attempts
add column mission_step_id uuid
references public.mission_steps(id)
on delete set null;


-- ---------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------

create index mission_runs_user_started_idx
on public.mission_runs (
  user_id,
  started_at desc
);

create index mission_runs_user_mission_idx
on public.mission_runs (
  user_id,
  mission_id,
  started_at desc
);

create index attempts_mission_run_idx
on public.attempts (
  mission_run_id,
  created_at
);


-- ---------------------------------------------------------
-- RLS
-- ---------------------------------------------------------

alter table public.mission_runs
enable row level security;

create policy "Users can read own mission runs"
on public.mission_runs
for select
to authenticated
using (
  (select auth.uid()) = user_id
);


-- Browser cannot forge mission completion.

revoke insert, update, delete
on table public.mission_runs
from anon, authenticated;


grant select, insert, update, delete
on table public.mission_runs
to service_role;