-- =========================================================
-- Culture Point G — Interaction security foundation
-- =========================================================

-- ---------------------------------------------------------
-- Public interaction data
-- ---------------------------------------------------------

create table public.interactions (
  id uuid primary key default gen_random_uuid(),

  knowledge_node_id uuid not null
    references public.knowledge_nodes(id)
    on delete cascade,

  interaction_type text not null
    check (
      interaction_type in (
        'qcm',
        'true_false',
        'short_answer'
      )
    ),

  prompt text not null,

  -- Data that is safe to send to the browser.
  --
  -- Example QCM:
  -- {
  --   "options": [
  --     {"id": "a", "label": "Louis XIV"},
  --     {"id": "b", "label": "Henri IV"}
  --   ]
  -- }
  public_payload jsonb not null default '{}'::jsonb,

  base_difficulty numeric(3,1) not null
    check (
      base_difficulty >= 1
      and base_difficulty <= 5
    ),

  validation_status text not null default 'draft'
    check (
      validation_status in (
        'draft',
        'review',
        'validated',
        'rejected'
      )
    ),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger interactions_set_updated_at
before update on public.interactions
for each row
execute function public.set_updated_at();


-- ---------------------------------------------------------
-- PRIVATE solution data
-- ---------------------------------------------------------
-- This table must never be readable from the browser.
-- Only trusted server-side code will use it.
-- ---------------------------------------------------------

create table public.interaction_solutions (
  interaction_id uuid primary key
    references public.interactions(id)
    on delete cascade,

  -- Examples:
  --
  -- QCM:
  -- {"correct_option_id": "b"}
  --
  -- TRUE/FALSE:
  -- {"value": true}
  --
  -- SHORT ANSWER:
  -- {"accepted_answers": ["Henri IV", "Henri 4"]}
  solution_payload jsonb not null,

  explanation text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger interaction_solutions_set_updated_at
before update on public.interaction_solutions
for each row
execute function public.set_updated_at();


-- ---------------------------------------------------------
-- Link attempts to the exact interaction presented
-- ---------------------------------------------------------

alter table public.attempts
add column interaction_id uuid not null
references public.interactions(id);


create index attempts_interaction_idx
on public.attempts (
  interaction_id,
  created_at desc
);


-- ---------------------------------------------------------
-- RLS
-- ---------------------------------------------------------

alter table public.interactions enable row level security;
alter table public.interaction_solutions enable row level security;


-- Only validated interactions are visible to players.
create policy "Authenticated users can read validated interactions"
on public.interactions
for select
to authenticated
using (validation_status = 'validated');


-- Deliberately NO browser policy on interaction_solutions.


-- ---------------------------------------------------------
-- PostgreSQL grants — defence in depth
-- ---------------------------------------------------------

-- Learning content:
-- browser may read, never modify.

revoke insert, update, delete
on table
  public.domains,
  public.themes,
  public.chapters,
  public.knowledge_nodes,
  public.interactions
from anon, authenticated;


-- Attempts / mastery state:
-- browser may read its own rows through RLS,
-- but may never forge progression.

revoke insert, update, delete
on table
  public.attempts,
  public.user_knowledge_states
from anon, authenticated;


-- Answers must be completely inaccessible to browser roles.

revoke all privileges
on table public.interaction_solutions
from anon, authenticated;


-- Trusted backend access.
-- Later our server-side Supabase Secret Key will operate
-- using the service_role database role.

grant select, insert, update, delete
on table public.interactions
to service_role;

grant select, insert, update, delete
on table public.interaction_solutions
to service_role;

grant select, insert, update, delete
on table public.attempts
to service_role;

grant select, insert, update, delete
on table public.user_knowledge_states
to service_role;