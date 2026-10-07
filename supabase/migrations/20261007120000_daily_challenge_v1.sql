begin;
create table public.daily_challenges_v1 (
 id uuid primary key default gen_random_uuid(), challenge_date date not null unique, created_at timestamptz not null default clock_timestamp()
);
create table public.daily_challenge_questions_v1 (
 id uuid primary key default gen_random_uuid(), challenge_id uuid not null references public.daily_challenges_v1(id) on delete cascade,
 position smallint not null check(position between 1 and 7), domain text not null, knowledge_node_id uuid not null references public.knowledge_nodes(id), interaction_id uuid not null references public.interactions(id),
 interaction_type text not null check(interaction_type in ('qcm','true_false','short_answer')), prompt_snapshot text not null, public_payload_snapshot jsonb not null,
 unique(challenge_id,position), unique(challenge_id,knowledge_node_id), unique(challenge_id,interaction_id), unique(id,challenge_id)
);
create table public.daily_challenge_question_solutions_v1 (
 question_id uuid primary key references public.daily_challenge_questions_v1(id) on delete cascade, solution_snapshot jsonb not null, explanation_snapshot text
);
create table public.daily_challenge_runs_v1 (
 id uuid primary key default gen_random_uuid(), challenge_id uuid not null references public.daily_challenges_v1(id), user_id uuid not null references auth.users(id) on delete cascade,
 status text not null check(status in ('active','completed')), started_at timestamptz not null default clock_timestamp(), completed_at timestamptz, unique(challenge_id,user_id), unique(id,challenge_id)
);
create table public.daily_challenge_answers_v1 (
 id uuid primary key default gen_random_uuid(), run_id uuid not null, challenge_id uuid not null, question_id uuid not null, position smallint not null,
 user_answer jsonb not null check(jsonb_typeof(user_answer)='object'), is_correct boolean not null, answered_at timestamptz not null default clock_timestamp(),
 foreign key(run_id,challenge_id) references public.daily_challenge_runs_v1(id,challenge_id) on delete cascade,
 foreign key(question_id,challenge_id) references public.daily_challenge_questions_v1(id,challenge_id), unique(run_id,question_id), unique(run_id,position)
);
create function public.resolve_daily_challenge_selection_v1(
 p_date date,p_domains uuid[],p_index integer,p_qcm integer,p_true_false integer,p_short_answer integer,
 p_used_nodes uuid[],p_used_interactions uuid[],p_picks jsonb
) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_domain uuid; v_type text; c record; v_result jsonb;
begin
 if p_index>cardinality(p_domains) then
  if p_qcm=3 and p_true_false=2 and p_short_answer=2 then return p_picks; end if;
  return null;
 end if;
 v_domain:=p_domains[p_index];
 for v_type in select x from unnest(array['qcm','true_false','short_answer']) x order by md5(p_date::text||v_domain::text||x) loop
  if (v_type='qcm' and p_qcm>=3) or (v_type='true_false' and p_true_false>=2) or (v_type='short_answer' and p_short_answer>=2) then continue; end if;
  for c in
   select i.id,i.knowledge_node_id
   from public.interactions i join public.knowledge_nodes n on n.id=i.knowledge_node_id
   join public.chapters ch on ch.id=n.chapter_id join public.themes t on t.id=ch.theme_id
   join public.interaction_solutions s on s.interaction_id=i.id
   where t.domain_id=v_domain and i.interaction_type=v_type and i.validation_status='validated' and n.validation_status='validated'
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
   order by exists(
     select 1 from public.daily_challenge_questions_v1 oldq join public.daily_challenges_v1 oldc on oldc.id=oldq.challenge_id
     where oldq.knowledge_node_id=i.knowledge_node_id and oldc.challenge_date between p_date-7 and p_date-1
    ),md5(p_date::text||i.id::text||i.knowledge_node_id::text),i.id
  loop
   v_result:=public.resolve_daily_challenge_selection_v1(
    p_date,p_domains,p_index+1,
    p_qcm+case when v_type='qcm' then 1 else 0 end,
    p_true_false+case when v_type='true_false' then 1 else 0 end,
    p_short_answer+case when v_type='short_answer' then 1 else 0 end,
    p_used_nodes||c.knowledge_node_id,p_used_interactions||c.id,
    p_picks||jsonb_build_array(jsonb_build_object('domainId',v_domain,'interactionId',c.id))
   );
   if v_result is not null then return v_result; end if;
  end loop;
 end loop;
 return null;
end $$;

create function public.ensure_daily_challenge_v1(p_date date) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_domains uuid[]; v_picks jsonb; r record; v_pos integer:=0; v_q uuid;
begin
 perform pg_advisory_xact_lock(hashtextextended('daily-challenge-v1:'||p_date::text,0));
 select id into v_id from public.daily_challenges_v1 where challenge_date=p_date;
 if v_id is not null then return v_id; end if;
 select array_agg(d.id order by md5(p_date::text||d.id::text),d.id) into v_domains from public.domains d where d.is_active;
 if cardinality(v_domains) is distinct from 7 then raise exception 'Daily challenge requires exactly seven active domains'; end if;
 v_picks:=public.resolve_daily_challenge_selection_v1(p_date,v_domains,1,0,0,0,array[]::uuid[],array[]::uuid[],'[]'::jsonb);
 if v_picks is null then raise exception 'No valid 7-domain interaction assignment with 3 QCM, 2 TRUE_FALSE and 2 SHORT_ANSWER exists for challenge date %',p_date; end if;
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

create function public.start_daily_challenge_v1(p_actor_id uuid,p_date date) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_ch uuid; v_run uuid; v_status text;
begin
 v_ch:=public.ensure_daily_challenge_v1(p_date);
 insert into public.daily_challenge_runs_v1(challenge_id,user_id,status) values(v_ch,p_actor_id,'active') on conflict(challenge_id,user_id) do nothing;
 select id,status into v_run,v_status from public.daily_challenge_runs_v1 where challenge_id=v_ch and user_id=p_actor_id;
 return jsonb_build_object('runId',v_run,'status',v_status);
end $$;
create function public.get_daily_challenge_state_v1(p_actor_id uuid,p_date date) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_ch uuid; v_run public.daily_challenge_runs_v1%rowtype; v_count integer; v_q jsonb; v_streak integer:=0; v_day date;
begin
 v_day:=case when exists(select 1 from public.daily_challenge_runs_v1 r join public.daily_challenges_v1 c on c.id=r.challenge_id where r.user_id=p_actor_id and r.status='completed' and c.challenge_date=p_date) then p_date else p_date-1 end;
 while exists(select 1 from public.daily_challenge_runs_v1 r join public.daily_challenges_v1 c on c.id=r.challenge_id where r.user_id=p_actor_id and r.status='completed' and c.challenge_date=v_day) loop v_streak:=v_streak+1; v_day:=v_day-1; end loop;
 select id into v_ch from public.daily_challenges_v1 where challenge_date=p_date;
 if v_ch is null then return jsonb_build_object('status','available','streak',v_streak); end if;
 select * into v_run from public.daily_challenge_runs_v1 where challenge_id=v_ch and user_id=p_actor_id;
 if not found then return jsonb_build_object('status','available','streak',v_streak); end if;
 select count(*) into v_count from public.daily_challenge_answers_v1 where run_id=v_run.id;
 if v_run.status='active' then select jsonb_build_object('questionId',id,'position',position,'domain',domain,'interactionType',interaction_type,'prompt',prompt_snapshot,'publicPayload',public_payload_snapshot) into v_q from public.daily_challenge_questions_v1 where challenge_id=v_ch and position=v_count+1; end if;
 return jsonb_build_object('status',v_run.status,'runId',v_run.id,'answeredCount',v_count,'question',v_q,'streak',v_streak);
end $$;
create function public.get_daily_challenge_answer_context_v1(p_actor_id uuid,p_run_id uuid,p_question_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from public.daily_challenge_runs_v1 where id=p_run_id and user_id=p_actor_id and status='active') then raise exception 'Forbidden'; end if;
 return (select jsonb_build_object('interactionType',q.interaction_type,'solution',s.solution_snapshot) from public.daily_challenge_questions_v1 q join public.daily_challenge_question_solutions_v1 s on s.question_id=q.id where q.id=p_question_id);
end $$;
create function public.submit_daily_challenge_answer_v1(p_actor_id uuid,p_run_id uuid,p_question_id uuid,p_answer jsonb,p_is_correct boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.daily_challenge_runs_v1%rowtype; q public.daily_challenge_questions_v1%rowtype; n integer;
begin
 select * into r from public.daily_challenge_runs_v1 where id=p_run_id for update;
 if not found or r.user_id<>p_actor_id then raise exception 'Forbidden'; end if;
 if exists(select 1 from public.daily_challenge_answers_v1 where run_id=r.id and question_id=p_question_id) then return jsonb_build_object('recorded',true); end if;
 if r.status<>'active' then raise exception 'Run completed'; end if;
 select * into q from public.daily_challenge_questions_v1 where id=p_question_id and challenge_id=r.challenge_id;
 select count(*) into n from public.daily_challenge_answers_v1 where run_id=r.id;
 if q.position<>n+1 then raise exception 'Expected next question'; end if;
 insert into public.daily_challenge_answers_v1(run_id,challenge_id,question_id,position,user_answer,is_correct) values(r.id,r.challenge_id,q.id,q.position,p_answer,p_is_correct);
 if n=6 then update public.daily_challenge_runs_v1 set status='completed',completed_at=clock_timestamp() where id=r.id; end if;
 return jsonb_build_object('recorded',true);
end $$;
create function public.get_daily_challenge_result_v1(p_actor_id uuid,p_run_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r public.daily_challenge_runs_v1%rowtype; out jsonb;
begin
 select * into r from public.daily_challenge_runs_v1 where id=p_run_id and user_id=p_actor_id and status='completed';
 if not found then raise exception 'Not completed'; end if;
 select jsonb_agg(jsonb_build_object('position',q.position,'domain',q.domain,'prompt',q.prompt_snapshot,'publicPayload',q.public_payload_snapshot,'interactionType',q.interaction_type,'correctAnswer',s.solution_snapshot,'explanation',s.explanation_snapshot,'userAnswer',a.user_answer,'isCorrect',a.is_correct) order by q.position) into out from public.daily_challenge_questions_v1 q join public.daily_challenge_question_solutions_v1 s on s.question_id=q.id join public.daily_challenge_answers_v1 a on a.question_id=q.id and a.run_id=r.id where q.challenge_id=r.challenge_id;
 return jsonb_build_object('challengeDate',(select challenge_date from public.daily_challenges_v1 where id=r.challenge_id),'questions',out);
end $$;
create function public.get_daily_challenge_history_v1(p_actor_id uuid,p_before date) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 return coalesce((select jsonb_agg(jsonb_build_object('challengeDate',c.challenge_date,'answers',(select jsonb_agg(a.is_correct order by a.position) from public.daily_challenge_answers_v1 a where a.run_id=r.id)) order by c.challenge_date desc)
 from (select r0.id,r0.challenge_id from public.daily_challenge_runs_v1 r0 where r0.user_id=p_actor_id and r0.status='completed' order by r0.completed_at desc limit 7) r
 join public.daily_challenges_v1 c on c.id=r.challenge_id where c.challenge_date<p_before),'[]'::jsonb);
end $$;
-- Tables are inaccessible to all API roles; all sensitive access uses narrowly scoped RPCs.
alter table public.daily_challenges_v1 enable row level security; alter table public.daily_challenge_questions_v1 enable row level security; alter table public.daily_challenge_question_solutions_v1 enable row level security; alter table public.daily_challenge_runs_v1 enable row level security; alter table public.daily_challenge_answers_v1 enable row level security;
revoke all on public.daily_challenges_v1,public.daily_challenge_questions_v1,public.daily_challenge_question_solutions_v1,public.daily_challenge_runs_v1,public.daily_challenge_answers_v1 from public,anon,authenticated,service_role;
revoke all on function public.ensure_daily_challenge_v1(date),public.start_daily_challenge_v1(uuid,date),public.get_daily_challenge_state_v1(uuid,date),public.get_daily_challenge_answer_context_v1(uuid,uuid,uuid),public.submit_daily_challenge_answer_v1(uuid,uuid,uuid,jsonb,boolean),public.get_daily_challenge_result_v1(uuid,uuid),public.get_daily_challenge_history_v1(uuid,date),public.resolve_daily_challenge_selection_v1(date,uuid[],integer,integer,integer,integer,uuid[],uuid[],jsonb) from public,anon,authenticated,service_role;
grant execute on function public.start_daily_challenge_v1(uuid,date),public.get_daily_challenge_state_v1(uuid,date),public.get_daily_challenge_answer_context_v1(uuid,uuid,uuid),public.submit_daily_challenge_answer_v1(uuid,uuid,uuid,jsonb,boolean),public.get_daily_challenge_result_v1(uuid,uuid),public.get_daily_challenge_history_v1(uuid,date),public.ensure_daily_challenge_v1(date) to service_role;
commit;
