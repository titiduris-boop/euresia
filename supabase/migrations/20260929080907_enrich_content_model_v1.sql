-- ============================================================
-- Culture Point G
-- Content Model V1
-- ============================================================

-- ------------------------------------------------------------
-- 1. Enrich Knowledge Nodes with pedagogical content
-- ------------------------------------------------------------

alter table public.knowledge_nodes
  add column if not exists core_idea text,
  add column if not exists explanation text,
  add column if not exists context text,
  add column if not exists why_it_matters text,
  add column if not exists memory_hook text;

-- ------------------------------------------------------------
-- 2. Stable slugs for interactions
--
-- Needed for idempotent content imports.
-- Existing seeded interactions may keep slug = NULL.
-- ------------------------------------------------------------

alter table public.interactions
  add column if not exists slug text;

create unique index if not exists interactions_knowledge_node_slug_unique_idx
  on public.interactions (knowledge_node_id, slug)
  where slug is not null;

-- ------------------------------------------------------------
-- 3. Sources attached to canonical Knowledge Nodes
-- ------------------------------------------------------------

create table if not exists public.knowledge_node_sources (
  id uuid primary key default gen_random_uuid(),

  knowledge_node_id uuid not null
    references public.knowledge_nodes(id)
    on delete cascade,

  title text not null,
  publisher text not null,
  url text not null,
  accessed_at date not null,

  created_at timestamptz not null default now(),

  constraint knowledge_node_sources_url_not_empty
    check (length(trim(url)) > 0),

  constraint knowledge_node_sources_title_not_empty
    check (length(trim(title)) > 0),

  constraint knowledge_node_sources_publisher_not_empty
    check (length(trim(publisher)) > 0),

  constraint knowledge_node_sources_node_url_unique
    unique (knowledge_node_id, url)
);

-- ------------------------------------------------------------
-- 4. Security
-- ------------------------------------------------------------

alter table public.knowledge_node_sources
  enable row level security;

revoke insert, update, delete
  on public.knowledge_node_sources
  from anon, authenticated;

grant select
  on public.knowledge_node_sources
  to authenticated;

-- A connected player can only read sources belonging
-- to validated Knowledge Nodes.

drop policy if exists
  "Authenticated users can read validated knowledge sources"
  on public.knowledge_node_sources;

create policy
  "Authenticated users can read validated knowledge sources"
  on public.knowledge_node_sources
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.knowledge_nodes
      where knowledge_nodes.id =
        knowledge_node_sources.knowledge_node_id
        and knowledge_nodes.validation_status = 'validated'
    )
  );