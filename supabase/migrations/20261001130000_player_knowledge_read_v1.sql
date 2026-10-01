-- Only encountered Nodes; no learning metrics, derived storage or writes.
create or replace function public.get_player_knowledge_facts_v1(
  p_user_id uuid,
  p_as_of timestamptz default now()
)
returns jsonb
language sql stable security invoker
set search_path = ''
as $$
select jsonb_build_object(
  'user_id', p_user_id, 'as_of', p_as_of,
  'nodes', coalesce((
    select jsonb_agg(jsonb_build_object(
      'knowledge_node_id', n.id, 'slug', n.slug, 'title', n.title,
      'domain', jsonb_build_object('slug', d.slug, 'name', d.name, 'sort_order', d.sort_order, 'is_active', d.is_active),
      'theme', jsonb_build_object('slug', t.slug, 'name', t.name, 'sort_order', t.sort_order),
      'chapter', jsonb_build_object('slug', c.slug, 'name', c.name, 'sort_order', c.sort_order),
      'current_state', s.current_state,
      'next_review_at', s.next_review_at, 'last_seen_at', s.last_seen_at,
      'available', n.validation_status = 'validated' and d.is_active,
      'mission_id', playable.id,
      'active_session_id', (
        select ls.id from public.learning_sessions ls
        join public.session_slots slot on slot.learning_session_id = ls.id
        where ls.user_id = p_user_id and ls.session_type = 'express'
          and ls.status in ('planned', 'in_progress')
          and slot.mission_id = playable.id and slot.status in ('pending', 'in_progress')
        order by ls.created_at, ls.id limit 1
      )
    ) order by d.sort_order, t.sort_order, c.sort_order, n.slug, n.id)
    from public.user_knowledge_states s
    join public.knowledge_nodes n on n.id = s.knowledge_node_id
    join public.chapters c on c.id = n.chapter_id
    join public.themes t on t.id = c.theme_id
    join public.domains d on d.id = t.domain_id
    left join lateral (
      select m.id from public.missions m
      where m.slug = n.slug and m.chapter_id = n.chapter_id
        and m.validation_status = 'validated'
        and n.validation_status = 'validated' and d.is_active
        -- Factory contract: discovery plus three validated interactions of this Node.
        and (select count(*) from public.mission_steps ms where ms.mission_id = m.id) = 4
        and (select count(*) from public.mission_steps ms where ms.mission_id = m.id
          and ms.role = 'discovery' and ms.interaction_id is null) = 1
        and (select count(distinct ms.role) from public.mission_steps ms
          join public.interactions i on i.id = ms.interaction_id
          where ms.mission_id = m.id and ms.role in ('comprehension', 'reactivation', 'challenge')
            and i.validation_status = 'validated' and i.knowledge_node_id = n.id) = 3
      order by m.id limit 1
    ) playable on true
    where s.user_id = p_user_id
  ), '[]'::jsonb)
);
$$;

revoke all on function public.get_player_knowledge_facts_v1(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.get_player_knowledge_facts_v1(uuid, timestamptz) to service_role;
