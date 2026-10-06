begin;
create table public.duel_question_presentations (
 duel_id uuid not null references public.duels(id) on delete cascade,
 duel_question_id uuid not null,
 user_id uuid not null references auth.users(id) on delete cascade,
 presented_at timestamptz not null,
 expires_at timestamptz not null,
 primary key(duel_question_id,user_id),
 foreign key(duel_question_id,duel_id) references public.duel_questions(id,duel_id) on delete cascade,
 check(expires_at=presented_at+interval '10 seconds')
);
create index duel_presentations_actor on public.duel_question_presentations(duel_id,user_id);
alter table public.duel_question_presentations enable row level security;
revoke all on public.duel_question_presentations from public,anon,authenticated,service_role;
create trigger duel_presentations_immutable before update or delete on public.duel_question_presentations for each row execute function public.guard_duel_fact_v1();
create function public.guard_duel_presentation_v1() returns trigger language plpgsql security definer set search_path='' as $$
declare d public.duels%rowtype; n integer; t timestamptz;
begin
 select * into d from public.duels where id=new.duel_id for update;
 if d.status is distinct from 'active' or new.user_id not in(d.challenger_id,d.opponent_id) then raise exception 'Active participant required'; end if;
 select count(*) into n from public.duel_answers where duel_id=d.id and user_id=new.user_id;
 if not exists(select 1 from public.duel_questions where id=new.duel_question_id and duel_id=d.id and position=n+1) then raise exception 'Expected next question'; end if;
 t:=clock_timestamp(); new.presented_at:=t; new.expires_at:=t+interval '10 seconds'; return new;
end $$;
create trigger duel_presentation_guard before insert on public.duel_question_presentations for each row execute function public.guard_duel_presentation_v1();
-- Internal helper: caller holds the duel row lock. Only an already served question can expire.
create function public.resolve_duel_timeout_v1(p_actor_id uuid,p_duel_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare p public.duel_question_presentations%rowtype; t timestamptz;
begin
 select pr.* into p from public.duel_question_presentations pr
 where pr.duel_id=p_duel_id and pr.user_id=p_actor_id and not exists(select 1 from public.duel_answers a where a.duel_question_id=pr.duel_question_id and a.user_id=p_actor_id);
 t:=clock_timestamp();
 if found and t>=p.expires_at then
 insert into public.duel_answers(duel_id,duel_question_id,user_id,answer_payload,is_correct,response_time_ms,answered_at)
 values(p_duel_id,p.duel_question_id,p_actor_id,'{"timeout":true}',false,10000,t);
 if (select count(*) from public.duel_answers where duel_id=p_duel_id)=20 then
 update public.duels set status='completed',completed_at=clock_timestamp() where id=p_duel_id;
 end if;
 end if;
end $$;
create or replace function public.get_duel_play_state_v1(p_actor_id uuid,p_duel_id uuid) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare d public.duels%rowtype; n integer; q public.duel_questions%rowtype; p public.duel_question_presentations%rowtype; v_question jsonb;
begin
 select * into d from public.duels where id=p_duel_id for update;
 if not found or p_actor_id is null or p_actor_id not in(d.challenger_id,d.opponent_id) then raise exception 'Forbidden'; end if;
 if d.status='active' then perform public.resolve_duel_timeout_v1(p_actor_id,d.id); end if;
 select * into d from public.duels where id=p_duel_id;
 select count(*) into n from public.duel_answers where duel_id=d.id and user_id=p_actor_id;
 if d.status='active' and n<10 then
 select * into q from public.duel_questions where duel_id=d.id and position=n+1;
 select * into p from public.duel_question_presentations where duel_question_id=q.id and user_id=p_actor_id;
 if not found then
 insert into public.duel_question_presentations(duel_id,duel_question_id,user_id,presented_at,expires_at)
 values(d.id,q.id,p_actor_id,clock_timestamp(),clock_timestamp()) returning * into p;
 end if;
 v_question:=jsonb_build_object('questionId',q.id,'position',q.position,'interactionType',q.interaction_type,'prompt',q.prompt_snapshot,'publicPayload',q.public_payload_snapshot,'expiresAt',p.expires_at);
 end if;
 return jsonb_build_object('duelId',d.id,'opponentUsername',(select username from public.profiles where id=case when p_actor_id=d.challenger_id then d.opponent_id else d.challenger_id end),
 'status',d.status,'answeredCount',n,'nextPosition',case when d.status='active' and n<10 then n+1 end,'question',v_question,'serverNow',clock_timestamp());
end $$;
create or replace function public.submit_duel_answer_v1(p_actor_id uuid,p_duel_id uuid,p_duel_question_id uuid,p_answer_payload jsonb,p_response_time_ms integer,p_is_correct boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare d public.duels%rowtype; p public.duel_question_presentations%rowtype; t timestamptz;
begin
 select * into d from public.duels where id=p_duel_id for update;
 if not found or p_actor_id is null or p_actor_id not in(d.challenger_id,d.opponent_id) then raise exception 'Forbidden'; end if;
 if exists(select 1 from public.duel_answers where duel_question_id=p_duel_question_id and duel_id=d.id and user_id=p_actor_id) then return jsonb_build_object('recorded',true); end if;
 if d.status<>'active' then raise exception 'Duel not active'; end if;
 select * into p from public.duel_question_presentations where duel_question_id=p_duel_question_id and duel_id=d.id and user_id=p_actor_id;
 if not found then raise exception 'Expected presented next question'; end if;
 -- Read the clock after waiting for the lock, never transaction-start now().
 t:=clock_timestamp();
 insert into public.duel_answers(duel_id,duel_question_id,user_id,answer_payload,is_correct,response_time_ms,answered_at)
 values(d.id,p_duel_question_id,p_actor_id,case when t>=p.expires_at then '{"timeout":true}'::jsonb else p_answer_payload end,
 case when t>=p.expires_at then false else p_is_correct end,
 least(10000,greatest(0,floor(extract(epoch from(t-p.presented_at))*1000)))::integer,t);
 if (select count(*) from public.duel_answers where duel_id=d.id)=20 then update public.duels set status='completed',completed_at=clock_timestamp() where id=d.id; end if;
 return jsonb_build_object('recorded',true);
end $$;
create or replace function public.get_duels_overview_v1(p_actor_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from public.profiles where id=p_actor_id) then raise exception 'Identity required'; end if;
 return (select jsonb_build_object(
 'received',coalesce(jsonb_agg(item order by created_at desc) filter(where status='pending' and opponent_id=p_actor_id),'[]'::jsonb),
 'toPlay',coalesce(jsonb_agg(item order by created_at desc) filter(where status='active' and answered<10),'[]'::jsonb),
 'waiting',coalesce(jsonb_agg(item order by created_at desc) filter(where (status='pending' and challenger_id=p_actor_id) or (status='active' and answered=10)),'[]'::jsonb),
 'completed',coalesce(jsonb_agg(item order by created_at desc) filter(where status='completed'),'[]'::jsonb))
 from (select d.*, (select count(*) from public.duel_answers a where a.duel_id=d.id and a.user_id=p_actor_id) answered,
 jsonb_build_object('duelId',d.id,'opponentUsername',p.username,'status',d.status,'answeredCount',(select count(*) from public.duel_answers a where a.duel_id=d.id and a.user_id=p_actor_id),'myScore',case when d.status='completed' then (select count(*) from public.duel_answers a where a.duel_id=d.id and a.user_id=p_actor_id and a.is_correct) end,'theirScore',case when d.status='completed' then (select count(*) from public.duel_answers a where a.duel_id=d.id and a.user_id<>p_actor_id and a.is_correct) end) item
 from public.duels d join public.profiles p on p.id=case when d.challenger_id=p_actor_id then d.opponent_id else d.challenger_id end
 where p_actor_id in(d.challenger_id,d.opponent_id)) rows);
end $$;
create or replace function public.get_duel_result_v1(p_actor_id uuid,p_duel_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare d public.duels%rowtype; a integer; b integer; v_questions jsonb;
begin
 select * into d from public.duels where id=p_duel_id;
 if not found or p_actor_id is null or p_actor_id not in(d.challenger_id,d.opponent_id) then raise exception 'Forbidden'; end if;
 if d.status<>'completed' then raise exception 'Duel not completed'; end if;
 select count(*) filter(where user_id=d.challenger_id and is_correct),count(*) filter(where user_id=d.opponent_id and is_correct) into a,b from public.duel_answers where duel_id=d.id;
 select jsonb_agg(jsonb_build_object('position',q.position,'prompt',q.prompt_snapshot,'publicPayload',q.public_payload_snapshot,'interactionType',q.interaction_type,'correctAnswer',s.solution_payload_snapshot,'explanation',s.explanation_snapshot,'ownAnswer',(select answer_payload from public.duel_answers where duel_question_id=q.id and user_id=p_actor_id)) order by q.position) into v_questions
 from public.duel_questions q join public.duel_question_solutions s on s.duel_question_id=q.id where q.duel_id=d.id;
 return jsonb_build_object('duelId',d.id,'myRole',case when p_actor_id=d.challenger_id then 'challenger' else 'opponent' end,'challengerUsername',(select username from public.profiles where id=d.challenger_id),'opponentUsername',(select username from public.profiles where id=d.opponent_id),'challengerScore',a,'opponentScore',b,'winner',case when a>b then 'challenger' when b>a then 'opponent' else 'draw' end,'questions',v_questions);
end $$;
revoke all on function public.guard_duel_presentation_v1(),public.resolve_duel_timeout_v1(uuid,uuid) from public,anon,authenticated,service_role;
commit;
