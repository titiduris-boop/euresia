-- Narrow private profile aggregates. Called only by the authenticated Next.js server.
create or replace function public.get_profile_achievement_facts_v1(p_user_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
select jsonb_build_object(
  'completed_express_sessions', (select count(*)::integer from public.learning_sessions
    where user_id = p_user_id and session_type = 'express' and status = 'completed'),
  'best_global_rating', (select max(rating)::numeric from public.user_rating_history
    where user_id = p_user_id and rating_scope = 'global'),
  'completed_duels', (select count(*)::integer from public.duels
    where status = 'completed' and p_user_id in (challenger_id, opponent_id)),
  'won_duels', (select count(*)::integer from public.duels d
    where d.status = 'completed'
      and ((d.challenger_id = p_user_id and
        (select count(*) from public.duel_answers a where a.duel_id = d.id and a.user_id = d.challenger_id and a.is_correct) >
        (select count(*) from public.duel_answers a where a.duel_id = d.id and a.user_id = d.opponent_id and a.is_correct))
        or (d.opponent_id = p_user_id and
        (select count(*) from public.duel_answers a where a.duel_id = d.id and a.user_id = d.opponent_id and a.is_correct) >
        (select count(*) from public.duel_answers a where a.duel_id = d.id and a.user_id = d.challenger_id and a.is_correct))))
);
$$;
revoke all on function public.get_profile_achievement_facts_v1(uuid) from public, anon, authenticated;
grant execute on function public.get_profile_achievement_facts_v1(uuid) to service_role;
