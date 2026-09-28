-- =========================================================
-- Culture Point G — Learning state foundation
-- =========================================================

-- ---------------------------------------------------------
-- Raw attempts
-- ---------------------------------------------------------
-- This table stores factual events.
-- Mastery and confidence must remain derived from these facts.
-- ---------------------------------------------------------

create table public.attempts (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  knowledge_node_id uuid not null
    references public.knowledge_nodes(id),

  interaction_type text not null
    check (
      interaction_type in (
        'qcm',
        'true_false',
        'short_answer'
      )
    ),

  -- Snapshot of the difficulty presented to the user.
  interaction_difficulty numeric(3,1) not null
    check (
      interaction_difficulty >= 1
      and interaction_difficulty <= 5
    ),

  -- Flexible representation:
  -- QCM: {"selected_option": "B"}
  -- True/False: {"value": true}
  -- Short answer: {"value": "Henri IV"}
  answer_payload jsonb not null,

  is_correct boolean not null,

  hint_used boolean not null default false,

  attempt_number smallint not null default 1
    check (attempt_number >= 1),

  response_time_ms integer
    check (
      response_time_ms is null
      or response_time_ms >= 0
    ),

  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- Current interpreted state of a user's knowledge
-- ---------------------------------------------------------
-- This table is a cache / interpretation of attempts.
-- It can be recalculated later if our algorithm changes.
-- ---------------------------------------------------------

create table public.user_knowledge_states (
  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  knowledge_node_id uuid not null
    references public.knowledge_nodes(id)
    on delete cascade,

  mastery numeric(5,4) not null default 0
    check (mastery >= 0 and mastery <= 1),

  confidence numeric(5,4) not null default 0
    check (confidence >= 0 and confidence <= 1),

  current_state text not null default 'learning'
    check (
      current_state in (
        'learning',
        'fragile',
        'mastered'
      )
    ),

  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  last_success_at timestamptz,

  successful_reviews integer not null default 0
    check (successful_reviews >= 0),

  failed_reviews integer not null default 0
    check (failed_reviews >= 0),

  next_review_at timestamptz,

  model_version text not null default 'v0',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  primary key (user_id, knowledge_node_id)
);

create trigger user_knowledge_states_set_updated_at
before update on public.user_knowledge_states
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------

-- Quickly retrieve a user's chronological history.
create index attempts_user_created_at_idx
on public.attempts (user_id, created_at desc);

-- Quickly retrieve evidence for one knowledge node.
create index attempts_user_knowledge_created_at_idx
on public.attempts (
  user_id,
  knowledge_node_id,
  created_at desc
);

-- Used by the Session Engine to find knowledge due for review.
create index user_knowledge_states_next_review_idx
on public.user_knowledge_states (
  user_id,
  next_review_at
)
where next_review_at is not null;

create index user_knowledge_states_state_idx
on public.user_knowledge_states (
  user_id,
  current_state
);

-- ---------------------------------------------------------
-- RLS
-- ---------------------------------------------------------

alter table public.attempts enable row level security;
alter table public.user_knowledge_states enable row level security;

-- Users may inspect their own raw learning history.
create policy "Users can read own attempts"
on public.attempts
for select
to authenticated
using ((select auth.uid()) = user_id);

-- Users may inspect their own knowledge state.
create policy "Users can read own knowledge states"
on public.user_knowledge_states
for select
to authenticated
using ((select auth.uid()) = user_id);

-- IMPORTANT:
-- There are deliberately NO INSERT / UPDATE / DELETE policies.
--
-- The browser must not be able to forge attempts, mastery,
-- confidence or future Knowledge Rating progression.
--
-- Authoritative writes will later be performed by our
-- Next.js server using server-only credentials.