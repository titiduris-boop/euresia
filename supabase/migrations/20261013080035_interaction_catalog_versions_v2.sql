-- Additive foundation only: deploying this migration does NOT publish Culture G V2.
-- Run creation and activation serialize on the singleton pointer. Old rows get V1.
begin;
lock table public.interactions, public.interaction_solutions in share row exclusive mode;
create table public.content_releases_v2 (
 id text primary key, manifest_sha256 text not null check(length(manifest_sha256)=64),
 sources jsonb not null default '[]'::jsonb check(jsonb_typeof(sources)='array'),
 created_at timestamptz not null default clock_timestamp()
);
create table public.interaction_versions_v2 (
 release_id text not null references public.content_releases_v2(id) on delete restrict,
 interaction_id uuid not null references public.interactions(id) on delete restrict,
 knowledge_node_id uuid not null references public.knowledge_nodes(id) on delete restrict,
 interaction_type text not null check(interaction_type in ('qcm','true_false','short_answer')),
 base_difficulty numeric(3,1) not null check(base_difficulty between 1 and 5),
 prompt text not null, public_payload jsonb not null,
 solution_payload jsonb not null, explanation text,
 primary key(release_id,interaction_id)
);
create table public.content_activation_v2 (
 singleton boolean primary key default true check(singleton),
 release_id text not null references public.content_releases_v2(id) on delete restrict,
 requires_versioned_writes boolean not null default false
);
create table public.question_presentations_v2 (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete restrict,
 release_id text not null, interaction_id uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 foreign key(release_id,interaction_id) references public.interaction_versions_v2(release_id,interaction_id) on delete restrict
);
-- The baseline is captured inside the same transaction that protects legacy runs.
insert into public.content_releases_v2(id,manifest_sha256)
 select 'legacy-v1',encode(sha256(convert_to(coalesce(jsonb_agg(jsonb_build_object(
  'interaction_id',i.id,'knowledge_node_id',i.knowledge_node_id,'interaction_type',i.interaction_type,
  'base_difficulty',i.base_difficulty,'prompt',i.prompt,'public_payload',i.public_payload,
  'solution_payload',s.solution_payload,'explanation',s.explanation) order by i.id),'[]'::jsonb)::text,'UTF8')),'hex')
 from public.interactions i join public.interaction_solutions s on s.interaction_id=i.id;
insert into public.interaction_versions_v2
 select 'legacy-v1',i.id,i.knowledge_node_id,i.interaction_type,i.base_difficulty,i.prompt,i.public_payload,s.solution_payload,s.explanation
 from public.interactions i join public.interaction_solutions s on s.interaction_id=i.id;
do $$ begin
 if (select count(*) from public.interactions)<>(select count(*) from public.interaction_versions_v2) then
  raise exception 'Incomplete V1 solution catalogue';
 end if;
end $$;
insert into public.content_activation_v2(singleton,release_id) values(true,'legacy-v1');
create function public.guard_activation_write_protocol_v2() returns trigger language plpgsql set search_path='' as $$
begin
 if old.requires_versioned_writes and not new.requires_versioned_writes then
  raise exception 'Cannot disable versioned attempt enforcement';
 end if;
 return new;
end $$;
create trigger activation_write_protocol_v2 before update on public.content_activation_v2
 for each row execute function public.guard_activation_write_protocol_v2();
revoke all on function public.guard_activation_write_protocol_v2() from public,anon,authenticated;
alter table public.learning_sessions add column content_release_id text not null default 'legacy-v1' references public.content_releases_v2(id);
alter table public.mission_runs add column content_release_id text not null default 'legacy-v1' references public.content_releases_v2(id);
alter table public.mission_runs add column content_client_protocol smallint not null default 1 check(content_client_protocol in (1,2));
alter table public.diagnostic_runs add column content_release_id text not null default 'legacy-v1' references public.content_releases_v2(id);
-- Old attempts are deliberately untouched. A null version means pre-migration history.
alter table public.attempts add column content_release_id text references public.content_releases_v2(id);
alter table public.attempts add column presentation_id uuid references public.question_presentations_v2(id);
alter table public.attempts add constraint attempts_content_version_v2_fk foreign key(content_release_id,interaction_id)
 references public.interaction_versions_v2(release_id,interaction_id);
create function public.reject_content_mutation_v2() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'Immutable content version'; end $$;
create trigger content_releases_immutable_v2 before update or delete on public.content_releases_v2
 for each row execute function public.reject_content_mutation_v2();
create trigger interaction_versions_immutable_v2 before update or delete on public.interaction_versions_v2
 for each row execute function public.reject_content_mutation_v2();
create trigger presentations_immutable_v2 before update or delete on public.question_presentations_v2
 for each row execute function public.reject_content_mutation_v2();
create function public.pin_content_release_v2() returns trigger language plpgsql set search_path='' as $$
declare v_release text;
begin
 if tg_op='UPDATE' then
  if new.content_release_id is distinct from old.content_release_id then raise exception 'Run content version is immutable'; end if;
  if tg_table_name='mission_runs' then
   if new.content_client_protocol is distinct from old.content_client_protocol then raise exception 'Run client protocol is immutable';end if;
  end if;
  return new;
 end if;
 -- The SHARE lock remains held until run insertion commits. Publication cannot
 -- interleave a pointer change between selection and a committed new run.
 select release_id into strict v_release from public.content_activation_v2 where singleton for share;
 if tg_table_name='mission_runs' then
  if new.learning_session_id is not null then
   select content_release_id into strict v_release from public.learning_sessions
    where id=new.learning_session_id and user_id=new.user_id;
  end if;
  if v_release<>'legacy-v1' and new.content_client_protocol<2 then raise exception 'Reload mission client before starting V2';end if;
 end if;
 new.content_release_id:=v_release;
 return new;
end $$;
create trigger learning_session_release_v2 before insert or update on public.learning_sessions
 for each row execute function public.pin_content_release_v2();
create trigger mission_run_release_v2 before insert or update on public.mission_runs
 for each row execute function public.pin_content_release_v2();
create trigger diagnostic_run_release_v2 before insert or update on public.diagnostic_runs
 for each row execute function public.pin_content_release_v2();
create function public.pin_attempt_version_v2() returns trigger language plpgsql set search_path='' as $$
declare v_release text:='legacy-v1';v_require_version boolean;
begin
 if tg_op='UPDATE' then
  if new.content_release_id is distinct from old.content_release_id or new.presentation_id is distinct from old.presentation_id then
   raise exception 'Attempt version is immutable';
  end if;
  return new;
 end if;
 -- Old browser payloads remain valid through the compatible server, which
 -- explicitly supplies the resolved release. Old deployed servers never do.
 -- Once V2 has been published this enforcement survives editorial rollback.
 select requires_versioned_writes into strict v_require_version
  from public.content_activation_v2 where singleton for share;
 if v_require_version and new.content_release_id is null then
  raise exception 'Reload version-aware attempt server';
 end if;
 if new.mission_run_id is not null then
  select content_release_id into strict v_release from public.mission_runs where id=new.mission_run_id and user_id=new.user_id;
 elsif new.diagnostic_run_id is not null then
  select content_release_id into strict v_release from public.diagnostic_runs where id=new.diagnostic_run_id and user_id=new.user_id;
 elsif new.presentation_id is not null then
  select release_id into strict v_release from public.question_presentations_v2
   where id=new.presentation_id and user_id=new.user_id and interaction_id=new.interaction_id;
 end if;
 if new.content_release_id is not null and new.content_release_id<>v_release then raise exception 'Attempt version mismatch';end if;
 if (new.mission_run_id is not null or new.diagnostic_run_id is not null) and new.presentation_id is not null then
  raise exception 'Cannot combine run and standalone presentation';
 end if;
 new.content_release_id:=v_release;return new;
end $$;
create trigger attempt_version_v2 before insert or update on public.attempts for each row execute function public.pin_attempt_version_v2();
revoke all on function public.pin_attempt_version_v2() from public,anon,authenticated;
alter table public.content_releases_v2 enable row level security;
alter table public.interaction_versions_v2 enable row level security;
alter table public.content_activation_v2 enable row level security;
alter table public.question_presentations_v2 enable row level security;
-- Versions include solutions: neither public reads nor public RPCs are granted.
revoke all on public.content_releases_v2,public.interaction_versions_v2,public.content_activation_v2,public.question_presentations_v2 from public,anon,authenticated;
grant select,insert on public.content_releases_v2,public.interaction_versions_v2,public.question_presentations_v2 to service_role;
grant select,update on public.content_activation_v2 to service_role;
-- Explicit server-only read required for validating source node references;
-- do not depend on platform-specific default grants in a fresh PostgreSQL DB.
grant select on public.knowledge_nodes to service_role;
grant select,insert,update on public.knowledge_node_sources to service_role;
revoke all on function public.reject_content_mutation_v2(),public.pin_content_release_v2() from public,anon,authenticated;

create function public.present_question_v2(p_actor_id uuid,p_interaction_id uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare v_release text; v_question public.interaction_versions_v2%rowtype; v_id uuid;
begin
 select release_id into strict v_release from public.content_activation_v2 where singleton for share;
 select * into strict v_question from public.interaction_versions_v2
  where release_id=v_release and interaction_id=p_interaction_id;
 if not exists(select 1 from public.interactions where id=p_interaction_id and validation_status='validated') then
  raise exception 'Question unavailable';
 end if;
 insert into public.question_presentations_v2(user_id,release_id,interaction_id)
  values(p_actor_id,v_release,p_interaction_id) returning id into v_id;
 return jsonb_build_object('presentationId',v_id,'id',p_interaction_id,'prompt',v_question.prompt,
  'interactionType',v_question.interaction_type,'publicPayload',v_question.public_payload,'baseDifficulty',v_question.base_difficulty);
end $$;
create function public.stage_content_release_v2(p_release text,p_manifest_sha256 text,p_versions jsonb,p_sources jsonb default '[]'::jsonb) returns text
language plpgsql security invoker set search_path='' as $$
declare v_existing text;
begin
 -- Serializes retries of this release without blocking unrelated player writes.
 perform pg_advisory_xact_lock(hashtextextended('content-release-v2:'||p_release,0));
 select manifest_sha256 into v_existing from public.content_releases_v2 where id=p_release;
 if found then
  if v_existing<>p_manifest_sha256 then raise exception 'Release manifest mismatch'; end if;
  if (select sources from public.content_releases_v2 where id=p_release) is distinct from p_sources then raise exception 'Release sources mismatch';end if;
  if (select jsonb_agg(to_jsonb(v)-'release_id' order by interaction_id) from public.interaction_versions_v2 v where release_id=p_release)
     is distinct from (select jsonb_agg(e order by (e->>'interaction_id')::uuid) from jsonb_array_elements(p_versions) e) then
   raise exception 'Release contents mismatch';
  end if;
  return p_release;
 end if;
 if p_release='legacy-v1' or jsonb_typeof(p_versions) is distinct from 'array' then raise exception 'Invalid release'; end if;
 if jsonb_array_length(p_versions)<>(select count(*) from public.interactions) then raise exception 'Incomplete catalogue including legacy'; end if;
 if exists(select 1 from jsonb_array_elements(p_versions) e left join public.interactions i on i.id=(e->>'interaction_id')::uuid
  where i.id is null or i.knowledge_node_id is distinct from (e->>'knowledge_node_id')::uuid
   or i.interaction_type is distinct from e->>'interaction_type'
   or i.base_difficulty is distinct from (e->>'base_difficulty')::numeric) then raise exception 'Identity/type/difficulty mutation'; end if;
 if jsonb_typeof(p_sources) is distinct from 'array' then raise exception 'Invalid sources';end if;
 if exists(select 1 from jsonb_to_recordset(p_sources) r(knowledge_node_id uuid,title text,publisher text,url text,accessed_at date)
  left join public.knowledge_nodes n on n.id=r.knowledge_node_id
  where n.id is null or nullif(btrim(r.title),'') is null or nullif(btrim(r.publisher),'') is null or r.url is null or r.url not like 'https://%' or r.accessed_at is null) then raise exception 'Invalid source reference';end if;
 if exists(select 1 from jsonb_to_recordset(p_sources) r(knowledge_node_id uuid,url text) group by r.knowledge_node_id,r.url having count(*)>1) then raise exception 'Duplicate release source';end if;
 insert into public.content_releases_v2(id,manifest_sha256,sources) values(p_release,p_manifest_sha256,p_sources);
 insert into public.interaction_versions_v2
  select p_release,r.* from jsonb_to_recordset(p_versions) as r(interaction_id uuid,knowledge_node_id uuid,interaction_type text,
   base_difficulty numeric,prompt text,public_payload jsonb,solution_payload jsonb,explanation text);
 return p_release;
end $$;
create function public.activate_content_release_v2(p_expected text,p_target text) returns text
language plpgsql security invoker set search_path='' as $$
declare v_active text;
begin
 select release_id into strict v_active from public.content_activation_v2 where singleton for update;
 if v_active not in (p_expected,p_target) then raise exception 'Concurrent activation'; end if;
 lock table public.interactions,public.interaction_solutions,public.knowledge_node_sources in share row exclusive mode;
 if (select count(*) from public.interaction_solutions)<>(select count(*) from public.interactions) then
  raise exception 'Incomplete active solutions';
 end if;
 -- Compare every editorial field, not updated_at, before projection or rollback.
 if exists(select 1 from public.interactions i join public.interaction_solutions s on s.interaction_id=i.id
  left join public.interaction_versions_v2 v on v.interaction_id=i.id and v.release_id=v_active
  where v.interaction_id is null or i.prompt is distinct from v.prompt or i.public_payload is distinct from v.public_payload
   or i.knowledge_node_id is distinct from v.knowledge_node_id or i.interaction_type is distinct from v.interaction_type
   or i.base_difficulty is distinct from v.base_difficulty or s.solution_payload is distinct from v.solution_payload
   or s.explanation is distinct from v.explanation) then raise exception 'Unexpected concurrent editorial change'; end if;
 if (select count(*) from public.interaction_versions_v2 where release_id=p_target)<>(select count(*) from public.interactions)
  or not exists(select 1 from public.content_releases_v2 where id=p_target) then raise exception 'Incomplete target release'; end if;
 if exists(select 1 from public.content_releases_v2 release cross join lateral jsonb_to_recordset(release.sources)
  r(knowledge_node_id uuid,title text,publisher text,url text,accessed_at date)
  join public.knowledge_node_sources s on s.knowledge_node_id=r.knowledge_node_id and s.url=r.url
  where release.id=p_target and (s.title is distinct from r.title or s.publisher is distinct from r.publisher or s.accessed_at is distinct from r.accessed_at)) then
  raise exception 'Concurrent source reference change';end if;
 if v_active=p_target then
  if exists(select 1 from public.content_releases_v2 release cross join lateral jsonb_to_recordset(release.sources)
   r(knowledge_node_id uuid,url text) where release.id=p_target and not exists(select 1 from public.knowledge_node_sources s
    where s.knowledge_node_id=r.knowledge_node_id and s.url=r.url)) then raise exception 'Missing activated source';end if;
  return p_target;
 end if;
 insert into public.knowledge_node_sources(knowledge_node_id,title,publisher,url,accessed_at)
  select r.* from public.content_releases_v2 release cross join lateral jsonb_to_recordset(release.sources)
   r(knowledge_node_id uuid,title text,publisher text,url text,accessed_at date)
  where release.id=p_target and not exists(select 1 from public.knowledge_node_sources s where s.knowledge_node_id=r.knowledge_node_id and s.url=r.url);
 update public.interactions i set prompt=v.prompt,public_payload=v.public_payload
  from public.interaction_versions_v2 v where v.release_id=p_target and v.interaction_id=i.id;
 update public.interaction_solutions s set solution_payload=v.solution_payload,explanation=v.explanation
  from public.interaction_versions_v2 v where v.release_id=p_target and v.interaction_id=s.interaction_id;
 update public.content_activation_v2 set release_id=p_target,
  requires_versioned_writes=requires_versioned_writes or p_target<>'legacy-v1' where singleton;
 return p_target;
end $$;
revoke all on function public.present_question_v2(uuid,uuid),public.stage_content_release_v2(text,text,jsonb,jsonb),public.activate_content_release_v2(text,text) from public,anon,authenticated;
grant execute on function public.present_question_v2(uuid,uuid),public.stage_content_release_v2(text,text,jsonb,jsonb),public.activate_content_release_v2(text,text) to service_role;

-- Duels already snapshot both public and private data. Pin/lock the release
-- before their existing snapshot query, without changing answers or timers.
alter table public.duels add column content_release_id text not null default 'legacy-v1' references public.content_releases_v2(id);
create trigger duel_release_v2 before insert or update on public.duels
 for each row execute function public.pin_content_release_v2();
-- A daily challenge created before the switch must remain playable; people
-- who have not started it get a separate snapshot in the newly active release.
alter table public.daily_challenges_v1 add column content_release_id text not null default 'legacy-v1' references public.content_releases_v2(id);
alter table public.daily_challenges_v1 drop constraint daily_challenges_v1_challenge_date_key;
alter table public.daily_challenges_v1 add constraint daily_challenge_date_release_v2_unique unique(challenge_date,content_release_id);
create trigger daily_challenge_release_v2 before insert or update on public.daily_challenges_v1
 for each row execute function public.pin_content_release_v2();
create or replace function public.ensure_daily_challenge_v1(p_date date) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_release text; v_id uuid; v_domains uuid[]; v_picks jsonb; r record; v_pos integer:=0; v_q uuid;
begin
 select release_id into strict v_release from public.content_activation_v2 where singleton for share;
 perform pg_advisory_xact_lock(hashtextextended('daily-challenge-v1:'||p_date::text,0));
 select id into v_id from public.daily_challenges_v1 where challenge_date=p_date and content_release_id=v_release;
 if v_id is not null then return v_id; end if;
 select array_agg(d.id order by md5(p_date::text||d.id::text),d.id) into v_domains from public.domains d where d.is_active;
 if cardinality(v_domains) is distinct from 7 then raise exception 'Daily challenge requires exactly seven active domains'; end if;
 v_picks:=public.resolve_daily_challenge_selection_v1(p_date,v_domains,1,0,0,0,array[]::uuid[],array[]::uuid[],'[]'::jsonb);
 if v_picks is null then raise exception 'No valid daily challenge assignment'; end if;
 insert into public.daily_challenges_v1(challenge_date) values(p_date) returning id into v_id;
 for r in
  select i.*,s.solution_payload,s.explanation,d.name domain_name
  from jsonb_array_elements(v_picks) with ordinality pick(item,ord)
  join public.interactions i on i.id=(pick.item->>'interactionId')::uuid
  join public.knowledge_nodes n on n.id=i.knowledge_node_id join public.chapters ch on ch.id=n.chapter_id
  join public.themes t on t.id=ch.theme_id join public.domains d on d.id=t.domain_id
  join public.interaction_solutions s on s.interaction_id=i.id order by pick.ord
 loop
  v_pos:=v_pos+1;
  insert into public.daily_challenge_questions_v1(challenge_id,position,domain,knowledge_node_id,interaction_id,interaction_type,prompt_snapshot,public_payload_snapshot)
   values(v_id,v_pos,r.domain_name,r.knowledge_node_id,r.id,r.interaction_type,r.prompt,
    case when r.interaction_type='qcm' then jsonb_build_object('options',(select jsonb_agg(jsonb_build_object('id',o->>'id','label',o->>'label') order by ord)
     from jsonb_array_elements(r.public_payload->'options') with ordinality a(o,ord))) else '{}'::jsonb end) returning id into v_q;
  insert into public.daily_challenge_question_solutions_v1 values(v_q,r.solution_payload,r.explanation);
 end loop;
 if v_pos<>7 then raise exception 'Incomplete daily snapshot'; end if;
 return v_id;
end $$;
create or replace function public.start_daily_challenge_v1(p_actor_id uuid,p_date date) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_ch uuid; v_run uuid; v_status text;
begin
 perform pg_advisory_xact_lock(hashtextextended('daily-run-v2:'||p_actor_id::text||':'||p_date::text,0));
 select r.id,r.status into v_run,v_status from public.daily_challenge_runs_v1 r
  join public.daily_challenges_v1 c on c.id=r.challenge_id where r.user_id=p_actor_id and c.challenge_date=p_date;
 if v_run is null then
  v_ch:=public.ensure_daily_challenge_v1(p_date);
  insert into public.daily_challenge_runs_v1(challenge_id,user_id,status) values(v_ch,p_actor_id,'active') returning id,status into v_run,v_status;
 end if;
 return jsonb_build_object('runId',v_run,'status',v_status);
end $$;
create or replace function public.get_daily_challenge_state_v1(p_actor_id uuid,p_date date) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare v_run public.daily_challenge_runs_v1%rowtype; v_count integer; v_q jsonb; v_streak integer:=0; v_day date;
begin
 v_day:=case when exists(select 1 from public.daily_challenge_runs_v1 r join public.daily_challenges_v1 c on c.id=r.challenge_id
  where r.user_id=p_actor_id and r.status='completed' and c.challenge_date=p_date) then p_date else p_date-1 end;
 while exists(select 1 from public.daily_challenge_runs_v1 r join public.daily_challenges_v1 c on c.id=r.challenge_id
  where r.user_id=p_actor_id and r.status='completed' and c.challenge_date=v_day) loop v_streak:=v_streak+1;v_day:=v_day-1;end loop;
 select r.* into v_run from public.daily_challenge_runs_v1 r join public.daily_challenges_v1 c on c.id=r.challenge_id
  where r.user_id=p_actor_id and c.challenge_date=p_date;
 if not found then return jsonb_build_object('status','available','streak',v_streak);end if;
 select count(*) into v_count from public.daily_challenge_answers_v1 where run_id=v_run.id;
 if v_run.status='active' then
  select jsonb_build_object('questionId',id,'position',position,'domain',domain,'interactionType',interaction_type,'prompt',prompt_snapshot,'publicPayload',public_payload_snapshot)
   into v_q from public.daily_challenge_questions_v1 where challenge_id=v_run.challenge_id and position=v_count+1;
 end if;
 return jsonb_build_object('status',v_run.status,'runId',v_run.id,'answeredCount',v_count,'question',v_q,'streak',v_streak);
end $$;
commit;
