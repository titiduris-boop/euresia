-- EMPTY disposable PostgreSQL only. Includes the existing 21A scenarios.
\ir test-player-progression-v1.sql
\ir ../supabase/migrations/20260928181731_session_engine_foundation.sql
\ir ../supabase/migrations/20261001130000_player_knowledge_read_v1.sql

insert into public.missions (id, chapter_id, slug, title, validation_status)
values (test_uuid(4001), test_uuid(21), 'n3', 'N3', 'validated');
insert into public.interactions (id, knowledge_node_id, interaction_type, prompt, base_difficulty, validation_status)
values (test_uuid(4011), test_uuid(33), 'qcm', 'Question', 1, 'validated'),
  (test_uuid(4012), test_uuid(33), 'true_false', 'Question', 1, 'validated'),
  (test_uuid(4013), test_uuid(33), 'short_answer', 'Question', 1, 'validated');
insert into public.mission_steps (mission_id, position, role, interaction_id)
values (test_uuid(4001), 1, 'discovery', null),
  (test_uuid(4001), 2, 'comprehension', test_uuid(4011)),
  (test_uuid(4001), 3, 'reactivation', test_uuid(4012)),
  (test_uuid(4001), 4, 'challenge', test_uuid(4013));
insert into public.learning_sessions (id, user_id, engine_version)
values (test_uuid(4021), test_uuid(1), 'v1');
insert into public.session_slots (learning_session_id, position, intention, mission_id, selection_reason)
values (test_uuid(4021), 1, 'consolidation', test_uuid(4001), 'fixture');

set role service_role;
do $$
declare f jsonb; n jsonb; other_player jsonb;
begin
  f := public.get_player_knowledge_facts_v1(public.test_uuid(1), '2026-10-01T12:00Z');
  if jsonb_array_length(f->'nodes') <> 4 then raise exception 'Seen Nodes missing'; end if;
  if f::text ~ '"(mastery|confidence)"' then raise exception 'Raw learning metric'; end if;
  select value into n from jsonb_array_elements(f->'nodes') where value->>'slug' = 'n3';
  if n->>'mission_id' <> public.test_uuid(4001)::text
    or n->>'active_session_id' <> public.test_uuid(4021)::text
    or n->'domain'->>'slug' <> 'history' or n->'theme'->>'name' <> 'Histoire'
    or n->>'current_state' <> 'mastered' then raise exception 'Canonical Mission/taxonomy/session mismatch'; end if;
  select value into n from jsonb_array_elements(f->'nodes') where value->>'slug' = 'n4';
  if (n->>'available')::boolean or n->>'mission_id' is not null then raise exception 'Draft Node trainable'; end if;
  other_player := public.get_player_knowledge_facts_v1(public.test_uuid(2));
  if jsonb_array_length(other_player->'nodes') <> 1 or other_player::text like '%n3%'
    then raise exception 'User isolation'; end if;
  if jsonb_array_length(public.get_player_knowledge_facts_v1(public.test_uuid(3))->'nodes') <> 0
    then raise exception 'Empty player'; end if;
  if has_function_privilege('authenticated', 'public.get_player_knowledge_facts_v1(uuid,timestamptz)', 'execute')
    or has_function_privilege('anon', 'public.get_player_knowledge_facts_v1(uuid,timestamptz)', 'execute')
    then raise exception 'Browser RPC access'; end if;
end $$;
reset role;

-- Each independently broken contract must remove targeted training.
update public.interactions set validation_status = 'draft' where id = test_uuid(4013);
do $$ begin
  if exists (select 1 from jsonb_array_elements(public.get_player_knowledge_facts_v1(test_uuid(1))->'nodes') n
    where n->>'mission_id' is not null) then raise exception 'Draft interaction playable'; end if;
end $$;
update public.interactions set validation_status = 'validated', knowledge_node_id = test_uuid(32) where id = test_uuid(4013);
do $$ begin
  if exists (select 1 from jsonb_array_elements(public.get_player_knowledge_facts_v1(test_uuid(1))->'nodes') n
    where n->>'mission_id' is not null) then raise exception 'Mixed Nodes playable'; end if;
end $$;
update public.interactions set knowledge_node_id = test_uuid(33) where id = test_uuid(4013);
update public.domains set is_active = false where slug = 'history';
do $$ declare f jsonb; begin
  f := public.get_player_knowledge_facts_v1(test_uuid(1));
  if jsonb_array_length(f->'nodes') <> 4 then raise exception 'Inactive domain history lost'; end if;
  if exists (select 1 from jsonb_array_elements(f->'nodes') n where n->>'mission_id' is not null)
    then raise exception 'Inactive domain trainable'; end if;
end $$;
-- A physically deleted Node has no lingering state (FK cascade).
delete from public.knowledge_nodes where id = test_uuid(34);
do $$ begin
  if jsonb_array_length(public.get_player_knowledge_facts_v1(test_uuid(1))->'nodes') <> 3
    then raise exception 'Deleted Node still exposed'; end if;
end $$;
select 'Player Knowledge SQL scenarios: OK' as result;
