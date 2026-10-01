-- Only in an EMPTY disposable PostgreSQL database, repository at /workspace.
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
do $$ begin create role service_role bypassrls; exception when duplicate_object then null; end $$;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
-- Supabase default privileges for the server role.
grant usage on schema public, auth to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
\ir ../supabase/migrations/20260928125140_core_foundation.sql
\ir ../supabase/migrations/20260928130051_learning_state_foundation.sql
\ir ../supabase/migrations/20260928132024_interaction_security_foundation.sql
\ir ../supabase/migrations/20260928133416_seed_first_learning_content.sql
\ir ../supabase/migrations/20260928171801_mission_foundation.sql
\ir ../supabase/migrations/20260928173056_mission_runs.sql
\ir ../supabase/migrations/20260928174217_xp_foundation.sql
\ir ../supabase/migrations/20260928180328_streak_foundation.sql
\ir ../supabase/migrations/20260928180534_streak_event_guard.sql
\ir ../supabase/migrations/20260928213841_knowledge_rating_foundation.sql
\ir ../supabase/migrations/20260928215227_onboarding_diagnostic_foundation.sql
\ir ../supabase/migrations/20261001120000_player_progression_read_v1.sql

create function public.test_uuid(n integer) returns uuid language sql as $$
select ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid
$$;
insert into auth.users values (test_uuid(1)), (test_uuid(2)), (test_uuid(3));
insert into public.themes (id, domain_id, slug, name)
select test_uuid(10 + sort_order), id, slug, name from public.domains;
insert into public.chapters (id, theme_id, slug, name)
select test_uuid(20 + d.sort_order), t.id, d.slug, d.name
from public.domains d join public.themes t on t.id = test_uuid(10 + d.sort_order);
insert into public.knowledge_nodes (id, chapter_id, slug, title, knowledge_type, base_difficulty, validation_status)
values (test_uuid(31), test_uuid(21), 'n1', 'N1', 'FACT', 1, 'validated'),
(test_uuid(32), test_uuid(21), 'n2', 'N2', 'FACT', 1, 'validated'),
(test_uuid(33), test_uuid(21), 'n3', 'N3', 'FACT', 1, 'validated'),
(test_uuid(34), test_uuid(22), 'n4', 'N4', 'FACT', 1, 'draft');
insert into public.user_knowledge_states (user_id, knowledge_node_id, current_state, next_review_at)
values (test_uuid(1), test_uuid(31), 'learning', null),
(test_uuid(1), test_uuid(32), 'fragile', '2026-10-02T12:00Z'),
(test_uuid(1), test_uuid(33), 'mastered', '2026-10-01T12:00Z'),
(test_uuid(1), test_uuid(34), 'learning', '2026-09-30T12:00Z'),
(test_uuid(2), test_uuid(31), 'mastered', '2026-09-30T12:00Z');
insert into public.missions (id, chapter_id, slug, title) values (test_uuid(40), test_uuid(21), 'm', 'Mission');
insert into public.mission_runs (id, user_id, mission_id, status, completed_at)
select test_uuid(1000 + n), test_uuid(case when n = 4 then 2 else 1 end), test_uuid(40), 'completed', '2026-09-30T12:00Z'
from generate_series(1, 4) n;
insert into public.xp_events (user_id, mission_run_id, amount, event_type)
select user_id, id, case when id = test_uuid(1001) then 50 when user_id = test_uuid(2) then 999 else 15 end, 'mission_completed'
from public.mission_runs;
insert into public.diagnostic_runs (id, user_id, status, completed_at)
values (test_uuid(50), test_uuid(1), 'completed', '2026-09-20T12:00Z');
insert into public.user_global_ratings (user_id, rating, evidence_count, estimate_status)
values (test_uuid(1), 540, 44, 'established'), (test_uuid(2), 900, 50, 'established');
insert into public.user_domain_ratings (user_id, domain_id, rating)
select test_uuid(1), id, 510 from public.domains where slug = 'history';
insert into public.user_rating_history (id, user_id, rating_scope, rating, confidence, evidence_count, estimate_status, created_at, source_diagnostic_run_id)
values (test_uuid(60), test_uuid(1), 'global', 500, 0.1, 18, 'initial_estimate', '2026-09-20T12:00Z', test_uuid(50));
insert into public.user_rating_history (id, user_id, rating_scope, rating, confidence, evidence_count, estimate_status, created_at, source_mission_run_id)
values (test_uuid(61), test_uuid(1), 'global', 520, 0.2, 20, 'initial_estimate', '2026-09-25T12:00Z', test_uuid(1001)),
(test_uuid(62), test_uuid(1), 'global', 540, 0.7, 44, 'established', '2026-09-30T12:00Z', test_uuid(1002)),
(test_uuid(63), test_uuid(2), 'global', 900, 0.7, 50, 'established', '2026-09-30T12:00Z', test_uuid(1004));
insert into public.user_rating_history (user_id, rating_scope, domain_id, rating, confidence, evidence_count, estimate_status, created_at, source_mission_run_id)
select test_uuid(1), 'domain', id, case when slug = 'history' then 510 else 700 end, 0.2, 5, 'initial_estimate', '2026-09-30T12:00Z', test_uuid(1002)
from public.domains where slug in ('history', 'geography');

set role service_role;
do $$
declare f jsonb; h jsonb; s jsonb; other jsonb;
begin
  f := public.get_player_progression_facts_v1(public.test_uuid(1), 2, '2026-10-01T12:00Z');
  if (f->>'total_xp')::numeric <> 80 then raise exception 'XP legacy/new/isolation failure'; end if;
  if jsonb_array_length(f->'domains') <> 7 then raise exception 'Seven domains required'; end if;
  select value into h from jsonb_array_elements(f->'histories') where value->>'scope' = 'global';
  if jsonb_array_length(h->'snapshots') <> 2 or not (h->>'has_more')::boolean
    or (h->'snapshots'->0->>'rating')::numeric <> 520
    or (h->'snapshots'->1->>'rating')::numeric <> 540
    or (h->'initial_diagnostic'->>'rating')::numeric <> 500 then
    raise exception 'Bounded chronological history / baseline failure';
  end if;
  select value into s from jsonb_array_elements(f->'knowledge_summaries') where value->>'domain_id' is null;
  if (s->>'total_seen')::numeric <> 4 or (s->>'learning_count')::numeric <> 2
    or (s->>'fragile_count')::numeric <> 1 or (s->>'mastered_count')::numeric <> 1
    or (s->>'review_due_count')::numeric <> 2 then raise exception 'Mastery/date distribution failure'; end if;
  if f->'streak' <> 'null'::jsonb then raise exception 'Absent streak failure'; end if;
  other := public.get_player_progression_facts_v1(public.test_uuid(2));
  if (other->>'total_xp')::numeric <> 999 or (other->'global_rating'->>'rating')::numeric <> 900
    then raise exception 'Second user isolation failure'; end if;
  other := public.get_player_progression_facts_v1(public.test_uuid(3));
  if (other->>'total_xp')::numeric <> 0 or other->'global_rating' <> 'null'::jsonb
    then raise exception 'Empty player failure'; end if;
  if jsonb_array_length(f->'histories') <> 8 then raise exception 'All scopes required'; end if;
  if has_function_privilege('authenticated', 'public.get_player_progression_facts_v1(uuid,integer,timestamptz)', 'execute')
    or has_function_privilege('anon', 'public.get_player_progression_facts_v1(uuid,integer,timestamptz)', 'execute')
    then raise exception 'Browser can invoke read RPC'; end if;
end $$;
reset role;
select 'Player Progression SQL scenarios: OK' as result;

-- Large per-domain history never crowds another scope out; timestamp ties use id.
insert into public.user_rating_history (id, user_id, rating_scope, domain_id, rating, confidence, evidence_count, estimate_status, created_at)
select test_uuid(2000 + n), test_uuid(1), 'domain', d.id, 600, 0.2, 5, 'initial_estimate', '2026-09-30T12:00Z'
from generate_series(1, 1100) n cross join public.domains d where d.slug = 'science';
set role service_role;
do $$
declare f jsonb; h jsonb; global_h jsonb;
begin
  f := public.get_player_progression_facts_v1(public.test_uuid(1), 100, '2026-10-01T12:00Z');
  select value into h from jsonb_array_elements(f->'histories') where value->>'domain_id' =
    (select id::text from public.domains where slug = 'science');
  select value into global_h from jsonb_array_elements(f->'histories') where value->>'scope' = 'global';
  if jsonb_array_length(h->'snapshots') <> 100 or not (h->>'has_more')::boolean
    or h->'snapshots'->0->>'id' <> public.test_uuid(3001)::text
    or h->'snapshots'->99->>'id' <> public.test_uuid(3100)::text
    or jsonb_array_length(global_h->'snapshots') <> 3 then raise exception 'Large history scope/tie ordering failure'; end if;
end $$;
reset role;
select 'Large bounded history: OK' as result;
