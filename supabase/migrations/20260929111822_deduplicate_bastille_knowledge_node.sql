-- ============================================================
-- Culture Point G
-- Deduplicate legacy Bastille Knowledge Node
-- ============================================================

do $$
declare
  canonical_id uuid :=
    '60356d34-61e8-47cf-b006-ac1f020f906c';

  canonical_slug text :=
    'prise-bastille-14-juillet-1789';

  legacy_slug text :=
    'prise-bastille-14-juillet-1789-legacy-seed';

  duplicate_count integer;
begin

  -- ----------------------------------------------------------
  -- Canonical editorial node must exist
  -- ----------------------------------------------------------

  if not exists (
    select 1
    from knowledge_nodes
    where id = canonical_id
      and slug = canonical_slug
      and core_idea is not null
  ) then
    raise exception
      'Canonical Bastille Knowledge Node not found or invalid';
  end if;

  -- ----------------------------------------------------------
  -- We expect exactly one legacy duplicate
  -- ----------------------------------------------------------

  select count(*)
  into duplicate_count
  from knowledge_nodes
  where slug = canonical_slug
    and id <> canonical_id;

  if duplicate_count <> 1 then
    raise exception
      'Expected exactly 1 legacy Bastille duplicate, found %',
      duplicate_count;
  end if;

  -- ----------------------------------------------------------
  -- Protect against accidental collision
  -- ----------------------------------------------------------

  if exists (
    select 1
    from knowledge_nodes
    where slug = legacy_slug
  ) then
    raise exception
      'Legacy Bastille slug already exists';
  end if;

  -- ----------------------------------------------------------
  -- Preserve the historical node and all references to it.
  --
  -- We only remove it from the active validated catalogue.
  -- Attempts / mastery / old interactions remain untouched.
  -- ----------------------------------------------------------

  update knowledge_nodes
  set
    slug = legacy_slug,
    validation_status = 'draft'
  where slug = canonical_slug
    and id <> canonical_id;

end
$$;

-- ============================================================
-- Content slugs are now canonical global identifiers.
-- Prevent this class of bug from happening again.
-- ============================================================

create unique index if not exists
  knowledge_nodes_slug_unique_idx
on knowledge_nodes (slug);