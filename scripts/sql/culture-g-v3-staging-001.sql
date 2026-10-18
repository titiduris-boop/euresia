-- Experimental migration 001. Deliberately outside supabase/migrations.
-- No production API, no public pointer, no historical UPDATE/DELETE.
begin;
do $$begin
 if current_setting('euresia.isolated_test',true) is distinct from 'on'
    or not coalesce((current_database() like 'euresia_v3_isolated%' and (inet_server_addr()='127.0.0.1'::inet or inet_server_addr() is null)
      or current_database()='postgres' and current_setting('euresia.isolated_stack',true)='culture-g-v3-local-browser' and inet_server_addr() is null),false) then
  raise exception 'Isolated V3 test database required';
 end if;
end $$;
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
commit;
