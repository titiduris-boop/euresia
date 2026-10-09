\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
\i /workspace/supabase/migrations/20260928125140_core_foundation.sql
\i /workspace/supabase/migrations/20260928130051_learning_state_foundation.sql
\i /workspace/supabase/migrations/20260928132024_interaction_security_foundation.sql
\i /workspace/supabase/migrations/20260928133416_seed_first_learning_content.sql
\i /workspace/supabase/migrations/20260928171801_mission_foundation.sql
\i /workspace/supabase/migrations/20260928173056_mission_runs.sql
\i /workspace/supabase/migrations/20260928174217_xp_foundation.sql
\i /workspace/supabase/migrations/20260928180328_streak_foundation.sql
\i /workspace/supabase/migrations/20260928181731_session_engine_foundation.sql
\i /workspace/supabase/migrations/20260928182349_session_lifecycle.sql
\i /workspace/supabase/migrations/20260928213841_knowledge_rating_foundation.sql
\i /workspace/supabase/migrations/20261001150000_weekly_leagues_v1.sql
\i /workspace/supabase/migrations/20261001160000_auth_public_identity_v1.sql
\i /workspace/supabase/migrations/20261007120000_daily_challenge_v1.sql
insert into auth.users(id) values('70000000-0000-0000-0000-000000000001');
do $$
declare d record; t uuid; c uuid; n uuid; qtype text; ix uuid; difficulty integer; variant integer;
begin
 for d in select id,name from public.domains where is_active order by sort_order loop
  insert into public.themes(domain_id,slug,name) values(d.id,'daily-test','Daily test') returning id into t;
  insert into public.chapters(theme_id,slug,name) values(t,'daily-test','Daily test') returning id into c;
  foreach qtype in array array['qcm','true_false','short_answer'] loop
   for difficulty in 1..5 loop
   for variant in 1..2 loop
   insert into public.knowledge_nodes(chapter_id,slug,title,knowledge_type,base_difficulty,validation_status)
    values(c,'daily-'||qtype||'-'||difficulty||'-'||variant,'Daily test '||qtype,'FACT',difficulty,'validated') returning id into n;
   insert into public.interactions(knowledge_node_id,interaction_type,prompt,public_payload,base_difficulty,validation_status)
    values(n,qtype,'Question '||d.name||' '||qtype,case when qtype='qcm' then '{"options":[{"id":"a","label":"Alpha"},{"id":"b","label":"Beta"}]}'::jsonb else '{}'::jsonb end,difficulty,'validated') returning id into ix;
   insert into public.interaction_solutions(interaction_id,solution_payload,explanation)
    values(ix,case qtype when 'qcm' then '{"correct_option_id":"a"}'::jsonb when 'true_false' then '{"value":true}'::jsonb else '{"accepted_answers":["answer"]}'::jsonb end,'Fixture explanation');
   end loop;
   end loop;
  end loop;
 end loop;
end $$;
