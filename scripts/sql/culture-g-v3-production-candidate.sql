-- Production candidate, not yet applied: generated from isolated contracts 001 and 002.
-- Source contract hashes: 69262b33bd912127563de4d5a868be75bc071758 / 8592a8c662042ef11290edc2a764c703522a535b
-- This migration must be tested against an isolated snapshot of current production
-- before any application. It DOES NOT import or activate the V3 content.
-- Explicit preconditions; abort atomically if current production differs.
begin;
set local lock_timeout='5s';
set local statement_timeout='120s';
do $preflight$
declare n bigint; active text; required bool;
begin
 select release_id, requires_versioned_writes into active,required
 from public.content_activation_v2 where singleton=true;
 if active is distinct from 'culture-g-v2-f67f6a8af8591ee4' or required is distinct from true
 then raise exception 'Unexpected active release/version guards, refusing V3 migration'; end if;
 select count(*) into n from public.interaction_versions_v2;
 if n < 1800 then raise exception 'Historical versions missing, refusing V3 migration'; end if;
 if to_regnamespace('culture_g_v3_staging') is not null
 then raise exception 'V3 schema already exists; inspect before retry'; end if;
end
$preflight$;
-- No production API, no public pointer, no historical UPDATE/DELETE.
begin;
create schema culture_g_v3_staging;
revoke all on schema culture_g_v3_staging from public,anon,authenticated;
grant usage on schema culture_g_v3_staging to service_role;

create table culture_g_v3_staging.releases (
 id text primary key, digest text not null, payload jsonb not null
);
create table culture_g_v3_staging.knowledge_versions (
 release_id text not null references culture_g_v3_staging.releases(id),
 id uuid not null, historical_id uuid not null references public.knowledge_nodes(id),
 slug text not null, domain text not null,
 primary key(release_id,id), unique(release_id,slug), unique(release_id,historical_id)
);
create table culture_g_v3_staging.interaction_versions (
 release_id text not null references culture_g_v3_staging.releases(id),
 id uuid not null, knowledge_node_id uuid not null,
 historical_id uuid not null references public.interactions(id),
 interaction_type text not null check(interaction_type in ('qcm','true_false','short_answer')),
 difficulty integer not null check(difficulty between 1 and 5),
 prompt text not null check(length(btrim(prompt))>0), public_payload jsonb not null,
 solution_payload jsonb not null, explanation text not null check(length(btrim(explanation))>0),
 primary key(release_id,id), unique(release_id,historical_id),
 foreign key(release_id,knowledge_node_id) references culture_g_v3_staging.knowledge_versions(release_id,id)
);
create table culture_g_v3_staging.activation (
 singleton boolean primary key default true check(singleton),
 release_id text not null references culture_g_v3_staging.releases(id)
);
-- These are contract-test presentations, never application/player attempts.
create table culture_g_v3_staging.presentations (
 id uuid primary key default gen_random_uuid(), release_id text not null,
 interaction_id uuid not null,
 foreign key(release_id,interaction_id) references culture_g_v3_staging.interaction_versions(release_id,id)
);
create table culture_g_v3_staging.answers (
 presentation_id uuid primary key references culture_g_v3_staging.presentations(id),
 answer jsonb not null
);
create function culture_g_v3_staging.reject_mutation() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'Immutable staging version or trace';end $$;
create trigger immutable_releases before update or delete on culture_g_v3_staging.releases
 for each row execute function culture_g_v3_staging.reject_mutation();
create trigger immutable_knowledge before update or delete on culture_g_v3_staging.knowledge_versions
 for each row execute function culture_g_v3_staging.reject_mutation();
create trigger immutable_interactions before update or delete on culture_g_v3_staging.interaction_versions
 for each row execute function culture_g_v3_staging.reject_mutation();
create trigger immutable_presentations before update or delete on culture_g_v3_staging.presentations
 for each row execute function culture_g_v3_staging.reject_mutation();
create trigger immutable_answers before update or delete on culture_g_v3_staging.answers
 for each row execute function culture_g_v3_staging.reject_mutation();

create function culture_g_v3_staging.stage(p_id text,p_payload jsonb) returns text
language plpgsql security invoker set search_path='' as $$
declare d text; old_digest text;
begin
 -- Serialize identical imports; a retry can only reproduce an exact release.
 perform pg_advisory_xact_lock(hashtextextended('v3-staging:'||p_id,0));
 d:=encode(sha256(convert_to(p_payload::text,'UTF8')),'hex');
 select digest into old_digest from culture_g_v3_staging.releases where id=p_id;
 if found then
  if d<>old_digest then raise exception 'Release retry mismatch';end if;
  return p_id;
 end if;
 if jsonb_array_length(p_payload->'knowledge') is distinct from 300
    or jsonb_array_length(p_payload->'interactions') is distinct from 900
    or jsonb_array_length(p_payload->'solutions') is distinct from 900 then
  raise exception 'Incomplete 300/900 staging catalogue';
 end if;
 insert into culture_g_v3_staging.releases values(p_id,d,p_payload);
 insert into culture_g_v3_staging.knowledge_versions
  select p_id,id,historical_id,slug,domain from jsonb_to_recordset(p_payload->'knowledge')
   as r(id uuid,historical_id uuid,slug text,domain text);
 if (select count(distinct domain) from culture_g_v3_staging.knowledge_versions where release_id=p_id)<>7 then
  raise exception 'Seven domains required';
 end if;
 insert into culture_g_v3_staging.interaction_versions
  select p_id,i.interaction_id,i.knowledge_node_id,(i.historical->>'interaction_id')::uuid,
    i.interaction_type,i.base_difficulty,i.prompt,i.public_payload,s.solution_payload,s.explanation
  from jsonb_to_recordset(p_payload->'interactions') as i(interaction_id uuid,knowledge_node_id uuid,
    historical jsonb,interaction_type text,base_difficulty integer,prompt text,public_payload jsonb)
  join jsonb_to_recordset(p_payload->'solutions') as s(interaction_id uuid,solution_payload jsonb,explanation text)
    using(interaction_id);
 if (select count(*) from culture_g_v3_staging.interaction_versions where release_id=p_id)<>900
    or exists(select 1 from culture_g_v3_staging.knowledge_versions k
      left join culture_g_v3_staging.interaction_versions i on (i.release_id,i.knowledge_node_id)=(k.release_id,k.id)
      where k.release_id=p_id group by k.id having count(i.id)<>3) then
  raise exception 'Incomplete solution or knowledge mapping';
 end if;
 if exists(select 1 from culture_g_v3_staging.interaction_versions i
   join culture_g_v3_staging.knowledge_versions k on (k.release_id,k.id)=(i.release_id,i.knowledge_node_id)
   join public.interactions old on old.id=i.historical_id
   where i.release_id=p_id and old.knowledge_node_id<>k.historical_id) then
  raise exception 'Historical mapping mismatch';
 end if;
 if exists(select 1 from culture_g_v3_staging.interaction_versions i where release_id=p_id and
  case interaction_type
   when 'qcm' then public_payload - 'options'<>'{}' or solution_payload - 'correct_option_id'<>'{}'
     or jsonb_typeof(public_payload->'options') is distinct from 'array'
     or jsonb_array_length(public_payload->'options')<>4
     or (select count(distinct o->>'id') from jsonb_array_elements(public_payload->'options') o)<>4
     or (select count(*) from jsonb_array_elements(public_payload->'options') o
       where o->>'id'=solution_payload->>'correct_option_id')<>1
   when 'true_false' then public_payload<>'{}' or solution_payload - 'value'<>'{}'
     or jsonb_typeof(solution_payload->'value') is distinct from 'boolean'
   when 'short_answer' then public_payload<>'{}' or solution_payload - 'accepted_answers' - 'answer_kind'<>'{}'
     or jsonb_typeof(solution_payload->'accepted_answers') is distinct from 'array'
     or jsonb_array_length(solution_payload->'accepted_answers')<1
   else true end) then raise exception 'Invalid question format';
 end if;
 return p_id;
end $$;
create function culture_g_v3_staging.activate(p_expected text,p_target text) returns text
language plpgsql security invoker set search_path='' as $$
declare active text;
begin
 select release_id into strict active from culture_g_v3_staging.activation where singleton for update;
 if active not in(p_expected,p_target) then raise exception 'Concurrent staging activation';end if;
 if not exists(select 1 from culture_g_v3_staging.releases where id=p_target) then raise exception 'Unknown release';end if;
 update culture_g_v3_staging.activation set release_id=p_target where singleton;
 return p_target;
end $$;
revoke all on all functions in schema culture_g_v3_staging from public,anon,authenticated;
grant execute on function culture_g_v3_staging.stage(text,jsonb),culture_g_v3_staging.activate(text,text) to service_role;
grant select,insert on all tables in schema culture_g_v3_staging to service_role;
grant update on culture_g_v3_staging.activation to service_role;
-- Defense in depth even though this schema has no browser grants/exposure.
alter table culture_g_v3_staging.releases enable row level security;
alter table culture_g_v3_staging.knowledge_versions enable row level security;
alter table culture_g_v3_staging.interaction_versions enable row level security;
alter table culture_g_v3_staging.activation enable row level security;
alter table culture_g_v3_staging.presentations enable row level security;
alter table culture_g_v3_staging.answers enable row level security;

-- APPLICATION ADAPTER --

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
-- No V3 release is inserted, imported or activated by this schema migration.
commit;
