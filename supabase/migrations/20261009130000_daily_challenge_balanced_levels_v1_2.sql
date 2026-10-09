begin;
-- Only replace the internal selection entry point. Its existing owner, ACL,
-- SECURITY DEFINER and empty search_path survive CREATE OR REPLACE. The ensure
-- RPC, its per-date lock and early return for existing snapshots are unchanged.
create or replace function public.resolve_daily_challenge_selection_v1(
 p_date date,p_domains uuid[],p_index integer,p_qcm integer,p_true_false integer,p_short_answer integer,
 p_used_nodes uuid[],p_used_interactions uuid[],p_picks jsonb
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v_candidates jsonb; v_states jsonb; v_index integer; v_result jsonb;
begin
 -- This internal entry point is called once by ensure, with an empty assignment.
 -- Recursive V1/V1.1 search is replaced by a complete bounded dynamic program.
 if p_index<>1 or p_qcm<>0 or p_true_false<>0 or p_short_answer<>0 or p_picks<>'[]'::jsonb
  or cardinality(p_domains) is distinct from 7
  or (select count(distinct d) from unnest(p_domains) d)<>7 then return null; end if;
 with recent as (
  select distinct oldq.knowledge_node_id from public.daily_challenge_questions_v1 oldq
  join public.daily_challenges_v1 oldc on oldc.id=oldq.challenge_id
  where oldc.challenge_date between p_date-7 and p_date-1
 ), eligible as (
  select i.id,i.knowledge_node_id,t.domain_id,i.interaction_type,i.base_difficulty::numeric difficulty,
   case when recent.knowledge_node_id is null then 0 else 1 end repeated,
   md5(p_date::text||i.id::text||i.knowledge_node_id::text)||i.id::text tie
  from public.interactions i join public.knowledge_nodes n on n.id=i.knowledge_node_id
  join public.chapters ch on ch.id=n.chapter_id join public.themes t on t.id=ch.theme_id
  join public.interaction_solutions s on s.interaction_id=i.id
  left join recent on recent.knowledge_node_id=i.knowledge_node_id
  where t.domain_id=any(p_domains) and i.validation_status='validated' and n.validation_status='validated'
   and i.interaction_type in ('qcm','true_false','short_answer')
   and not (i.knowledge_node_id=any(p_used_nodes)) and not (i.id=any(p_used_interactions))
    and case i.interaction_type
     when 'qcm' then case when jsonb_typeof(i.public_payload->'options')='array' then
      jsonb_typeof(s.solution_payload->'correct_option_id')='string'
      and exists(select 1 from jsonb_array_elements(i.public_payload->'options') o where o->>'id'=s.solution_payload->>'correct_option_id')
      and not exists(select 1 from jsonb_array_elements(i.public_payload->'options') o where jsonb_typeof(o->'id') is distinct from 'string' or jsonb_typeof(o->'label') is distinct from 'string')
      and (select count(*)=count(distinct o->>'id') from jsonb_array_elements(i.public_payload->'options') o)
      else false end
     when 'true_false' then jsonb_typeof(s.solution_payload->'value')='boolean'
     when 'short_answer' then case when jsonb_typeof(s.solution_payload->'accepted_answers')='array' then
      exists(select 1 from jsonb_array_elements(s.solution_payload->'accepted_answers') a where jsonb_typeof(a)='string' and btrim(a #>> '{}')<>'')
      and not exists(select 1 from jsonb_array_elements(s.solution_payload->'accepted_answers') a where jsonb_typeof(a)<>'string')
      else false end
     else false end

 ), ranked as (
  -- One best representative for each domain/type/target is sufficient: a node
  -- belongs to exactly one domain, so it cannot collide with any later domain.
  -- Fractions are never rounded: equality and distance use exact numeric values.
  select e.*,target.level,case when difficulty=target.level then 0 else 1 end missed,
   abs(difficulty-target.level) distance,
   row_number() over(partition by domain_id,interaction_type,target.level
    order by case when difficulty=target.level then 0 else 1 end,
     abs(difficulty-target.level),repeated,tie collate "C") preference
  from eligible e cross join (values (1),(2),(4),(5)) target(level)
 )
 select coalesce(jsonb_agg(jsonb_build_object('domain',domain_id,'id',id,'type',interaction_type,
  'level',level,'missed',missed,'distance',distance,'repeated',repeated,'tie',tie)),'[]'::jsonb)
 into v_candidates from ranked where preference=1;
 -- At most 7*3*4 = 84 representatives, independent of catalogue size.
 -- Canonical duplicate slots give 4*3*2*2 difficulty count states. Combined
 -- with 5*3*2 type count states, there are at most 1440 states, across all layers.
 v_states:=jsonb_build_object('0:0:0',jsonb_build_object('mask',0,'qcm',0,'tf',0,'sa',0,
  'missed',0,'distance',0,'repeated',0,'tie','','picks','[]'::jsonb));
 for v_index in 1..7 loop
  with transitions as (
   select (st.value->>'mask')::integer | (1<<slot.idx) mask,
    (st.value->>'qcm')::integer+case when c->>'type'='qcm' then 1 else 0 end qcm,
    (st.value->>'tf')::integer+case when c->>'type'='true_false' then 1 else 0 end tf,
    (st.value->>'sa')::integer+case when c->>'type'='short_answer' then 1 else 0 end sa,
    (st.value->>'missed')::integer+(c->>'missed')::integer missed,
    (st.value->>'distance')::numeric+(c->>'distance')::numeric distance,
    (st.value->>'repeated')::integer+(c->>'repeated')::integer repeated,
    (st.value->>'tie')||(c->>'tie') tie,
    (st.value->'picks')||jsonb_build_array(jsonb_build_object('domainId',p_domains[v_index],'interactionId',c->>'id')) picks
   from jsonb_each(v_states) st cross join jsonb_array_elements(v_candidates) candidate(c)
   cross join (values (0,1),(1,1),(2,1),(3,2),(4,2),(5,4),(6,5)) slot(idx,level)
   where c->>'domain'=p_domains[v_index]::text and (c->>'level')::integer=slot.level
    and ((st.value->>'mask')::integer & (1<<slot.idx))=0
    and (slot.idx not in (1,2,4) or ((st.value->>'mask')::integer & (1<<(slot.idx-1)))<>0)
    and ((c->>'type'='qcm' and (st.value->>'qcm')::integer<4)
     or (c->>'type'='true_false' and (st.value->>'tf')::integer<2)
     or (c->>'type'='short_answer' and (st.value->>'sa')::integer<1))
  ), best as (
   select distinct on(mask,qcm,tf) * from transitions
   order by mask,qcm,tf,missed,distance,repeated,tie collate "C"
  )
  select coalesce(jsonb_object_agg(mask::text||':'||qcm::text||':'||tf::text,
   jsonb_build_object('mask',mask,'qcm',qcm,'tf',tf,'sa',sa,'missed',missed,
    'distance',distance,'repeated',repeated,'tie',tie,'picks',picks)),'{}'::jsonb)
  into v_states from best;
  if v_states='{}'::jsonb then return null; end if;
 end loop;
 v_result:=v_states->'127:4:2'->'picks';
 return v_result;
end $$;
commit;
