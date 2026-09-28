-- =========================================================
-- Culture Point G — Knowledge Rating foundation
-- =========================================================
--
-- Rating range: 0 -> 1000
--
-- Current rating = derived cache
-- Rating history = immutable snapshots
-- =========================================================


-- ---------------------------------------------------------
-- Global Knowledge Rating
-- ---------------------------------------------------------

create table public.user_global_ratings (
  user_id uuid primary key
    references auth.users(id)
    on delete cascade,

  rating numeric(7,2) not null
    check (
      rating >= 0
      and rating <= 1000
    ),

  confidence numeric(5,4) not null
    default 0
    check (
      confidence >= 0
      and confidence <= 1
    ),

  evidence_count integer not null
    default 0
    check (
      evidence_count >= 0
    ),

  estimate_status text not null
    default 'initial_estimate'
    check (
      estimate_status in (
        'initial_estimate',
        'established'
      )
    ),

  model_version text not null
    default 'v0',

  created_at timestamptz not null
    default now(),

  updated_at timestamptz not null
    default now()
);


create trigger user_global_ratings_set_updated_at
before update on public.user_global_ratings
for each row
execute function public.set_updated_at();


-- ---------------------------------------------------------
-- Rating per Domain
-- ---------------------------------------------------------

create table public.user_domain_ratings (
  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  domain_id uuid not null
    references public.domains(id)
    on delete cascade,

  rating numeric(7,2) not null
    check (
      rating >= 0
      and rating <= 1000
    ),

  confidence numeric(5,4) not null
    default 0
    check (
      confidence >= 0
      and confidence <= 1
    ),

  evidence_count integer not null
    default 0
    check (
      evidence_count >= 0
    ),

  estimate_status text not null
    default 'initial_estimate'
    check (
      estimate_status in (
        'initial_estimate',
        'established'
      )
    ),

  model_version text not null
    default 'v0',

  created_at timestamptz not null
    default now(),

  updated_at timestamptz not null
    default now(),

  primary key (
    user_id,
    domain_id
  )
);


create trigger user_domain_ratings_set_updated_at
before update on public.user_domain_ratings
for each row
execute function public.set_updated_at();


-- ---------------------------------------------------------
-- Immutable Rating history
-- ---------------------------------------------------------

create table public.user_rating_history (
  id uuid primary key
    default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  rating_scope text not null
    check (
      rating_scope in (
        'global',
        'domain'
      )
    ),

  domain_id uuid
    references public.domains(id)
    on delete cascade,

  rating numeric(7,2) not null
    check (
      rating >= 0
      and rating <= 1000
    ),

  confidence numeric(5,4) not null
    check (
      confidence >= 0
      and confidence <= 1
    ),

  evidence_count integer not null
    check (
      evidence_count >= 0
    ),

  estimate_status text not null
    check (
      estimate_status in (
        'initial_estimate',
        'established'
      )
    ),

  source_mission_run_id uuid
    references public.mission_runs(id)
    on delete set null,

  model_version text not null
    default 'v0',

  created_at timestamptz not null
    default now(),

  check (
    (
      rating_scope = 'global'
      and domain_id is null
    )
    or
    (
      rating_scope = 'domain'
      and domain_id is not null
    )
  )
);


-- ---------------------------------------------------------
-- Avoid duplicate snapshots for one Mission
-- ---------------------------------------------------------

create unique index user_rating_history_global_run_unique_idx
on public.user_rating_history (
  user_id,
  source_mission_run_id
)
where
  rating_scope = 'global'
  and source_mission_run_id is not null;


create unique index user_rating_history_domain_run_unique_idx
on public.user_rating_history (
  user_id,
  domain_id,
  source_mission_run_id
)
where
  rating_scope = 'domain'
  and source_mission_run_id is not null;


-- ---------------------------------------------------------
-- Useful indexes
-- ---------------------------------------------------------

create index user_domain_ratings_user_idx
on public.user_domain_ratings (
  user_id
);


create index user_rating_history_user_created_idx
on public.user_rating_history (
  user_id,
  created_at desc
);


-- ---------------------------------------------------------
-- RLS
-- ---------------------------------------------------------

alter table public.user_global_ratings
enable row level security;

alter table public.user_domain_ratings
enable row level security;

alter table public.user_rating_history
enable row level security;


create policy "Users can read own global rating"
on public.user_global_ratings
for select
to authenticated
using (
  (select auth.uid()) = user_id
);


create policy "Users can read own domain ratings"
on public.user_domain_ratings
for select
to authenticated
using (
  (select auth.uid()) = user_id
);


create policy "Users can read own rating history"
on public.user_rating_history
for select
to authenticated
using (
  (select auth.uid()) = user_id
);


-- ---------------------------------------------------------
-- Browser permissions
-- ---------------------------------------------------------
--
-- Browser cannot invent or modify a Knowledge Rating.
-- ---------------------------------------------------------

revoke insert, update, delete
on table
  public.user_global_ratings,
  public.user_domain_ratings,
  public.user_rating_history
from anon, authenticated;


grant select, insert, update
on table
  public.user_global_ratings,
  public.user_domain_ratings
to service_role;


grant select, insert
on table public.user_rating_history
to service_role;