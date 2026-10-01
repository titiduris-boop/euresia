-- Read-only foundation: no derived table, no reward/learning writes.
create index user_rating_history_progression_idx
on public.user_rating_history (user_id, rating_scope,
  (coalesce(domain_id, '00000000-0000-0000-0000-000000000000'::uuid)),
  created_at desc, id desc);

create or replace function public.get_player_progression_facts_v1(
  p_user_id uuid,
  p_history_limit integer default 100,
  p_as_of timestamptz default now()
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
with scopes as (
  select 'global'::text as scope, null::uuid as domain_id
  union all
  select 'domain', id from public.domains where is_active
), histories as (
  select s.scope, s.domain_id,
    coalesce((
      select jsonb_agg(to_jsonb(h) order by h.created_at, h.id)
      from (
        select id, created_at, rating, estimate_status, model_version,
          source_diagnostic_run_id, source_mission_run_id
        from public.user_rating_history
        where user_id = p_user_id and rating_scope = s.scope
          and coalesce(domain_id, '00000000-0000-0000-0000-000000000000'::uuid)
            = coalesce(s.domain_id, '00000000-0000-0000-0000-000000000000'::uuid)
        order by created_at desc, id desc
        limit greatest(2, least(coalesce(p_history_limit, 100), 200))
      ) h
    ), '[]'::jsonb) as snapshots,
    exists (
      select 1 from public.user_rating_history
      where user_id = p_user_id and rating_scope = s.scope
        and coalesce(domain_id, '00000000-0000-0000-0000-000000000000'::uuid)
            = coalesce(s.domain_id, '00000000-0000-0000-0000-000000000000'::uuid)
      order by created_at desc, id desc
      offset greatest(2, least(coalesce(p_history_limit, 100), 200)) limit 1
    ) as has_more,
    (
      select to_jsonb(h) from (
        select id, created_at, rating, estimate_status, model_version,
          source_diagnostic_run_id, source_mission_run_id
        from public.user_rating_history
        where user_id = p_user_id and rating_scope = s.scope
          and coalesce(domain_id, '00000000-0000-0000-0000-000000000000'::uuid)
            = coalesce(s.domain_id, '00000000-0000-0000-0000-000000000000'::uuid)
          and source_diagnostic_run_id is not null
        order by created_at, id limit 1
      ) h
    ) as initial_diagnostic
  from scopes s
), states as (
  select s.current_state, s.next_review_at, t.domain_id
  from public.user_knowledge_states s
  join public.knowledge_nodes n on n.id = s.knowledge_node_id
  join public.chapters c on c.id = n.chapter_id
  join public.themes t on t.id = c.theme_id
  where s.user_id = p_user_id
), summaries as (
  select domain_id, count(*) as total_seen,
    count(*) filter (where current_state = 'learning') as learning_count,
    count(*) filter (where current_state = 'fragile') as fragile_count,
    count(*) filter (where current_state = 'mastered') as mastered_count,
    count(*) filter (where next_review_at <= p_as_of) as review_due_count
  from states group by grouping sets ((), (domain_id))
)
select jsonb_build_object(
  'user_id', p_user_id,
  'as_of', p_as_of,
  'global_rating', (select to_jsonb(r) from (
    select rating, estimate_status, evidence_count from public.user_global_ratings where user_id = p_user_id
  ) r),
  'domains', coalesce((select jsonb_agg(to_jsonb(d) order by d.sort_order, d.id)
    from (select id, slug, name, sort_order from public.domains where is_active) d), '[]'::jsonb),
  'domain_ratings', coalesce((select jsonb_agg(to_jsonb(r)) from (
    select domain_id, rating, estimate_status, evidence_count from public.user_domain_ratings where user_id = p_user_id
  ) r), '[]'::jsonb),
  'histories', (select jsonb_agg(to_jsonb(h)) from histories h),
  'total_xp', (select coalesce(sum(amount), 0) from public.xp_events where user_id = p_user_id),
  'streak', (select to_jsonb(s) from (
    select current_streak, longest_streak, last_active_date from public.user_streaks where user_id = p_user_id
  ) s),
  'knowledge_summaries', (select jsonb_agg(to_jsonb(s)) from summaries s)
);
$$;

-- Only the authenticated Next.js server can choose a user; never the browser.
revoke all on function public.get_player_progression_facts_v1(uuid, integer, timestamptz) from public, anon, authenticated;
grant execute on function public.get_player_progression_facts_v1(uuid, integer, timestamptz) to service_role;
