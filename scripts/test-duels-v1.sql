-- Local disposable database; real versioned schema, minimal Supabase auth only.
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
\ir ../supabase/migrations/20260928125140_core_foundation.sql
\ir ../supabase/migrations/20260928130051_learning_state_foundation.sql
\ir ../supabase/migrations/20260928132024_interaction_security_foundation.sql
\ir ../supabase/migrations/20260928133416_seed_first_learning_content.sql
\ir ../supabase/migrations/20260928171801_mission_foundation.sql
\ir ../supabase/migrations/20260928173056_mission_runs.sql
\ir ../supabase/migrations/20260928174217_xp_foundation.sql
\ir ../supabase/migrations/20260928180328_streak_foundation.sql
\ir ../supabase/migrations/20260928181731_session_engine_foundation.sql
\ir ../supabase/migrations/20260928182349_session_lifecycle.sql
\ir ../supabase/migrations/20260928213841_knowledge_rating_foundation.sql
\ir ../supabase/migrations/20261001150000_weekly_leagues_v1.sql
\ir ../supabase/migrations/20261001160000_auth_public_identity_v1.sql
\ir ../supabase/migrations/20261005160000_friends_v1.sql
\ir ../supabase/migrations/20261005170000_duels_v1.sql
\ir ../supabase/migrations/20261005180000_duels_unfriend_hardening_v1.sql
-- Keep random scoring assertions independent of seeded editorial answer IDs.
update public.interactions set validation_status='draft';
create function public.test_uuid(n integer) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid $$;
insert into auth.users select test_uuid(n) from generate_series(1,6) n;
update profiles set username='Player_'||right(id::text,1);
insert into friendships(user_a_id,user_b_id) values(test_uuid(1),test_uuid(2)),(test_uuid(4),test_uuid(5));
insert into themes(id,domain_id,slug,name) select test_uuid(100+sort_order),id,'fixture','Fixture' from domains;
insert into chapters(id,theme_id,slug,name) select test_uuid(200+n),test_uuid(100+n),'fixture','Fixture' from generate_series(1,7) n;
insert into knowledge_nodes(id,chapter_id,slug,title,knowledge_type,base_difficulty,validation_status)
select test_uuid(300+n),test_uuid(201+(n-1)%7),'fixture-'||n,'Fixture','FACT',3,'validated' from generate_series(1,21) n;
insert into interactions(id,knowledge_node_id,interaction_type,prompt,public_payload,base_difficulty,validation_status)
select test_uuid(400+n),test_uuid(300+n),'qcm','Question '||n,
 '{"options":[{"id":"a","label":"Alpha","explanation":"PRIVATE_OPTION"},{"id":"b","label":"Beta"}],"solution_payload_snapshot":"PRIVATE_PUBLIC","explanation":"PRIVATE_EXPLANATION"}',3,'validated' from generate_series(1,21) n;
insert into interaction_solutions(interaction_id,solution_payload,explanation) select test_uuid(400+n),'{"correct_option_id":"a"}','PRIVATE_SOLUTION_'||n from generate_series(1,21) n;
-- More than one interaction/node, missing solution, draft interaction, malformed solution.
insert into interactions(id,knowledge_node_id,interaction_type,prompt,public_payload,base_difficulty,validation_status)
select test_uuid(500+n),test_uuid(300+n),'qcm','Variant '||n,'{"options":[{"id":"a","label":"Alpha"}]}',2,'validated' from generate_series(1,21) n;
insert into interaction_solutions select test_uuid(500+n),'{"correct_option_id":"a"}','Variant explanation',now(),now() from generate_series(1,21) n;
insert into interactions(id,knowledge_node_id,interaction_type,prompt,base_difficulty,validation_status) values(test_uuid(600),test_uuid(301),'true_false','Missing',3,'validated'),(test_uuid(601),test_uuid(302),'true_false','Draft',3,'draft'),(test_uuid(602),test_uuid(303),'true_false','Invalid',3,'validated');
insert into interaction_solutions(interaction_id,solution_payload) values(test_uuid(601),'{"value":true}'),(test_uuid(602),'{"value":"bad"}');
-- Existing learning state makes equality checks stronger than empty row counts.
insert into user_knowledge_states(user_id,knowledge_node_id,mastery,confidence) values(test_uuid(1),test_uuid(301),0.7,0.8);
insert into attempts(user_id,knowledge_node_id,interaction_id,interaction_type,interaction_difficulty,answer_payload,is_correct) values(test_uuid(1),test_uuid(301),test_uuid(401),'qcm',3,'{"selected_option":"a"}',true);

insert into user_global_ratings(user_id,rating,confidence,evidence_count) values(test_uuid(1),432,0.6,7);
insert into user_domain_ratings(user_id,domain_id,rating,confidence,evidence_count) select test_uuid(1),id,321,0.5,3 from domains;
insert into learning_sessions(user_id,session_type,status,started_at,completed_at) values
 (test_uuid(1),'express','completed',now()-interval '1 hour',now()-interval '30 minutes'),
 (test_uuid(1),'express','in_progress',now(),null);
insert into user_rating_history(user_id,rating_scope,rating,confidence,evidence_count,estimate_status,created_at) values
 (test_uuid(1),'global',512,0.8,10,'established',now()-interval '1 day'),
 (test_uuid(2),'global',800,0.9,20,'established',now()-interval '1 day');
\ir ../supabase/migrations/20261007100000_profile_achievement_facts_v1.sql
-- A row-level tripwire rejects even transient writes to learning/economy tables.
create function public.test_reject_learning_write() returns trigger language plpgsql as $$ begin raise exception 'Duel touched learning table %',TG_TABLE_NAME; end $$;
do $$ declare t text; begin
 foreach t in array array['attempts','user_knowledge_states','xp_events','streak_events','user_streaks','league_point_events','league_memberships','league_groups','league_seasons','user_global_ratings','user_domain_ratings','user_rating_history'] loop
  execute format('create trigger duel_learning_tripwire before insert or update or delete on public.%I for each row execute function public.test_reject_learning_write()',t);
 end loop;
end $$;
