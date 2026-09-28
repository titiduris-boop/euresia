-- =========================================================
-- Culture Point G
-- Onboarding + Initial Diagnostic foundation
-- =========================================================


-- =========================================================
-- 1. User onboarding profile
-- =========================================================

create table public.user_onboarding_profiles (
  user_id uuid primary key
    references auth.users(id)
    on delete cascade,

  motivation text
    check (
      motivation is null
      or (
        char_length(motivation) >= 1
        and char_length(motivation) <= 64
      )
    ),

  completed_at timestamptz,

  created_at timestamptz not null
    default now(),

  updated_at timestamptz not null
    default now()
);


create trigger user_onboarding_profiles_set_updated_at
before update on public.user_onboarding_profiles
for each row
execute function public.set_updated_at();


-- =========================================================
-- 2. Favorite Domains
-- =========================================================
--
-- Maximum 3 favorite Domains.
--
-- position:
-- 1 = first preference
-- 2 = second preference
-- 3 = third preference
-- =========================================================

create table public.user_domain_preferences (
  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  domain_id uuid not null
    references public.domains(id)
    on delete cascade,

  position integer not null
    check (
      position >= 1
      and position <= 3
    ),

  created_at timestamptz not null
    default now(),

  primary key (
    user_id,
    domain_id
  ),

  unique (
    user_id,
    position
  )
);


create index user_domain_preferences_user_idx
on public.user_domain_preferences (
  user_id
);


-- =========================================================
-- 3. Diagnostic runs
-- =========================================================

create table public.diagnostic_runs (
  id uuid primary key
    default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  status text not null
    default 'in_progress'
    check (
      status in (
        'in_progress',
        'completed',
        'abandoned'
      )
    ),

  target_question_count integer not null
    default 18
    check (
      target_question_count >= 15
      and target_question_count <= 20
    ),

  engine_version text not null
    default 'v0',

  started_at timestamptz not null
    default now(),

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


create trigger diagnostic_runs_set_updated_at
before update on public.diagnostic_runs
for each row
execute function public.set_updated_at();


-- Only one active diagnostic per user.

create unique index diagnostic_runs_active_user_unique_idx
on public.diagnostic_runs (
  user_id
)
where status = 'in_progress';


create index diagnostic_runs_user_started_idx
on public.diagnostic_runs (
  user_id,
  started_at desc
);


-- =========================================================
-- 4. Diagnostic items
-- =========================================================
--
-- Each selected question is persisted.
--
-- This allows:
-- - deterministic resume
-- - adaptive selection
-- - debugging
-- - analytics
-- =========================================================

create table public.diagnostic_items (
  id uuid primary key
    default gen_random_uuid(),

  diagnostic_run_id uuid not null
    references public.diagnostic_runs(id)
    on delete cascade,

  position integer not null
    check (
      position >= 1
      and position <= 20
    ),

  interaction_id uuid not null
    references public.interactions(id)
    on delete restrict,

  domain_id uuid not null
    references public.domains(id)
    on delete restrict,

  target_difficulty numeric(4,2)
    check (
      target_difficulty is null
      or (
        target_difficulty >= 1
        and target_difficulty <= 5
      )
    ),

  selection_reason text,

  status text not null
    default 'pending'
    check (
      status in (
        'pending',
        'answered',
        'skipped'
      )
    ),

  selected_at timestamptz not null
    default now(),

  answered_at timestamptz,

  created_at timestamptz not null
    default now(),

  unique (
    diagnostic_run_id,
    position
  ),

  unique (
    diagnostic_run_id,
    interaction_id
  ),

  check (
    (
      status = 'answered'
      and answered_at is not null
    )
    or
    status <> 'answered'
  )
);


create index diagnostic_items_run_position_idx
on public.diagnostic_items (
  diagnostic_run_id,
  position
);


create index diagnostic_items_domain_idx
on public.diagnostic_items (
  domain_id
);


-- =========================================================
-- 5. Link attempts to the Diagnostic
-- =========================================================

alter table public.attempts
add column diagnostic_run_id uuid
  references public.diagnostic_runs(id)
  on delete set null;


alter table public.attempts
add column diagnostic_item_id uuid
  references public.diagnostic_items(id)
  on delete set null;


alter table public.attempts
add constraint attempts_diagnostic_context_pair_check
check (
  (
    diagnostic_run_id is null
    and diagnostic_item_id is null
  )
  or
  (
    diagnostic_run_id is not null
    and diagnostic_item_id is not null
  )
);


alter table public.attempts
add constraint attempts_single_game_context_check
check (
  not (
    mission_run_id is not null
    and diagnostic_run_id is not null
  )
);


create index attempts_diagnostic_run_idx
on public.attempts (
  diagnostic_run_id
)
where diagnostic_run_id is not null;


create index attempts_diagnostic_item_idx
on public.attempts (
  diagnostic_item_id
)
where diagnostic_item_id is not null;


-- =========================================================
-- 6. Rating history can originate from Diagnostic
-- =========================================================

alter table public.user_rating_history
add column source_diagnostic_run_id uuid
  references public.diagnostic_runs(id)
  on delete set null;


alter table public.user_rating_history
add constraint rating_history_single_source_check
check (
  not (
    source_mission_run_id is not null
    and source_diagnostic_run_id is not null
  )
);


create unique index user_rating_history_global_diagnostic_unique_idx
on public.user_rating_history (
  user_id,
  source_diagnostic_run_id
)
where
  rating_scope = 'global'
  and source_diagnostic_run_id is not null;


create unique index user_rating_history_domain_diagnostic_unique_idx
on public.user_rating_history (
  user_id,
  domain_id,
  source_diagnostic_run_id
)
where
  rating_scope = 'domain'
  and source_diagnostic_run_id is not null;


-- =========================================================
-- 7. RLS
-- =========================================================

alter table public.user_onboarding_profiles
enable row level security;

alter table public.user_domain_preferences
enable row level security;

alter table public.diagnostic_runs
enable row level security;

alter table public.diagnostic_items
enable row level security;


-- ---------------------------------------------------------
-- User can read their own onboarding
-- ---------------------------------------------------------

create policy "Users can read own onboarding profile"
on public.user_onboarding_profiles
for select
to authenticated
using (
  (select auth.uid()) = user_id
);


create policy "Users can read own domain preferences"
on public.user_domain_preferences
for select
to authenticated
using (
  (select auth.uid()) = user_id
);


-- ---------------------------------------------------------
-- User can read their own Diagnostic
-- ---------------------------------------------------------

create policy "Users can read own diagnostic runs"
on public.diagnostic_runs
for select
to authenticated
using (
  (select auth.uid()) = user_id
);


create policy "Users can read own diagnostic items"
on public.diagnostic_items
for select
to authenticated
using (
  exists (
    select 1
    from public.diagnostic_runs
    where
      diagnostic_runs.id =
        diagnostic_items.diagnostic_run_id
      and diagnostic_runs.user_id =
        (select auth.uid())
  )
);


-- =========================================================
-- 8. Browser permissions
-- =========================================================
--
-- Onboarding + Diagnostic authoritative writes happen
-- through server routes.
-- =========================================================

revoke insert, update, delete
on table
  public.user_onboarding_profiles,
  public.user_domain_preferences,
  public.diagnostic_runs,
  public.diagnostic_items
from anon, authenticated;


grant select
on table
  public.user_onboarding_profiles,
  public.user_domain_preferences,
  public.diagnostic_runs,
  public.diagnostic_items
to authenticated;


grant select, insert, update, delete
on table
  public.user_onboarding_profiles,
  public.user_domain_preferences,
  public.diagnostic_runs,
  public.diagnostic_items
to service_role;