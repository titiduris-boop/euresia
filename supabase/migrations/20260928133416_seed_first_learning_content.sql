-- =========================================================
-- Culture Point G — First playable learning content
-- =========================================================

-- Theme
insert into public.themes (
  id,
  domain_id,
  slug,
  name,
  sort_order
)
select
  '11111111-1111-4111-8111-111111111111'::uuid,
  id,
  'histoire-de-france',
  'Histoire de France',
  1
from public.domains
where slug = 'history'
on conflict (domain_id, slug) do nothing;


-- Chapter
insert into public.chapters (
  id,
  theme_id,
  slug,
  name,
  sort_order
)
values (
  '22222222-2222-4222-8222-222222222222'::uuid,
  '11111111-1111-4111-8111-111111111111'::uuid,
  'guerres-de-religion',
  'Les guerres de Religion',
  1
)
on conflict (theme_id, slug) do nothing;


-- Knowledge Node
insert into public.knowledge_nodes (
  id,
  chapter_id,
  slug,
  title,
  description,
  knowledge_type,
  base_difficulty,
  importance,
  validation_status
)
values (
  '33333333-3333-4333-8333-333333333333'::uuid,
  '22222222-2222-4222-8222-222222222222'::uuid,
  'edit-de-nantes-henri-iv-1598',
  'L''édit de Nantes est promulgué par Henri IV en 1598',
  'L''édit de Nantes, promulgué en 1598 par Henri IV, accorde notamment des droits aux protestants français et contribue à mettre fin aux guerres de Religion.',
  'FACT',
  3,
  4,
  'validated'
)
on conflict (chapter_id, slug) do nothing;


-- Public interaction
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
  '44444444-4444-4444-8444-444444444444'::uuid,
  '33333333-3333-4333-8333-333333333333'::uuid,
  'qcm',
  'Quel roi promulgue l''édit de Nantes en 1598 ?',
  '{
    "options": [
      {"id": "a", "label": "Louis XIV"},
      {"id": "b", "label": "Henri IV"},
      {"id": "c", "label": "François Ier"},
      {"id": "d", "label": "Louis XVI"}
    ]
  }'::jsonb,
  3,
  'validated'
)
on conflict (id) do nothing;


-- Private solution
insert into public.interaction_solutions (
  interaction_id,
  solution_payload,
  explanation
)
values (
  '44444444-4444-4444-8444-444444444444'::uuid,
  '{"correct_option_id": "b"}'::jsonb,
  'Henri IV promulgue l''édit de Nantes en 1598. Il accorde notamment des droits aux protestants et contribue à l''apaisement des guerres de Religion.'
)
on conflict (interaction_id) do nothing;