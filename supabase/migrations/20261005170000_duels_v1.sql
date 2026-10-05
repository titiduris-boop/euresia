-- Asynchronous, learning-neutral competition. All actors/verdicts are trusted backend inputs.
begin;
create table public.duels (
 id uuid primary key default gen_random_uuid(),
 challenger_id uuid not null references auth.users(id) on delete cascade,
 opponent_id uuid not null references auth.users(id) on delete cascade,
 status text not null check(status in ('pending','active','completed','declined','cancelled')),
 created_at timestamptz not null default clock_timestamp(), responded_at timestamptz,
 started_at timestamptz, completed_at timestamptz,
 check(challenger_id<>opponent_id),
 check((status='pending')=(responded_at is null)),
 check((status in ('active','completed'))=(started_at is not null)),
 check((status='completed')=(completed_at is not null))
);
create unique index duels_open_pair_v1 on public.duels(least(challenger_id,opponent_id),greatest(challenger_id,opponent_id)) where status in ('pending','active');
create index duels_challenger_v1 on public.duels(challenger_id);
create index duels_opponent_v1 on public.duels(opponent_id);
create index duels_status_v1 on public.duels(status);
create index duels_created_v1 on public.duels(created_at);
create table public.duel_questions (
 id uuid primary key default gen_random_uuid(), duel_id uuid not null references public.duels(id) on delete cascade,
 position smallint not null check(position between 1 and 10), interaction_id uuid not null, knowledge_node_id uuid not null,
 interaction_type text not null check(interaction_type in ('qcm','true_false','short_answer')),
 prompt_snapshot text not null, public_payload_snapshot jsonb not null,
 base_difficulty_snapshot numeric(3,1) not null check(base_difficulty_snapshot between 1 and 5),
 created_at timestamptz not null default clock_timestamp(),
 unique(duel_id,position), unique(duel_id,interaction_id), unique(duel_id,knowledge_node_id), unique(id,duel_id)
);
create table public.duel_question_solutions (
 duel_question_id uuid primary key references public.duel_questions(id) on delete cascade,
 solution_payload_snapshot jsonb not null, explanation_snapshot text,
 created_at timestamptz not null default clock_timestamp()
);
create table public.duel_answers (
 id uuid primary key default gen_random_uuid(), duel_id uuid not null references public.duels(id) on delete cascade,
 duel_question_id uuid not null, user_id uuid not null references auth.users(id) on delete cascade,
 answer_payload jsonb not null check(jsonb_typeof(answer_payload)='object'), is_correct boolean not null,
 response_time_ms integer check(response_time_ms>=0), answered_at timestamptz not null default clock_timestamp(),
 foreign key(duel_question_id,duel_id) references public.duel_questions(id,duel_id) on delete cascade,
 unique(duel_question_id,user_id)
);
create index duel_answers_progress_v1 on public.duel_answers(duel_id,user_id);
-- Immutable snapshots/answers; parent deletion is the sole permitted cleanup.
create function public.guard_duel_fact_v1() returns trigger language plpgsql security definer set search_path='' as $$
declare v_duel uuid;
begin
 if TG_OP='UPDATE' then raise exception 'Immutable duel fact'; end if;
 if TG_TABLE_NAME='duel_question_solutions' then
  select duel_id into v_duel from public.duel_questions where id=old.duel_question_id;
 else v_duel:=old.duel_id; end if;
 if exists(select 1 from public.duels where id=v_duel) then raise exception 'Immutable duel fact'; end if;
 return old;
end $$;
create trigger duel_questions_immutable before update or delete on public.duel_questions for each row execute function public.guard_duel_fact_v1();
create trigger duel_solutions_immutable before update or delete on public.duel_question_solutions for each row execute function public.guard_duel_fact_v1();
create trigger duel_answers_immutable before update or delete on public.duel_answers for each row execute function public.guard_duel_fact_v1();
create function public.guard_duel_initial_state_v1() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status<>'pending' then raise exception 'New duel must be pending'; end if;
 return new;
end $$;
create trigger duels_initial_state_guard before insert on public.duels for each row execute function public.guard_duel_initial_state_v1();
create function public.guard_duel_state_v1() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.id<>old.id or new.challenger_id<>old.challenger_id or new.opponent_id<>old.opponent_id or new.created_at<>old.created_at then raise exception 'Immutable duel identity'; end if;
 if not ((old.status='pending' and new.status in ('active','declined','cancelled')) or (old.status='active' and new.status='completed')) then raise exception 'Invalid duel transition'; end if;
 if old.started_at is not null and new.started_at is distinct from old.started_at then raise exception 'Immutable start'; end if;
 if old.responded_at is not null and new.responded_at is distinct from old.responded_at then raise exception 'Immutable response'; end if;
 if new.status='completed' and (
  (select count(*) from public.duel_answers where duel_id=new.id and user_id=new.challenger_id)<>10 or
  (select count(*) from public.duel_answers where duel_id=new.id and user_id=new.opponent_id)<>10
 ) then raise exception 'Completion requires 10+10 answers'; end if;
 return new;
end $$;
create trigger duels_state_guard before update on public.duels for each row execute function public.guard_duel_state_v1();
-- Deferred structural invariant: no partial duel may commit, even outside the creation RPC.
create function public.check_duel_snapshot_v1() returns trigger language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
 if TG_TABLE_NAME='duels' then v_id:=new.id;
 elsif TG_TABLE_NAME='duel_questions' then v_id:=new.duel_id;
 else select duel_id into v_id from public.duel_questions where id=new.duel_question_id; end if;
 if exists(select 1 from public.duels where id=v_id) and (
  (select count(*) from public.duel_questions where duel_id=v_id)<>10 or
  (select count(*) from public.duel_question_solutions s join public.duel_questions q on q.id=s.duel_question_id where q.duel_id=v_id)<>10
 ) then raise exception 'Duel requires exactly 10 public/private snapshots'; end if;
 return null;
end $$;
create constraint trigger duels_snapshot_check after insert on public.duels deferrable initially deferred for each row execute function public.check_duel_snapshot_v1();
create constraint trigger questions_snapshot_check after insert on public.duel_questions deferrable initially deferred for each row execute function public.check_duel_snapshot_v1();
create constraint trigger solutions_snapshot_check after insert on public.duel_question_solutions deferrable initially deferred for each row execute function public.check_duel_snapshot_v1();
create function public.guard_duel_answer_v1() returns trigger language plpgsql security definer set search_path='' as $$
declare d public.duels%rowtype; v_position integer; v_count integer;
begin
 select * into d from public.duels where id=new.duel_id for update;
 if d.status is distinct from 'active' or new.user_id not in(d.challenger_id,d.opponent_id) then raise exception 'Active participant required'; end if;
 select position into v_position from public.duel_questions where id=new.duel_question_id and duel_id=d.id;
 select count(*) into v_count from public.duel_answers where duel_id=d.id and user_id=new.user_id;
 if v_position is distinct from v_count+1 then raise exception 'Expected next question'; end if;
 return new;
end $$;
create trigger duel_answer_guard before insert on public.duel_answers for each row execute function public.guard_duel_answer_v1();

create function public.create_duel_v1(p_actor_id uuid,p_username text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_target uuid; v_id uuid; v_q uuid; r record; v_count integer:=0; v_domains integer:=0;
begin
 if not exists(select 1 from public.profiles where id=p_actor_id and username is not null) then raise exception 'Identity required'; end if;
 select id into v_target from public.profiles where lower(username)=lower(btrim(p_username));
 if v_target is null then raise exception 'Opponent not found'; end if;
 if v_target=p_actor_id then raise exception 'Self duel forbidden'; end if;
 perform public.lock_friend_pair_v1(p_actor_id,v_target);
 if not exists(select 1 from public.friendships where user_a_id=least(p_actor_id,v_target) and user_b_id=greatest(p_actor_id,v_target)) then raise exception 'Friendship required'; end if;
 if exists(select 1 from public.duels where least(challenger_id,opponent_id)=least(p_actor_id,v_target) and greatest(challenger_id,opponent_id)=greatest(p_actor_id,v_target) and status in ('pending','active')) then raise exception 'Open duel exists'; end if;
 insert into public.duels(challenger_id,opponent_id,status) values(p_actor_id,v_target,'pending') returning id into v_id;
 -- One random interaction per node, one guaranteed node per domain, then random extras.
 -- Public payloads are explicitly allowlisted, never copied as an arbitrary JSON object.
 for r in
  with candidates as materialized (
   select distinct on(i.knowledge_node_id) i.*,s.solution_payload,s.explanation,t.domain_id
   from public.interactions i join public.interaction_solutions s on s.interaction_id=i.id
   join public.knowledge_nodes n on n.id=i.knowledge_node_id join public.chapters c on c.id=n.chapter_id
   join public.themes t on t.id=c.theme_id join public.domains d on d.id=t.domain_id
   where i.validation_status='validated' and n.validation_status='validated' and d.is_active
    and case i.interaction_type
     when 'qcm' then case when jsonb_typeof(i.public_payload->'options')='array' then
      jsonb_typeof(s.solution_payload->'correct_option_id')='string'
      and exists(select 1 from jsonb_array_elements(i.public_payload->'options') o where o->>'id'=s.solution_payload->>'correct_option_id')
      and not exists(select 1 from jsonb_array_elements(i.public_payload->'options') o
       where jsonb_typeof(o->'id') is distinct from 'string' or jsonb_typeof(o->'label') is distinct from 'string')
      and (select count(*)=count(distinct o->>'id') from jsonb_array_elements(i.public_payload->'options') o)
      else false end
     when 'true_false' then jsonb_typeof(s.solution_payload->'value')='boolean'
     when 'short_answer' then case when jsonb_typeof(s.solution_payload->'accepted_answers')='array' then
      exists(select 1 from jsonb_array_elements(s.solution_payload->'accepted_answers') a where jsonb_typeof(a)='string' and btrim(a #>> '{}')<>'')
      and not exists(select 1 from jsonb_array_elements(s.solution_payload->'accepted_answers') a where jsonb_typeof(a)<>'string')
      else false end
     else false end
   order by i.knowledge_node_id,random()
  ), ranked as (select *,row_number() over(partition by domain_id order by random()) as domain_rank from candidates),
  picked as (select * from ranked order by (domain_rank=1) desc,random() limit 10)
  select *,count(*) filter(where domain_rank=1) over() as domain_count from picked order by random()
 loop
  v_count:=v_count+1; v_domains:=r.domain_count;
  insert into public.duel_questions(duel_id,position,interaction_id,knowledge_node_id,interaction_type,prompt_snapshot,public_payload_snapshot,base_difficulty_snapshot)
  values(v_id,v_count,r.id,r.knowledge_node_id,r.interaction_type,r.prompt,
   case when r.interaction_type='qcm' then jsonb_build_object('options',
     (select jsonb_agg(jsonb_build_object('id',o->>'id','label',o->>'label') order by ord) from jsonb_array_elements(r.public_payload->'options') with ordinality a(o,ord)))
   else '{}'::jsonb end,r.base_difficulty) returning id into v_q;
  insert into public.duel_question_solutions(duel_question_id,solution_payload_snapshot,explanation_snapshot) values(v_q,r.solution_payload,r.explanation);
 end loop;
 if v_count<>10 or v_domains<>7 then raise exception 'Ten valid nodes across seven domains required'; end if;
 return jsonb_build_object('duelId',v_id,'status','pending');
end $$;

create function public.respond_duel_v1(p_actor_id uuid,p_duel_id uuid,p_action text) returns text
language plpgsql security definer set search_path='' as $$
declare d public.duels%rowtype; v_status text;
begin
 select * into d from public.duels where id=p_duel_id;
 if not found then raise exception 'Duel not found'; end if;
 if (p_action='cancel' and p_actor_id is distinct from d.challenger_id) or (p_action in ('accept','decline') and p_actor_id is distinct from d.opponent_id) or p_action not in ('cancel','accept','decline') then raise exception 'Forbidden'; end if;
 perform public.lock_friend_pair_v1(d.challenger_id,d.opponent_id);
 select * into d from public.duels where id=p_duel_id for update;
 if not found then raise exception 'Duel not found'; end if;
 v_status:=case p_action when 'accept' then 'active' when 'decline' then 'declined' else 'cancelled' end;
 if d.status=v_status then return v_status; end if;
 if d.status<>'pending' then raise exception 'Duel not pending'; end if;
 if p_action='accept' and not exists(select 1 from public.friendships where user_a_id=least(d.challenger_id,d.opponent_id) and user_b_id=greatest(d.challenger_id,d.opponent_id)) then raise exception 'Friendship required'; end if;
 update public.duels set status=v_status,responded_at=clock_timestamp(),started_at=case when p_action='accept' then clock_timestamp() end where id=d.id;
 return v_status;
end $$;
create function public.accept_duel_v1(p_actor_id uuid,p_duel_id uuid) returns text language sql security definer set search_path='' as $$ select public.respond_duel_v1(p_actor_id,p_duel_id,'accept') $$;
create function public.decline_duel_v1(p_actor_id uuid,p_duel_id uuid) returns text language sql security definer set search_path='' as $$ select public.respond_duel_v1(p_actor_id,p_duel_id,'decline') $$;
create function public.cancel_duel_v1(p_actor_id uuid,p_duel_id uuid) returns text language sql security definer set search_path='' as $$ select public.respond_duel_v1(p_actor_id,p_duel_id,'cancel') $$;
-- PRIVATE backend grading context. Never forwarded to a public model.
create function public.get_duel_answer_context_v1(p_actor_id uuid,p_duel_id uuid,p_duel_question_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare d public.duels%rowtype; v_context jsonb;
begin
 select * into d from public.duels where id=p_duel_id;
 if not found or p_actor_id is null or p_actor_id not in(d.challenger_id,d.opponent_id) then raise exception 'Forbidden'; end if;
 if d.status not in ('active','completed') then raise exception 'Duel not active'; end if;
 select jsonb_build_object('interactionType',q.interaction_type,'solution',s.solution_payload_snapshot) into v_context
 from public.duel_questions q join public.duel_question_solutions s on s.duel_question_id=q.id where q.duel_id=d.id and q.id=p_duel_question_id;
 if v_context is null then raise exception 'Question not found'; end if;
 return v_context;
end $$;
-- p_is_correct is produced exclusively by the shared backend TypeScript validator.
create function public.submit_duel_answer_v1(p_actor_id uuid,p_duel_id uuid,p_duel_question_id uuid,p_answer_payload jsonb,p_response_time_ms integer,p_is_correct boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare d public.duels%rowtype; v_count integer;
begin
 select * into d from public.duels where id=p_duel_id for update;
 if not found or p_actor_id is null or p_actor_id not in(d.challenger_id,d.opponent_id) then raise exception 'Forbidden'; end if;
 if exists(select 1 from public.duel_answers where duel_id=d.id and duel_question_id=p_duel_question_id and user_id=p_actor_id) then return jsonb_build_object('recorded',true); end if;
 if d.status<>'active' then raise exception 'Duel not active'; end if;
 insert into public.duel_answers(duel_id,duel_question_id,user_id,answer_payload,response_time_ms,is_correct) values(d.id,p_duel_question_id,p_actor_id,p_answer_payload,p_response_time_ms,p_is_correct);
 select count(*) into v_count from public.duel_answers where duel_id=d.id;
 if v_count=20 then update public.duels set status='completed',completed_at=clock_timestamp() where id=d.id; end if;
 return jsonb_build_object('recorded',true);
end $$;

create function public.get_duel_play_state_v1(p_actor_id uuid,p_duel_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare d public.duels%rowtype; v_count integer; v_question jsonb; v_username text;
begin
 select * into d from public.duels where id=p_duel_id;
 if not found or p_actor_id is null or p_actor_id not in(d.challenger_id,d.opponent_id) then raise exception 'Forbidden'; end if;
 select username into v_username from public.profiles where id=case when p_actor_id=d.challenger_id then d.opponent_id else d.challenger_id end;
 select count(*) into v_count from public.duel_answers where duel_id=d.id and user_id=p_actor_id;
 if d.status='active' and v_count<10 then
  select jsonb_build_object('questionId',id,'position',position,'interactionType',interaction_type,'prompt',prompt_snapshot,'publicPayload',public_payload_snapshot) into v_question
  from public.duel_questions where duel_id=d.id and position=v_count+1;
 end if;
 return jsonb_build_object('duelId',d.id,'opponentUsername',v_username,'status',d.status,'answeredCount',v_count,'nextPosition',case when d.status='active' and v_count<10 then v_count+1 end,'question',v_question);
end $$;
create function public.get_duels_overview_v1(p_actor_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from public.profiles where id=p_actor_id) then raise exception 'Identity required'; end if;
 return (select jsonb_build_object(
 'received',coalesce(jsonb_agg(item order by created_at desc) filter(where status='pending' and opponent_id=p_actor_id),'[]'::jsonb),
 'toPlay',coalesce(jsonb_agg(item order by created_at desc) filter(where status='active' and answered<10),'[]'::jsonb),
 'waiting',coalesce(jsonb_agg(item order by created_at desc) filter(where (status='pending' and challenger_id=p_actor_id) or (status='active' and answered=10)),'[]'::jsonb),
 'completed',coalesce(jsonb_agg(item order by created_at desc) filter(where status='completed'),'[]'::jsonb))
 from (select d.*, (select count(*) from public.duel_answers a where a.duel_id=d.id and a.user_id=p_actor_id) answered,
 jsonb_build_object('duelId',d.id,'opponentUsername',p.username,'status',d.status) item
 from public.duels d join public.profiles p on p.id=case when d.challenger_id=p_actor_id then d.opponent_id else d.challenger_id end
 where p_actor_id in(d.challenger_id,d.opponent_id)) rows);
end $$;
create function public.get_duel_result_v1(p_actor_id uuid,p_duel_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare d public.duels%rowtype; a integer; b integer; v_questions jsonb;
begin
 select * into d from public.duels where id=p_duel_id;
 if not found or p_actor_id is null or p_actor_id not in(d.challenger_id,d.opponent_id) then raise exception 'Forbidden'; end if;
 if d.status<>'completed' then raise exception 'Duel not completed'; end if;
 select count(*) filter(where user_id=d.challenger_id and is_correct),count(*) filter(where user_id=d.opponent_id and is_correct) into a,b from public.duel_answers where duel_id=d.id;
 select jsonb_agg(jsonb_build_object('position',q.position,'prompt',q.prompt_snapshot,'publicPayload',q.public_payload_snapshot,'interactionType',q.interaction_type,'correctAnswer',s.solution_payload_snapshot,'explanation',s.explanation_snapshot) order by q.position) into v_questions
 from public.duel_questions q join public.duel_question_solutions s on s.duel_question_id=q.id where q.duel_id=d.id;
 return jsonb_build_object('duelId',d.id,'challengerUsername',(select username from public.profiles where id=d.challenger_id),'opponentUsername',(select username from public.profiles where id=d.opponent_id),'challengerScore',a,'opponentScore',b,'winner',case when a>b then 'challenger' when b>a then 'opponent' else 'draw' end,'questions',v_questions);
end $$;
alter table public.duels enable row level security;
alter table public.duel_questions enable row level security;
alter table public.duel_question_solutions enable row level security;
alter table public.duel_answers enable row level security;
revoke all on public.duels,public.duel_questions,public.duel_question_solutions,public.duel_answers from public,anon,authenticated,service_role;
-- No direct table rights, even for service_role; all access through scoped RPCs.
do $$ declare r record; begin
 for r in select oid,proname from pg_proc where pronamespace='public'::regnamespace and proname in (
 'guard_duel_fact_v1','guard_duel_initial_state_v1','guard_duel_state_v1','check_duel_snapshot_v1','guard_duel_answer_v1','create_duel_v1','respond_duel_v1','accept_duel_v1','decline_duel_v1','cancel_duel_v1','get_duel_answer_context_v1','submit_duel_answer_v1','get_duel_play_state_v1','get_duels_overview_v1','get_duel_result_v1') loop
 execute format('revoke all on function %s from public,anon,authenticated,service_role',r.oid::regprocedure);
 if r.proname in ('create_duel_v1','accept_duel_v1','decline_duel_v1','cancel_duel_v1','get_duel_answer_context_v1','submit_duel_answer_v1','get_duel_play_state_v1','get_duels_overview_v1','get_duel_result_v1') then execute format('grant execute on function %s to service_role',r.oid::regprocedure); end if;
 end loop;
end $$;
commit;
