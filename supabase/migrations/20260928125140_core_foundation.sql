-- =========================================================
-- Culture Point G — Core foundation
-- =========================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------
-- Utility: updated_at
-- ---------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------
-- User profiles
-- ---------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

-- Automatically create a profile when a Supabase user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id)
  values (new.id);

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- ---------------------------------------------------------
-- Knowledge taxonomy
-- ---------------------------------------------------------

create table public.domains (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.themes (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.domains(id) on delete cascade,
  slug text not null,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),

  unique (domain_id, slug)
);

create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.themes(id) on delete cascade,
  slug text not null,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),

  unique (theme_id, slug)
);

create table public.knowledge_nodes (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,

  slug text not null,
  title text not null,
  description text,

  knowledge_type text not null
    check (
      knowledge_type in (
        'FACT',
        'ENTITY',
        'RELATION',
        'CONCEPT',
        'SEQUENCE'
      )
    ),

  base_difficulty smallint not null
    check (base_difficulty between 1 and 5),

  importance smallint not null default 3
    check (importance between 1 and 5),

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

create trigger knowledge_nodes_set_updated_at
before update on public.knowledge_nodes
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------
-- RLS
-- ---------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.domains enable row level security;
alter table public.themes enable row level security;
alter table public.chapters enable row level security;
alter table public.knowledge_nodes enable row level security;

-- Users can only see their own profile.
create policy "Users can read own profile"
on public.profiles
for select
to authenticated
using ((select auth.uid()) = id);

-- Users can only edit their own profile.
create policy "Users can update own profile"
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

-- Learning content is readable by authenticated users.
create policy "Authenticated users can read domains"
on public.domains
for select
to authenticated
using (true);

create policy "Authenticated users can read themes"
on public.themes
for select
to authenticated
using (true);

create policy "Authenticated users can read chapters"
on public.chapters
for select
to authenticated
using (true);

create policy "Authenticated users can read knowledge nodes"
on public.knowledge_nodes
for select
to authenticated
using (true);

-- ---------------------------------------------------------
-- V0 domains
-- ---------------------------------------------------------

insert into public.domains (slug, name, sort_order)
values
  ('history', 'Histoire', 1),
  ('geography', 'Géographie', 2),
  ('science', 'Sciences', 3),
  ('arts-culture', 'Arts & Culture', 4),
  ('economics', 'Économie', 5),
  ('politics-institutions', 'Politique & Institutions', 6),
  ('sport', 'Sport', 7);