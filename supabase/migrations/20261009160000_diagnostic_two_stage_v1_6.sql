-- Additive V1.6. No history rewrite, no changes to scoring, RLS or old RPCs.
begin;
alter table public.diagnostic_runs add column if not exists analysis_kind text not null default 'legacy_initial';
alter table public.diagnostic_runs add column if not exists initial_run_id uuid references public.diagnostic_runs(id) on delete restrict;
alter table public.diagnostic_runs add column if not exists result_snapshot jsonb;
alter table public.diagnostic_runs drop constraint if exists diagnostic_runs_target_question_count_check;
alter table public.diagnostic_runs drop constraint if exists diagnostic_runs_v1_6_kind_check;
alter table public.diagnostic_runs add constraint diagnostic_runs_v1_6_kind_check check (
 (analysis_kind='legacy_initial' and target_question_count between 7 and 20 and initial_run_id is null)
 or (analysis_kind='initial' and target_question_count=10 and initial_run_id is null)
 or (analysis_kind='deep' and target_question_count=30 and initial_run_id is not null)
);
alter table public.diagnostic_items drop constraint if exists diagnostic_items_position_check;
alter table public.diagnostic_items add constraint diagnostic_items_position_check check(position between 1 and 30);
create unique index if not exists diagnostic_runs_stage_v1_6_unique on public.diagnostic_runs(user_id,analysis_kind) where analysis_kind in ('initial','deep');

create table if not exists public.knowledge_equivalence_members_v1_6 (
 node_slug text primary key, group_key text not null, known_node_id uuid not null unique
);
-- Mirrors the reviewed knowledge-equivalence-v1.6.1 registry; tested for parity.
insert into public.knowledge_equivalence_members_v1_6 values
 ('mercure-planete-proche-soleil','mercure-orbite-plus-proche-soleil','b1000000-0000-4000-8000-000000000006'),
 ('mercure-planete-plus-proche-soleil','mercure-orbite-plus-proche-soleil','b4e8dfee-616f-4212-adf1-7b188ef55c1e'),
 ('cout-opportunite','cout-opportunite-meilleure-alternative','b1000000-0000-4000-8000-000000000014'),
 ('cout-opportunite-meilleure-alternative','cout-opportunite-meilleure-alternative','8e0c44be-8964-4525-977e-cbdde704dc21'),
 ('assemblee-nationale-motion-censure','assemblee-nationale-motion-censure','b1000000-0000-4000-8000-000000000016'),
 ('motion-censure-assemblee-nationale','assemblee-nationale-motion-censure','7267bb74-8f8f-4604-b424-b877931436be')
on conflict(node_slug) do nothing;
alter table public.knowledge_equivalence_members_v1_6 enable row level security;
revoke all on public.knowledge_equivalence_members_v1_6 from public,anon,authenticated,service_role;

create or replace function public.diagnostic_knowledge_key_v1_6(p_id uuid,p_slug text) returns text
language plpgsql stable security definer set search_path='' as $$
declare v_id text; v_slug text;
begin
 select group_key into v_id from public.knowledge_equivalence_members_v1_6 where known_node_id=p_id;
 select group_key into v_slug from public.knowledge_equivalence_members_v1_6 where node_slug=p_slug;
 if v_id is not null and v_slug is not null and v_id<>v_slug then raise exception 'Conflicting knowledge identity'; end if;
 return case when coalesce(v_id,v_slug) is null then 'node:'||p_id::text else 'group:'||coalesce(v_id,v_slug) end;
end $$;

create or replace function public.ensure_diagnostic_run_v1_6(p_actor_id uuid,p_kind text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.diagnostic_runs%rowtype; v_initial uuid;
begin
 if p_actor_id is null or p_kind not in ('initial','deep') then raise exception 'Invalid analysis'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('diagnostic-v1.6:'||p_actor_id::text,0));
 select * into r from public.diagnostic_runs where user_id=p_actor_id and status='in_progress';
 if found then
  if (p_kind='initial' and r.analysis_kind in ('initial','legacy_initial')) or r.analysis_kind=p_kind then return to_jsonb(r); end if;
  raise exception 'Another analysis is in progress';
 end if;
 select * into r from public.diagnostic_runs where user_id=p_actor_id and
  (analysis_kind=p_kind or (p_kind='initial' and analysis_kind='legacy_initial' and status='completed'))
  order by completed_at desc nulls last,id limit 1;
 if found then return to_jsonb(r); end if;
 if not exists(select 1 from public.user_onboarding_profiles where user_id=p_actor_id and completed_at is not null) then raise exception 'Onboarding required'; end if;
 if p_kind='deep' then
  select id into v_initial from public.diagnostic_runs where user_id=p_actor_id and analysis_kind in ('initial','legacy_initial') and status='completed' order by completed_at,id limit 1;
  if v_initial is null then raise exception 'Initial analysis required'; end if;
 end if;
 insert into public.diagnostic_runs(user_id,analysis_kind,initial_run_id,status,target_question_count,engine_version)
 values(p_actor_id,p_kind,v_initial,'in_progress',case when p_kind='initial' then 10 else 30 end,'v1.6') returning * into r;
 return to_jsonb(r);
end $$;

create or replace function public.persist_diagnostic_plan_v1_6(p_actor_id uuid,p_run_id uuid,p_plan jsonb) returns integer
language plpgsql security definer set search_path='' as $$
declare r public.diagnostic_runs%rowtype; v_count integer;
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('diagnostic-v1.6:'||p_actor_id::text,0));
 select * into r from public.diagnostic_runs where id=p_run_id and user_id=p_actor_id for update;
 if not found or r.status<>'in_progress' or r.analysis_kind not in ('initial','deep') then raise exception 'Analysis not writable'; end if;
 select count(*) into v_count from public.diagnostic_items where diagnostic_run_id=r.id;
 if v_count>0 then return v_count; end if; -- The first atomic plan is canonical.
 if jsonb_typeof(p_plan)<>'array' or jsonb_array_length(p_plan)<>r.target_question_count then raise exception 'Incomplete plan'; end if;
 if (select count(distinct (x->>'position')::integer) from jsonb_array_elements(p_plan) x where (x->>'position')::integer between 1 and r.target_question_count)<>r.target_question_count then raise exception 'Invalid positions'; end if;
 if exists(
  select 1 from jsonb_array_elements(p_plan) x
  left join public.interactions i on i.id=(x->>'interaction_id')::uuid
  left join public.knowledge_nodes n on n.id=i.knowledge_node_id
  left join public.chapters c on c.id=n.chapter_id left join public.themes t on t.id=c.theme_id
  left join public.domains d on d.id=t.domain_id
  left join public.interaction_solutions s on s.interaction_id=i.id
  where i.id is null or i.interaction_type<>'short_answer' or i.validation_status<>'validated' or n.validation_status<>'validated'
   or not coalesce(d.is_active,false) or d.id<>(x->>'domain_id')::uuid or (x->>'domain_id') is null
   or not (case when jsonb_typeof(s.solution_payload->'accepted_answers')='array' then
    jsonb_array_length(s.solution_payload->'accepted_answers')>0 and not exists(select 1 from jsonb_array_elements(s.solution_payload->'accepted_answers') a where jsonb_typeof(a)<>'string' or btrim(a#>>'{}')='') else false end)
 ) then raise exception 'Invalid candidate'; end if;
 if (select count(distinct public.diagnostic_knowledge_key_v1_6(n.id,n.slug)) from jsonb_array_elements(p_plan) x join public.interactions i on i.id=(x->>'interaction_id')::uuid join public.knowledge_nodes n on n.id=i.knowledge_node_id)<>r.target_question_count then raise exception 'Repeated knowledge'; end if;
 if (select count(distinct x->>'domain_id') from jsonb_array_elements(p_plan) x)<>7 then raise exception 'Seven domains required'; end if;
 if exists(
  select 1 from jsonb_array_elements(p_plan) x join public.interactions i on i.id=(x->>'interaction_id')::uuid join public.knowledge_nodes n on n.id=i.knowledge_node_id
  join public.diagnostic_runs old on old.user_id=p_actor_id join public.diagnostic_items item on item.diagnostic_run_id=old.id
  join public.interactions oi on oi.id=item.interaction_id join public.knowledge_nodes onode on onode.id=oi.knowledge_node_id
  where item.interaction_id=i.id or onode.id=n.id or public.diagnostic_knowledge_key_v1_6(onode.id,onode.slug)=public.diagnostic_knowledge_key_v1_6(n.id,n.slug)
 ) then raise exception 'Previously reserved knowledge'; end if;
 insert into public.diagnostic_items(diagnostic_run_id,position,interaction_id,domain_id,target_difficulty,selection_reason,status)
 select r.id,(x->>'position')::integer,(x->>'interaction_id')::uuid,(x->>'domain_id')::uuid,(x->>'target_difficulty')::numeric,x->>'selection_reason','pending' from jsonb_array_elements(p_plan) x order by (x->>'position')::integer;
 return r.target_question_count;
end $$;

create or replace function public.complete_diagnostic_run_v1_6(p_actor_id uuid,p_run_id uuid) returns timestamptz
language plpgsql security definer set search_path='' as $$
declare r public.diagnostic_runs%rowtype; v_snapshot jsonb;
begin
 select * into r from public.diagnostic_runs where id=p_run_id and user_id=p_actor_id for update;
 if not found then raise exception 'Analysis not found'; end if;
 if r.status='completed' then return r.completed_at; end if;
 if r.status<>'in_progress' or (select count(*) from public.diagnostic_items where diagnostic_run_id=r.id and status='answered')<>r.target_question_count
  or (select count(*) from public.attempts where diagnostic_run_id=r.id)<>r.target_question_count then raise exception 'Analysis incomplete'; end if;
 -- Immutable source-specific rating facts, not a later mutable profile cache.
 select jsonb_agg(jsonb_build_object('scope',rating_scope,'domainId',domain_id,'rating',rating,'confidence',confidence,'evidenceCount',evidence_count,'estimateStatus',estimate_status) order by rating_scope,domain_id) into v_snapshot
 from public.user_rating_history where user_id=p_actor_id and source_diagnostic_run_id=r.id;
 if v_snapshot is null or not exists(select 1 from public.user_rating_history where user_id=p_actor_id and source_diagnostic_run_id=r.id and rating_scope='global') then raise exception 'Rating history required'; end if;
 update public.diagnostic_runs set status='completed',completed_at=now(),result_snapshot=v_snapshot where id=r.id returning completed_at into r.completed_at;
 return r.completed_at;
end $$;

create or replace function public.guard_diagnostic_run_v1_6() returns trigger language plpgsql set search_path='' as $$
begin
 if new.analysis_kind='deep' and not exists(select 1 from public.diagnostic_runs parent where parent.id=new.initial_run_id and parent.user_id=new.user_id and parent.status='completed' and parent.analysis_kind in ('initial','legacy_initial')) then raise exception 'Invalid initial analysis'; end if;
 if tg_op='INSERT' then return new; end if;
 if new.user_id is distinct from old.user_id or new.analysis_kind is distinct from old.analysis_kind or new.target_question_count<>old.target_question_count or new.initial_run_id is distinct from old.initial_run_id
  or (old.status='completed' and (new.result_snapshot is distinct from old.result_snapshot or new.status<>old.status or new.completed_at is distinct from old.completed_at)) then raise exception 'Immutable analysis facts'; end if;
 return new;
end $$;
drop trigger if exists diagnostic_run_facts_v1_6 on public.diagnostic_runs;
create trigger diagnostic_run_facts_v1_6 before insert or update on public.diagnostic_runs for each row execute function public.guard_diagnostic_run_v1_6();
revoke all on function public.diagnostic_knowledge_key_v1_6(uuid,text),public.guard_diagnostic_run_v1_6(),public.ensure_diagnostic_run_v1_6(uuid,text),public.persist_diagnostic_plan_v1_6(uuid,uuid,jsonb),public.complete_diagnostic_run_v1_6(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.ensure_diagnostic_run_v1_6(uuid,text),public.persist_diagnostic_plan_v1_6(uuid,uuid,jsonb),public.complete_diagnostic_run_v1_6(uuid,uuid) to service_role;
commit;
