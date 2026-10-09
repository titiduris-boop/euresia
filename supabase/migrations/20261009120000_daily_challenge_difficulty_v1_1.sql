begin;
-- V1.1 changes generation only. Existing challenges return before selection.
create function public.resolve_daily_challenge_selection_difficulty_v1_1(
 p_date date,p_domains uuid[],p_index integer,p_qcm integer,p_true_false integer,p_short_answer integer,
 p_used_nodes uuid[],p_used_interactions uuid[],p_picks jsonb,p_max_difficulty integer
) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_domain uuid; v_type text; c record; v_result jsonb;
begin
 if p_index>cardinality(p_domains) then
  if p_qcm=4 and p_true_false=2 and p_short_answer=1 then return p_picks; end if;
  return null;
 end if;
 v_domain:=p_domains[p_index];
 for v_type in select x from unnest(array['qcm','true_false','short_answer']) x order by md5(p_date::text||v_domain::text||x) loop
  if (v_type='qcm' and p_qcm>=4) or (v_type='true_false' and p_true_false>=2) or (v_type='short_answer' and p_short_answer>=1) then continue; end if;
  for c in
   select i.id,i.knowledge_node_id
   from public.interactions i join public.knowledge_nodes n on n.id=i.knowledge_node_id
   join public.chapters ch on ch.id=n.chapter_id join public.themes t on t.id=ch.theme_id
   join public.interaction_solutions s on s.interaction_id=i.id
   where t.domain_id=v_domain and i.interaction_type=v_type and i.validation_status='validated' and n.validation_status='validated'
    and i.base_difficulty<=p_max_difficulty
    and not (i.knowledge_node_id=any(p_used_nodes)) and not (i.id=any(p_used_interactions))
    and case v_type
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
   order by i.base_difficulty,exists(
     select 1 from public.daily_challenge_questions_v1 oldq join public.daily_challenges_v1 oldc on oldc.id=oldq.challenge_id
     where oldq.knowledge_node_id=i.knowledge_node_id and oldc.challenge_date between p_date-7 and p_date-1
    ),md5(p_date::text||i.id::text||i.knowledge_node_id::text),i.id
   -- A node belongs to one domain. With seven distinct domains, another
   -- candidate of the same type cannot unlock any later domain assignment.
   limit 1
  loop
   v_result:=public.resolve_daily_challenge_selection_difficulty_v1_1(
    p_date,p_domains,p_index+1,
    p_qcm+case when v_type='qcm' then 1 else 0 end,
    p_true_false+case when v_type='true_false' then 1 else 0 end,
    p_short_answer+case when v_type='short_answer' then 1 else 0 end,
    p_used_nodes||c.knowledge_node_id,p_used_interactions||c.id,
    p_picks||jsonb_build_array(jsonb_build_object('domainId',v_domain,'interactionId',c.id)),p_max_difficulty
   );
   if v_result is not null then return v_result; end if;
  end loop;
 end loop;
 return null;
end $$;

create or replace function public.resolve_daily_challenge_selection_v1(
 p_date date,p_domains uuid[],p_index integer,p_qcm integer,p_true_false integer,p_short_answer integer,
 p_used_nodes uuid[],p_used_interactions uuid[],p_picks jsonb
) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_max_difficulty integer; v_result jsonb;
begin
 -- Complete each bounded search before admitting harder interactions. No actor
 -- identifier participates in selection: every player shares the same snapshot.
 for v_max_difficulty in 2..5 loop
  v_result:=public.resolve_daily_challenge_selection_difficulty_v1_1(
   p_date,p_domains,p_index,p_qcm,p_true_false,p_short_answer,
   p_used_nodes,p_used_interactions,p_picks,v_max_difficulty
  );
  if v_result is not null then return v_result; end if;
 end loop;
 return null;
end $$;

create or replace function public.ensure_daily_challenge_v1(p_date date) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_domains uuid[]; v_picks jsonb; r record; v_pos integer:=0; v_q uuid;
begin
 perform pg_advisory_xact_lock(hashtextextended('daily-challenge-v1:'||p_date::text,0));
 select id into v_id from public.daily_challenges_v1 where challenge_date=p_date;
 if v_id is not null then return v_id; end if;
 select array_agg(d.id order by md5(p_date::text||d.id::text),d.id) into v_domains from public.domains d where d.is_active;
 if cardinality(v_domains) is distinct from 7 then raise exception 'Daily challenge requires exactly seven active domains'; end if;
 v_picks:=public.resolve_daily_challenge_selection_v1(p_date,v_domains,1,0,0,0,array[]::uuid[],array[]::uuid[],'[]'::jsonb);
 if v_picks is null then raise exception 'No valid 7-domain interaction assignment with 4 QCM, 2 TRUE_FALSE and 1 SHORT_ANSWER exists for challenge date %',p_date; end if;
 insert into public.daily_challenges_v1(challenge_date) values(p_date) on conflict(challenge_date) do update set challenge_date=excluded.challenge_date returning id into v_id;
 for r in
  select q.*,i.id,i.knowledge_node_id,i.interaction_type,i.prompt,i.public_payload,s.solution_payload,s.explanation,d.name domain_name
  from jsonb_array_elements(v_picks) with ordinality pick(item,ord)
  join public.interactions i on i.id=(pick.item->>'interactionId')::uuid
  join public.knowledge_nodes n on n.id=i.knowledge_node_id join public.chapters ch on ch.id=n.chapter_id
  join public.themes t on t.id=ch.theme_id join public.domains d on d.id=t.domain_id
  join public.interaction_solutions s on s.interaction_id=i.id
  cross join lateral (select (pick.item->>'domainId')::uuid domain_id) q
  where d.id=q.domain_id order by pick.ord
 loop
  v_pos:=v_pos+1;
  insert into public.daily_challenge_questions_v1(challenge_id,position,domain,knowledge_node_id,interaction_id,interaction_type,prompt_snapshot,public_payload_snapshot)
  values(v_id,v_pos,r.domain_name,r.knowledge_node_id,r.id,r.interaction_type,r.prompt,
   case when r.interaction_type='qcm' then jsonb_build_object('options',(select jsonb_agg(jsonb_build_object('id',o->>'id','label',o->>'label') order by ord) from jsonb_array_elements(r.public_payload->'options') with ordinality a(o,ord))) else '{}'::jsonb end) returning id into v_q;
  insert into public.daily_challenge_question_solutions_v1 values(v_q,r.solution_payload,r.explanation);
 end loop;
 if v_pos<>7 then raise exception 'Daily challenge snapshot must contain exactly seven questions'; end if;
 return v_id;
end $$;

-- CREATE OR REPLACE retains the existing owner and ACL of the two V1 RPCs.
-- The new recursive helper is internal, including for the service role.
revoke all on function public.resolve_daily_challenge_selection_difficulty_v1_1(date,uuid[],integer,integer,integer,integer,uuid[],uuid[],jsonb,integer) from public,anon,authenticated,service_role;
commit;
