\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema public,auth to authenticated,service_role;
\i /workspace/supabase/migrations/20260928125140_core_foundation.sql
\i /workspace/supabase/migrations/20260928130051_learning_state_foundation.sql
\i /workspace/supabase/migrations/20260928132024_interaction_security_foundation.sql
-- Mission foundation extends the original Nantes node and QCM; replay their
-- actual historical seed instead of manufacturing a row to satisfy the FK.
\i /workspace/supabase/migrations/20260928133416_seed_first_learning_content.sql
do $$begin
 if not exists(
  select 1 from public.knowledge_nodes n
  join public.chapters c on c.id=n.chapter_id
  join public.themes t on t.id=c.theme_id
  join public.domains d on d.id=t.domain_id
  join public.interactions i on i.knowledge_node_id=n.id
  join public.interaction_solutions s on s.interaction_id=i.id
  where n.id='33333333-3333-4333-8333-333333333333'
   and n.slug='edit-de-nantes-henri-iv-1598' and d.slug='history'
   and i.id='44444444-4444-4444-8444-444444444444' and i.interaction_type='qcm'
 ) then raise exception 'Historical first-learning-content seed incomplete before Mission foundation';end if;
end $$;
\i /workspace/supabase/migrations/20260928171801_mission_foundation.sql
do $$begin
 if (select count(*) from public.mission_steps where mission_id='77777777-7777-4777-8777-777777777777')<>4
  or (select count(*) from public.interactions where knowledge_node_id='33333333-3333-4333-8333-333333333333')<>3
 then raise exception 'Historical first Mission fixture incomplete';end if;
end $$;
\i /workspace/supabase/migrations/20260928173056_mission_runs.sql
\i /workspace/supabase/migrations/20260928213841_knowledge_rating_foundation.sql
\i /workspace/supabase/migrations/20260928215227_onboarding_diagnostic_foundation.sql
\i /workspace/supabase/migrations/20260928221116_diagnostic_attempt_guard.sql
\i /workspace/supabase/migrations/20261007150000_diagnostic_target_seven_v1.sql
insert into auth.users values('76000000-0000-0000-0000-000000000001'),('76000000-0000-0000-0000-000000000002'),('76000000-0000-0000-0000-000000000003');
insert into user_onboarding_profiles(user_id,completed_at) select id,now() from auth.users;
insert into diagnostic_runs(id,user_id,target_question_count,status,completed_at) values
 ('76000000-0000-0000-0000-000000000011','76000000-0000-0000-0000-000000000001',7,'completed',now()),
 ('76000000-0000-0000-0000-000000000012','76000000-0000-0000-0000-000000000002',7,'in_progress',null);
create temp table old_runs as select * from diagnostic_runs;
create temp table old_security as select oid,relacl,relrowsecurity from pg_class where relname in ('diagnostic_runs','diagnostic_items','attempts','interaction_solutions');
\i /workspace/supabase/migrations/20261009160000_diagnostic_two_stage_v1_6.sql
\i /workspace/supabase/migrations/20261009160000_diagnostic_two_stage_v1_6.sql
do $$declare r record; p record; begin
 for r in select * from old_runs loop
  if not exists(select 1 from diagnostic_runs n where n.id=r.id and n.user_id=r.user_id and n.status=r.status and n.target_question_count=r.target_question_count and n.completed_at is not distinct from r.completed_at and n.analysis_kind='legacy_initial') then raise exception 'Legacy changed';end if;
 end loop;
 if exists(select 1 from old_security s join pg_class c using(oid) where s.relacl is distinct from c.relacl or s.relrowsecurity<>c.relrowsecurity) then raise exception 'RLS/ACL changed';end if;
 for p in select oid,prosecdef,proconfig from pg_proc where proname in ('ensure_diagnostic_run_v1_6','persist_diagnostic_plan_v1_6','complete_diagnostic_run_v1_6') loop
  if not p.prosecdef or not (p.proconfig @> array['search_path=""']) or has_function_privilege('authenticated',p.oid,'EXECUTE') or has_function_privilege('anon',p.oid,'EXECUTE') or not has_function_privilege('service_role',p.oid,'EXECUTE') then raise exception 'Unsafe function permissions';end if;
 end loop;
 if has_table_privilege('authenticated','knowledge_equivalence_members_v1_6','SELECT') or has_table_privilege('authenticated','interaction_solutions','SELECT') or has_table_privilege('authenticated','diagnostic_runs','UPDATE') then raise exception 'Private/write access';end if;
 if (public.ensure_diagnostic_run_v1_6('76000000-0000-0000-0000-000000000001','initial')->>'id')<>'76000000-0000-0000-0000-000000000011' then raise exception 'Forced onboarding';end if;
 if (public.ensure_diagnostic_run_v1_6('76000000-0000-0000-0000-000000000002','initial')->>'target_question_count')::int<>7 then raise exception 'Legacy resume broken';end if;
end $$;
-- Synthetic catalogue only, no player or production data.
do $$declare d record;t uuid;c uuid;n uuid;i uuid;v int;begin
 for d in select * from domains where is_active order by sort_order loop
  insert into themes(domain_id,slug,name) values(d.id,'v16','V1.6 test') returning id into t;
  insert into chapters(theme_id,slug,name) values(t,'v16','V1.6 test') returning id into c;
  for v in 1..12 loop
   insert into knowledge_nodes(chapter_id,slug,title,knowledge_type,base_difficulty,validation_status) values(c,'v16-'||d.sort_order||'-'||v,'Test','FACT',1+v%5,'validated') returning id into n;
   insert into interactions(knowledge_node_id,interaction_type,prompt,public_payload,base_difficulty,validation_status) values(n,'short_answer','Public question','{}',1+v%5,'validated') returning id into i;
   insert into interaction_solutions(interaction_id,solution_payload,explanation) values(i,'{"accepted_answers":["answer"]}','Private explanation');
  end loop;
 end loop;
end $$;
-- Helper creates a round-robin plan across the seven domains.
do $$declare c uuid;d uuid;old_q uuid;new_q uuid;r uuid;begin
 select chapters.id,themes.domain_id into c,d from chapters join themes on themes.id=chapters.theme_id join domains on domains.id=themes.domain_id where chapters.slug='v16' order by domains.sort_order limit 1;
 insert into knowledge_nodes(id,chapter_id,slug,title,knowledge_type,base_difficulty,validation_status) values
 ('b1000000-0000-4000-8000-000000000006',c,'mercure-planete-proche-soleil','Historical Mercury','FACT',2,'validated'),
 ('b4e8dfee-616f-4212-adf1-7b188ef55c1e',c,'mercure-planete-plus-proche-soleil','Current Mercury','FACT',2,'validated');
 insert into interactions(knowledge_node_id,interaction_type,prompt,base_difficulty,validation_status) values('b1000000-0000-4000-8000-000000000006','qcm','Old',2,'validated') returning id into old_q;
 insert into interactions(knowledge_node_id,interaction_type,prompt,base_difficulty,validation_status) values('b4e8dfee-616f-4212-adf1-7b188ef55c1e','short_answer','New',2,'validated') returning id into new_q;
 insert into interaction_solutions(interaction_id,solution_payload,explanation) values(new_q,'{"accepted_answers":["Mercure"]}','Private');
 insert into diagnostic_runs(user_id,status,target_question_count) values('76000000-0000-0000-0000-000000000003','abandoned',7) returning id into r;
 insert into diagnostic_items(diagnostic_run_id,position,interaction_id,domain_id,status) values(r,1,old_q,d,'skipped');
end $$;
create function pg_temp.plan_for(p_count int,p_offset int default 0) returns jsonb language sql as $$
 with candidates as(select i.id,t.domain_id,i.base_difficulty,row_number() over(partition by t.domain_id order by n.slug) ix,d.sort_order from interactions i join knowledge_nodes n on n.id=i.knowledge_node_id join chapters c on c.id=n.chapter_id join themes t on t.id=c.theme_id join domains d on d.id=t.domain_id where n.slug like 'v16-%'),
 chosen as(select *,row_number() over(order by ix,sort_order) pos from candidates where ix>p_offset order by ix,sort_order limit p_count)
 select jsonb_agg(jsonb_build_object('position',pos,'interaction_id',id,'domain_id',domain_id,'target_difficulty',base_difficulty,'selection_reason','Test v1.6') order by pos) from chosen
$$;
do $$declare actor uuid:='76000000-0000-0000-0000-000000000003';run uuid;deep uuid;plan jsonb;frozen jsonb;done timestamptz;alias_q uuid;begin
 begin perform public.ensure_diagnostic_run_v1_6(actor,'deep');raise exception 'Deep allowed too early';exception when raise_exception then if sqlerrm<>'Initial analysis required' then raise;end if;end;
 run:=(public.ensure_diagnostic_run_v1_6(actor,'initial')->>'id')::uuid;
 plan:=pg_temp.plan_for(10);
 select i.id into alias_q from interactions i where knowledge_node_id='b4e8dfee-616f-4212-adf1-7b188ef55c1e';
 begin perform public.persist_diagnostic_plan_v1_6(actor,run,jsonb_set(plan,'{0,interaction_id}',to_jsonb(alias_q::text)));raise exception 'Historical semantic alias allowed';exception when raise_exception then if sqlerrm<>'Previously reserved knowledge' then raise;end if;end;
 begin perform public.persist_diagnostic_plan_v1_6(actor,run,pg_temp.plan_for(9));raise exception 'Partial plan allowed';exception when raise_exception then if sqlerrm<>'Incomplete plan' then raise;end if;end;
 begin perform public.persist_diagnostic_plan_v1_6('76000000-0000-0000-0000-000000000001',run,plan);raise exception 'Wrong owner allowed';exception when raise_exception then if sqlerrm<>'Analysis not writable' then raise;end if;end;
 if public.persist_diagnostic_plan_v1_6(actor,run,plan)<>10 or public.persist_diagnostic_plan_v1_6(actor,run,pg_temp.plan_for(10,2))<>10 then raise exception 'Canonical plan failed';end if;
 if (select count(distinct domain_id) from diagnostic_items where diagnostic_run_id=run)<>7 then raise exception 'Domain coverage';end if;
 insert into attempts(user_id,knowledge_node_id,interaction_type,interaction_difficulty,interaction_id,answer_payload,is_correct,diagnostic_run_id,diagnostic_item_id)
 select actor,i.knowledge_node_id,'short_answer',i.base_difficulty,i.id,'{"value":"answer"}',true,run,item.id from diagnostic_items item join interactions i on i.id=item.interaction_id where item.diagnostic_run_id=run;
 update diagnostic_items set status='answered',answered_at=now() where diagnostic_run_id=run;
 insert into user_rating_history(user_id,rating_scope,rating,confidence,evidence_count,estimate_status,source_diagnostic_run_id) values(actor,'global',500,.2,10,'initial_estimate',run);
 done:=public.complete_diagnostic_run_v1_6(actor,run);select result_snapshot into frozen from diagnostic_runs where id=run;
 if public.complete_diagnostic_run_v1_6(actor,run)<>done then raise exception 'Idempotence';end if;
 deep:=(public.ensure_diagnostic_run_v1_6(actor,'deep')->>'id')::uuid;
 begin perform public.persist_diagnostic_plan_v1_6(actor,deep,pg_temp.plan_for(30));raise exception 'Repeat allowed';exception when raise_exception then if sqlerrm<>'Previously reserved knowledge' then raise;end if;end;
 if public.persist_diagnostic_plan_v1_6(actor,deep,pg_temp.plan_for(30,2))<>30 then raise exception 'Deep plan failed';end if;
 if (select count(distinct interaction_id) from diagnostic_items where diagnostic_run_id in(run,deep))<>40 then raise exception 'Duplicate interactions';end if;
 if (select result_snapshot from diagnostic_runs where id=run) is distinct from frozen then raise exception 'Initial overwritten';end if;
 begin update diagnostic_runs set result_snapshot='[]' where id=run;raise exception 'Mutable result';exception when raise_exception then if sqlerrm<>'Immutable analysis facts' then raise;end if;end;
 if public.diagnostic_knowledge_key_v1_6('b1000000-0000-4000-8000-000000000006','mercure-planete-proche-soleil')<>public.diagnostic_knowledge_key_v1_6('b4e8dfee-616f-4212-adf1-7b188ef55c1e','mercure-planete-plus-proche-soleil') then raise exception 'Registry parity';end if;
end $$;
begin;
set local role authenticated;
set local request.jwt.claim.sub='76000000-0000-0000-0000-000000000001';
do $$begin
 if (select count(*) from public.diagnostic_runs)<>1 or exists(select 1 from public.diagnostic_runs where user_id<>auth.uid()) then raise exception 'Cross-player run leak';end if;
 if exists(select 1 from public.diagnostic_items) then raise exception 'Cross-player item leak';end if;
end $$;
rollback;
-- Free a fourth actor for real concurrent starts in the Node harness.
insert into auth.users values('76000000-0000-0000-0000-000000000004');
insert into user_onboarding_profiles(user_id,completed_at) values('76000000-0000-0000-0000-000000000004',now());
