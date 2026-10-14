-- Isolated application adapter. Not a deployable Supabase migration yet.
begin;
do $$begin
 if current_setting('euresia.isolated_test',true) is distinct from 'on'
    or not coalesce((current_database() like 'euresia_v3_isolated%' and (inet_server_addr()='127.0.0.1'::inet or inet_server_addr() is null)
      or current_database()='postgres' and current_setting('euresia.isolated_stack',true)='culture-g-v3-local-browser' and inet_server_addr() is null),false)
    then raise exception 'Isolated V3 test database required';end if;
end $$;

-- Reuse immutable V2 storage and ownership/write guards. Physical V2 rows
-- are never projected or rewritten: selection reads the pinned versions.
create view public.selection_interactions_v3 with(security_invoker=true) as
 select (jsonb_populate_record(null::public.interactions,to_jsonb(i)||jsonb_build_object(
  'knowledge_node_id',v.knowledge_node_id,'interaction_type',v.interaction_type,
  'base_difficulty',v.base_difficulty,'prompt',v.prompt,'public_payload',v.public_payload))).*
 from public.content_activation_v2 a join public.interaction_versions_v2 v on v.release_id=a.release_id
 join public.interactions i on i.id=v.interaction_id where a.singleton;
create view public.selection_solutions_v3 with(security_invoker=true) as
 select (jsonb_populate_record(null::public.interaction_solutions,to_jsonb(s)||jsonb_build_object(
  'solution_payload',v.solution_payload,'explanation',v.explanation))).*
 from public.content_activation_v2 a join public.interaction_versions_v2 v on v.release_id=a.release_id
 join public.interaction_solutions s on s.interaction_id=v.interaction_id where a.singleton;
revoke all on public.selection_interactions_v3,public.selection_solutions_v3 from public,anon,authenticated;
grant select on public.selection_interactions_v3,public.selection_solutions_v3 to service_role;

create function public.selection_trainable_catalog_v3() returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_agg(jsonb_build_object('slug',n.slug,'core_idea',n.core_idea,'interaction_slugs',x.slugs) order by n.slug)
 from public.knowledge_nodes n join (
  select knowledge_node_id,jsonb_agg(slug order by id) slugs from public.selection_interactions_v3 group by knowledge_node_id
 ) x on x.knowledge_node_id=n.id;
$$;
revoke all on function public.selection_trainable_catalog_v3() from public,anon,authenticated;
grant execute on function public.selection_trainable_catalog_v3() to service_role;

create function culture_g_v3_staging.install_application(p_release text) returns text
language plpgsql security invoker set search_path='' as $$
declare k record; q record; mid uuid; pos integer; existing text; digest text;
begin
 perform pg_advisory_xact_lock(hashtextextended('v3-application-install:'||p_release,0));
 select r.digest into strict digest from culture_g_v3_staging.releases r where r.id=p_release;
 if p_release not like 'culture-g-v3-%' then raise exception 'V3 release required';end if;
 select manifest_sha256 into existing from public.content_releases_v2 where id=p_release;
 if found then
  if existing<>digest then raise exception 'Installed release mismatch';end if;
  return p_release;
 end if;
 if (select count(*) from culture_g_v3_staging.interaction_versions where release_id=p_release)<>900
  or (select count(*) from culture_g_v3_staging.knowledge_versions where release_id=p_release and id<>historical_id)<>5 then
  raise exception 'Incomplete V3 application catalogue';end if;
 for k in select kv.*,n.chapter_id,n.knowledge_type,n.importance,
   (select x->>'proposed_title' from culture_g_v3_staging.releases r,
    jsonb_array_elements(r.payload->'knowledge') x where r.id=p_release and x->>'id'=kv.id::text) title
  from culture_g_v3_staging.knowledge_versions kv join public.knowledge_nodes n on n.id=kv.historical_id
  where kv.release_id=p_release and kv.id<>kv.historical_id loop
  insert into public.knowledge_nodes(id,chapter_id,slug,title,core_idea,knowledge_type,base_difficulty,importance,validation_status)
   values(k.id,k.chapter_id,k.slug,k.title,
    (select explanation from culture_g_v3_staging.interaction_versions where release_id=p_release and knowledge_node_id=k.id order by id limit 1),
    k.knowledge_type,(select percentile_disc(.5) within group(order by difficulty) from culture_g_v3_staging.interaction_versions where release_id=p_release and knowledge_node_id=k.id),k.importance,'validated');
  mid:=md5('v3-mission:'||k.id::text)::uuid;
  insert into public.missions(id,chapter_id,slug,title,estimated_duration_seconds,validation_status)
   values(mid,k.chapter_id,k.slug,k.title,60,'draft');
  insert into public.mission_steps(mission_id,position,role,public_payload)
   values(mid,1,'discovery',jsonb_build_object('title',k.title,'body',
    (select string_agg(explanation,' ' order by id) from culture_g_v3_staging.interaction_versions where release_id=p_release and knowledge_node_id=k.id)));
  pos:=1;
  for q in select * from culture_g_v3_staging.interaction_versions where release_id=p_release and knowledge_node_id=k.id order by id loop
   insert into public.interactions(id,knowledge_node_id,slug,interaction_type,prompt,public_payload,base_difficulty,validation_status)
    values(q.id,k.id,(select x->>'slug' from culture_g_v3_staging.releases r,jsonb_array_elements(r.payload->'interactions') x
      where r.id=p_release and x->>'interaction_id'=q.id::text),q.interaction_type,q.prompt,q.public_payload,q.difficulty,'validated');
   insert into public.interaction_solutions(interaction_id,solution_payload,explanation) values(q.id,q.solution_payload,q.explanation);
   pos:=pos+1;
   insert into public.mission_steps(mission_id,position,role,interaction_id)
    values(mid,pos,case pos when 2 then 'comprehension' when 3 then 'reactivation' else 'challenge' end,q.id);
  end loop;
 end loop;
 insert into public.content_releases_v2(id,manifest_sha256) values(p_release,digest);
 insert into public.interaction_versions_v2
  select p_release,id,knowledge_node_id,interaction_type,difficulty,prompt,public_payload,solution_payload,explanation
   from culture_g_v3_staging.interaction_versions where release_id=p_release;
 return p_release;
end $$;
create function culture_g_v3_staging.activate_application(p_expected text,p_target text) returns text
language plpgsql security invoker set search_path='' as $$
declare active text;
begin
 select release_id into strict active from public.content_activation_v2 where singleton for update;
 if active not in(p_expected,p_target) then raise exception 'Concurrent application activation';end if;
 if not exists(select 1 from public.content_releases_v2 where id=p_target) then raise exception 'Unknown target';end if;
 -- Only the five NEW missions are toggled; old missions, plans and histories survive.
 update public.missions m set validation_status='validated'
  where m.id in(select md5('v3-mission:'||id::text)::uuid from culture_g_v3_staging.knowledge_versions
   where release_id=p_target and id<>historical_id) and p_target like 'culture-g-v3-%';
 update public.content_activation_v2 set release_id=p_target,requires_versioned_writes=true where singleton;
 return p_target;
end $$;
-- An explicit expectation is separate from the legacy default release column.
-- Acquire the same SHARE lock as run pinning before checking the client plan.
alter table public.learning_sessions add column selection_release_expected_v3 text references public.content_releases_v2(id);
alter table public.mission_runs add column selection_release_expected_v3 text references public.content_releases_v2(id);
alter table public.diagnostic_runs add column selection_release_expected_v3 text references public.content_releases_v2(id);
create function culture_g_v3_staging.guard_session_expectation() returns trigger language plpgsql set search_path='' as $$
declare active text;
begin
 if tg_op='UPDATE' then
  if new.selection_release_expected_v3 is distinct from old.selection_release_expected_v3 then raise exception 'Immutable session expectation';end if;
 else
  select release_id into strict active from public.content_activation_v2 where singleton for share;
  if tg_table_name='diagnostic_runs' and new.selection_release_expected_v3 is null then
   new.selection_release_expected_v3:=nullif(current_setting('euresia.v3_expected_release',true),'');
  end if;
  if tg_table_name='mission_runs' then
   if new.learning_session_id is not null then
    select content_release_id into strict active from public.learning_sessions where id=new.learning_session_id and user_id=new.user_id;
   end if;
   if new.selection_release_expected_v3 is not null and exists(select 1 from public.mission_steps s where s.mission_id=new.mission_id and s.interaction_id is not null
     and not exists(select 1 from public.interaction_versions_v2 v where v.release_id=active and v.interaction_id=s.interaction_id)) then
    raise exception 'Mission unavailable in selected release';
   end if;
  end if;
  if active like 'culture-g-v3-%' and new.selection_release_expected_v3 is null then raise exception 'V3 selection protocol required';end if;
  if new.selection_release_expected_v3 is not null and new.selection_release_expected_v3<>active then raise exception 'Selection release changed; retry session';end if;
 end if;
 return new;
end $$;
create trigger a_v3_session_expectation before insert or update on public.learning_sessions
 for each row execute function culture_g_v3_staging.guard_session_expectation();
create trigger a_v3_mission_expectation before insert or update on public.mission_runs
 for each row execute function culture_g_v3_staging.guard_session_expectation();
create trigger a_v3_diagnostic_expectation before insert or update on public.diagnostic_runs
 for each row execute function culture_g_v3_staging.guard_session_expectation();
revoke all on function culture_g_v3_staging.guard_session_expectation() from public,anon,authenticated;

create function public.ensure_diagnostic_run_v3(p_actor_id uuid,p_kind text,p_expected_release text) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare active text;
begin
 select release_id into strict active from public.content_activation_v2 where singleton for share;
 if active is distinct from p_expected_release then raise exception 'Selection release changed; retry diagnostic';end if;
 perform set_config('euresia.v3_expected_release',active,true);
 return public.ensure_diagnostic_run_v1_6(p_actor_id,p_kind);
end $$;
revoke all on function public.ensure_diagnostic_run_v3(uuid,text,text) from public,anon,authenticated;
grant execute on function public.ensure_diagnostic_run_v3(uuid,text,text) to service_role;
revoke all on function culture_g_v3_staging.install_application(text),culture_g_v3_staging.activate_application(text,text) from public,anon,authenticated;
grant execute on function culture_g_v3_staging.install_application(text),culture_g_v3_staging.activate_application(text,text) to service_role;
grant select,insert on public.missions,public.mission_steps,public.interactions,public.interaction_solutions,public.knowledge_nodes to service_role;
grant update(validation_status) on public.missions to service_role;

-- Targeted adaptation of the installed functions, retaining the current duel
-- protocol/20-second rules, balancing algorithm, snapshot guards and grants.
do $$declare r record; definition text;begin
 for r in select oid from pg_proc where pronamespace='public'::regnamespace
  and proname in('create_duel_v1','resolve_daily_challenge_selection_v1','ensure_daily_challenge_v1') loop
  definition:=pg_get_functiondef(r.oid);
  if position('public.interactions' in definition)=0 then raise exception 'Unexpected selection function definition';end if;
  definition:=replace(replace(definition,'public.interactions','public.selection_interactions_v3'),
   'public.interaction_solutions','public.selection_solutions_v3');
  execute definition;
 end loop;
end $$;
commit;
