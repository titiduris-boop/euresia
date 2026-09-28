-- =========================================================
-- Culture Point G — Mission foundation
-- =========================================================

-- ---------------------------------------------------------
-- Missions
-- ---------------------------------------------------------

create table public.missions (
  id uuid primary key default gen_random_uuid(),

  chapter_id uuid not null
    references public.chapters(id)
    on delete cascade,

  slug text not null,
  title text not null,
  description text,

  estimated_duration_seconds integer not null default 180
    check (
      estimated_duration_seconds >= 30
      and estimated_duration_seconds <= 900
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
  updated_at timestamptz not null default now(),

  unique (chapter_id, slug)
);

create trigger missions_set_updated_at
before update on public.missions
for each row
execute function public.set_updated_at();


-- ---------------------------------------------------------
-- Mission steps
-- ---------------------------------------------------------

create table public.mission_steps (
  id uuid primary key default gen_random_uuid(),

  mission_id uuid not null
    references public.missions(id)
    on delete cascade,

  position smallint not null
    check (position >= 1),

  role text not null
    check (
      role in (
        'discovery',
        'comprehension',
        'reactivation',
        'challenge'
      )
    ),

  interaction_id uuid
    references public.interactions(id)
    on delete restrict,

  -- Safe content sent to the browser.
  public_payload jsonb not null default '{}'::jsonb,

  created_at timestamptz not null default now(),

  unique (mission_id, position),

  check (
    (
      role = 'discovery'
      and interaction_id is null
    )
    or
    (
      role <> 'discovery'
      and interaction_id is not null
    )
  )
);


-- ---------------------------------------------------------
-- RLS
-- ---------------------------------------------------------

alter table public.missions enable row level security;
alter table public.mission_steps enable row level security;


create policy "Authenticated users can read validated missions"
on public.missions
for select
to authenticated
using (validation_status = 'validated');


create policy "Authenticated users can read validated mission steps"
on public.mission_steps
for select
to authenticated
using (
  exists (
    select 1
    from public.missions
    where missions.id = mission_steps.mission_id
      and missions.validation_status = 'validated'
  )
);


-- Browser roles may never modify missions.

revoke insert, update, delete
on table
  public.missions,
  public.mission_steps
from anon, authenticated;


grant select, insert, update, delete
on table
  public.missions,
  public.mission_steps
to service_role;


-- =========================================================
-- First complete Mission
-- =========================================================

-- ---------------------------------------------------------
-- Additional interaction 1:
-- True / False
-- ---------------------------------------------------------

insert into public.interactions (
  id,
  knowledge_node_id,
  interaction_type,
  prompt,
  public_payload,
  base_difficulty,
  validation_status
)
values (
  '55555555-5555-4555-8555-555555555555'::uuid,
  '33333333-3333-4333-8333-333333333333'::uuid,
  'true_false',
  'L''édit de Nantes est promulgué en 1598.',
  '{}'::jsonb,
  2.5,
  'validated'
)
on conflict (id) do nothing;


insert into public.interaction_solutions (
  interaction_id,
  solution_payload,
  explanation
)
values (
  '55555555-5555-4555-8555-555555555555'::uuid,
  '{"value": true}'::jsonb,
  'Vrai. Henri IV promulgue l''édit de Nantes en 1598.'
)
on conflict (interaction_id) do nothing;


-- ---------------------------------------------------------
-- Additional interaction 2:
-- Short answer
-- ---------------------------------------------------------

insert into public.interactions (
  id,
  knowledge_node_id,
  interaction_type,
  prompt,
  public_payload,
  base_difficulty,
  validation_status
)
values (
  '66666666-6666-4666-8666-666666666666'::uuid,
  '33333333-3333-4333-8333-333333333333'::uuid,
  'short_answer',
  'Quel roi de France promulgue l''édit de Nantes ?',
  '{
    "placeholder": "Ta réponse..."
  }'::jsonb,
  3.5,
  'validated'
)
on conflict (id) do nothing;


insert into public.interaction_solutions (
  interaction_id,
  solution_payload,
  explanation
)
values (
  '66666666-6666-4666-8666-666666666666'::uuid,
  '{
    "accepted_answers": [
      "Henri IV",
      "Henri 4"
    ]
  }'::jsonb,
  'Henri IV promulgue l''édit de Nantes en 1598.'
)
on conflict (interaction_id) do nothing;


-- ---------------------------------------------------------
-- Mission
-- ---------------------------------------------------------

insert into public.missions (
  id,
  chapter_id,
  slug,
  title,
  description,
  estimated_duration_seconds,
  validation_status
)
values (
  '77777777-7777-4777-8777-777777777777'::uuid,
  '22222222-2222-4222-8222-222222222222'::uuid,
  'edit-de-nantes',
  'L''édit de Nantes',
  'Découvre pourquoi l''édit de Nantes est une étape majeure des guerres de Religion.',
  180,
  'validated'
)
on conflict (chapter_id, slug) do nothing;


-- ---------------------------------------------------------
-- Mission steps
-- ---------------------------------------------------------

-- 1. Discovery

insert into public.mission_steps (
  id,
  mission_id,
  position,
  role,
  public_payload
)
values (
  '81111111-1111-4111-8111-111111111111'::uuid,
  '77777777-7777-4777-8777-777777777777'::uuid,
  1,
  'discovery',
  '{
    "eyebrow": "1598 · France",
    "title": "Mettre fin à des décennies de conflit",
    "body": "À la fin du XVIe siècle, la France est profondément divisée par les guerres de Religion entre catholiques et protestants. En 1598, Henri IV promulgue l’édit de Nantes, qui accorde notamment des droits aux protestants et contribue à l’apaisement du royaume."
  }'::jsonb
)
on conflict (mission_id, position) do nothing;


-- 2. Comprehension — existing QCM

insert into public.mission_steps (
  id,
  mission_id,
  position,
  role,
  interaction_id
)
values (
  '82222222-2222-4222-8222-222222222222'::uuid,
  '77777777-7777-4777-8777-777777777777'::uuid,
  2,
  'comprehension',
  '44444444-4444-4444-8444-444444444444'::uuid
)
on conflict (mission_id, position) do nothing;


-- 3. Reactivation — True/False

insert into public.mission_steps (
  id,
  mission_id,
  position,
  role,
  interaction_id
)
values (
  '83333333-3333-4333-8333-333333333333'::uuid,
  '77777777-7777-4777-8777-777777777777'::uuid,
  3,
  'reactivation',
  '55555555-5555-4555-8555-555555555555'::uuid
)
on conflict (mission_id, position) do nothing;


-- 4. Challenge — Short answer

insert into public.mission_steps (
  id,
  mission_id,
  position,
  role,
  interaction_id
)
values (
  '84444444-4444-4444-8444-444444444444'::uuid,
  '77777777-7777-4777-8777-777777777777'::uuid,
  4,
  'challenge',
  '66666666-6666-4666-8666-666666666666'::uuid
)
on conflict (mission_id, position) do nothing;