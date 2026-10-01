-- EMPTY disposable PostgreSQL only. Never run against Supabase.
\ir test-player-progression-v1.sql
\ir ../supabase/migrations/20260929080907_enrich_content_model_v1.sql
\ir ../supabase/migrations/20260928181731_session_engine_foundation.sql
\ir ../supabase/migrations/20261001130000_player_knowledge_read_v1.sql
\ir ../supabase/migrations/20261001140000_trainable_player_knowledge_v1.sql

create function public.test_catalog() returns jsonb language sql as $$
select '[{"slug":"n3","core_idea":"Discovery","interaction_slugs":["i1","i2","i3"]},
{"slug":"n4","core_idea":"Draft discovery","interaction_slugs":["draft1","draft2","draft3"]}]'::jsonb
$$;
insert into public.missions (id, chapter_id, slug, title, validation_status)
values (test_uuid(4001), test_uuid(21), 'n3', 'N3', 'validated');
insert into public.interactions (id, slug, knowledge_node_id, interaction_type, prompt, base_difficulty, validation_status)
values (test_uuid(4011), 'i1', test_uuid(33), 'qcm', 'Question', 1, 'validated'),
  (test_uuid(4012), 'i2', test_uuid(33), 'true_false', 'Question', 1, 'validated'),
  (test_uuid(4013), 'i3', test_uuid(33), 'short_answer', 'Question', 1, 'validated');
insert into public.mission_steps (mission_id, position, role, interaction_id, public_payload)
values (test_uuid(4001), 1, 'discovery', null, '{"body":"Discovery"}'),
  (test_uuid(4001), 2, 'comprehension', test_uuid(4011), '{}'),
  (test_uuid(4001), 3, 'reactivation', test_uuid(4012), '{}'),
  (test_uuid(4001), 4, 'challenge', test_uuid(4013), '{}');
insert into public.learning_sessions (id, user_id, engine_version)
values (test_uuid(4021), test_uuid(1), 'v1'), (test_uuid(4022), test_uuid(2), 'v1');
insert into public.session_slots (learning_session_id, position, intention, mission_id, selection_reason)
values (test_uuid(4021), 1, 'consolidation', test_uuid(4001), 'fixture'),
(test_uuid(4022), 1, 'consolidation', test_uuid(4001), 'fixture');
insert into public.user_knowledge_states (user_id, knowledge_node_id, current_state)
values (test_uuid(2), test_uuid(33), 'learning');
-- Explicit deterministic alias fixture: a historical state does not replace canonical state.
insert into public.knowledge_nodes (id, chapter_id, slug, title, knowledge_type, base_difficulty, validation_status)
values (test_uuid(4030), test_uuid(21), 'n3-legacy-seed', 'Legacy N3', 'FACT', 1, 'draft');
insert into public.user_knowledge_states (user_id, knowledge_node_id, current_state)
values (test_uuid(1), test_uuid(4030), 'fragile');

insert into public.attempts (id, user_id, knowledge_node_id, interaction_id, interaction_type, interaction_difficulty, answer_payload, is_correct)
values (test_uuid(4040), test_uuid(1), test_uuid(33), test_uuid(4011), 'qcm', 1, '{"value":"a"}', true);
update public.user_knowledge_states set mastery = 0.7, confidence = 0.6
where user_id = test_uuid(1) and knowledge_node_id = test_uuid(33);

create temp table preserved_progression as select public.get_player_progression_facts_v1(test_uuid(1), 100, '2026-10-01T12:00Z') as facts;
create function public.test_protected_history() returns jsonb language sql stable as $$
select jsonb_build_object(
  'states', (select jsonb_agg(to_jsonb(s) order by user_id, knowledge_node_id) from public.user_knowledge_states s),
  'attempts', (select jsonb_agg(to_jsonb(a) order by id) from public.attempts a),
  'global_ratings', (select jsonb_agg(to_jsonb(r) order by user_id) from public.user_global_ratings r),
  'domain_ratings', (select jsonb_agg(to_jsonb(r) order by user_id, domain_id) from public.user_domain_ratings r),
  'history', (select jsonb_agg(to_jsonb(h) order by id) from public.user_rating_history h)
)
$$;
create temp table preserved_history as select public.test_protected_history() as facts;

set role service_role;
do $$
declare f jsonb; n jsonb; other_player jsonb;
begin
  f := public.get_player_knowledge_facts_v1(public.test_uuid(1), public.test_catalog(), '2026-10-01T12:00Z');
  if jsonb_array_length(f->'nodes') <> 1 then raise exception 'Only canonical trainable Node must be exposed'; end if;
  if f::text ~ '"(mastery|confidence)"' then raise exception 'Raw learning metric'; end if;
  n := f->'nodes'->0;
  if n->>'mission_id' <> public.test_uuid(4001)::text
    or n->>'active_session_id' <> public.test_uuid(4021)::text
    or n->>'slug' <> 'n3' or n->'domain'->>'slug' <> 'history'
    or n->>'current_state' <> 'mastered' or not (n->>'canonical_approved')::boolean
    then raise exception 'Canonical own state/Mission/taxonomy/session mismatch'; end if;
  other_player := public.get_player_knowledge_facts_v1(public.test_uuid(2), public.test_catalog());
  if jsonb_array_length(other_player->'nodes') <> 1
    or other_player->'nodes'->0->>'current_state' <> 'learning'
    or other_player->'nodes'->0->>'active_session_id' <> public.test_uuid(4022)::text
    then raise exception 'User state/session isolation'; end if;
  if jsonb_array_length(public.get_player_knowledge_facts_v1(public.test_uuid(3), public.test_catalog())->'nodes') <> 0
    then raise exception 'Empty player'; end if;
  if has_function_privilege('authenticated', 'public.get_player_knowledge_facts_v1(uuid,jsonb,timestamptz)', 'execute')
    or has_function_privilege('anon', 'public.get_player_knowledge_facts_v1(uuid,jsonb,timestamptz)', 'execute')
    then raise exception 'Browser RPC access'; end if;
  if to_regprocedure('public.get_player_knowledge_facts_v1(uuid,timestamptz)') is not null
    then raise exception 'Legacy overload remains callable'; end if;
end $$;
reset role;

create function public.test_no_product_nodes() returns void language plpgsql as $$
begin
  if jsonb_array_length(public.get_player_knowledge_facts_v1(test_uuid(1), test_catalog())->'nodes') <> 0
    then raise exception 'Broken/unapproved/inactive content exposed'; end if;
end $$;

begin;
update public.interactions set validation_status = 'draft' where id = test_uuid(4013);
select public.test_no_product_nodes();
rollback;
begin;
update public.interactions set knowledge_node_id = test_uuid(32) where id = test_uuid(4013);
select public.test_no_product_nodes();
rollback;
begin;
update public.mission_steps set role = 'reactivation' where mission_id = test_uuid(4001) and position = 4;
select public.test_no_product_nodes();
rollback;
begin;
update public.mission_steps set interaction_id = test_uuid(4011) where mission_id = test_uuid(4001) and position = 4;
select public.test_no_product_nodes();
rollback;
begin;
update public.mission_steps set public_payload = '{"body":"Wrong discovery"}' where mission_id = test_uuid(4001) and position = 1;
select public.test_no_product_nodes();
rollback;
begin;
update public.domains set is_active = false where slug = 'history';
select public.test_no_product_nodes();
rollback;
begin;
update public.knowledge_nodes set validation_status = 'draft' where id = test_uuid(33);
select public.test_no_product_nodes();
rollback;
begin;
update public.missions set validation_status = 'draft' where id = test_uuid(4001);
select public.test_no_product_nodes();
rollback;
begin;
delete from public.mission_steps where mission_id = test_uuid(4001) and position = 4;
select public.test_no_product_nodes();
rollback;
begin;
-- Legacy-only encountered state cannot manufacture a canonical detailed state.
delete from public.user_knowledge_states where user_id = test_uuid(1) and knowledge_node_id = test_uuid(33);
select public.test_no_product_nodes();
rollback;

do $$ begin
  if public.test_protected_history() <> (select facts from preserved_history)
    then raise exception 'Attempt/state/rating/history mutated'; end if;
  if public.get_player_progression_facts_v1(test_uuid(1), 100, '2026-10-01T12:00Z') <> (select facts from preserved_progression)
    then raise exception '21A KR/historical read model changed'; end if;
end $$;
select 'Trainable Player Knowledge SQL scenarios: OK' as result;
