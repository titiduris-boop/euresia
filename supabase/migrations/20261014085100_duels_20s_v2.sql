-- Duels V2: 20-second server-authoritative deadlines, preserving existing 10-second presentations.
-- Supabase production: first deploy the backward-compatible Next.js client, then apply this migration.
-- No player profile, answer, score, duel snapshot or immutable presentation is rewritten.
begin;

-- Keep both exact durations: previously served questions remain exactly 10s.
alter table public.duel_question_presentations
  drop constraint duel_question_presentations_check;
alter table public.duel_question_presentations
  add constraint duel_question_presentations_check
  check (expires_at = presented_at + interval '10 seconds'
      or expires_at = presented_at + interval '20 seconds');

create or replace function public.guard_duel_presentation_v1() returns trigger language plpgsql security definer set search_path='' as $$
declare d public.duels%rowtype; n integer; t timestamptz;
begin
 select * into d from public.duels where id=new.duel_id for update;
 if d.status is distinct from 'active' or new.user_id not in(d.challenger_id,d.opponent_id) then raise exception 'Active participant required'; end if;
 select count(*) into n from public.duel_answers where duel_id=d.id and user_id=new.user_id;
 if not exists(select 1 from public.duel_questions where id=new.duel_question_id and duel_id=d.id and position=n+1) then raise exception 'Expected next question'; end if;
 t:=clock_timestamp(); new.presented_at:=t; new.expires_at:=t+interval '20 seconds'; return new;
end $$;

create or replace function public.resolve_duel_timeout_v1(p_actor_id uuid,p_duel_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare p public.duel_question_presentations%rowtype; t timestamptz;
begin
 select pr.* into p from public.duel_question_presentations pr
 where pr.duel_id=p_duel_id and pr.user_id=p_actor_id and not exists(select 1 from public.duel_answers a where a.duel_question_id=pr.duel_question_id and a.user_id=p_actor_id);
 t:=clock_timestamp();
 if found and t>=p.expires_at then
 insert into public.duel_answers(duel_id,duel_question_id,user_id,answer_payload,is_correct,response_time_ms,answered_at)
 values(p_duel_id,p.duel_question_id,p_actor_id,'{"timeout":true}',false,least(20000,greatest(0,round(extract(epoch from(p.expires_at-p.presented_at))*1000)))::integer,t);
 if (select count(*) from public.duel_answers where duel_id=p_duel_id)=20 then
 update public.duels set status='completed',completed_at=clock_timestamp() where id=p_duel_id;
 end if;
 end if;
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
 least(greatest(0,floor(extract(epoch from(p.expires_at-p.presented_at))*1000)),greatest(0,floor(extract(epoch from(t-p.presented_at))*1000)))::integer,t);
 if (select count(*) from public.duel_answers where duel_id=d.id)=20 then update public.duels set status='completed',completed_at=clock_timestamp() where id=d.id; end if;
 return jsonb_build_object('recorded',true);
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
 v_question:=jsonb_build_object('questionId',q.id,'position',q.position,'interactionType',q.interaction_type,'prompt',q.prompt_snapshot,'publicPayload',q.public_payload_snapshot,'expiresAt',p.expires_at,'timeLimitSeconds',round(extract(epoch from (p.expires_at-p.presented_at)))::integer);
 end if;
 return jsonb_build_object('duelId',d.id,'opponentUsername',(select username from public.profiles where id=case when p_actor_id=d.challenger_id then d.opponent_id else d.challenger_id end),
 'status',d.status,'answeredCount',n,'nextPosition',case when d.status='active' and n<10 then n+1 end,'question',v_question,'serverNow',clock_timestamp());
end $$;

-- CREATE OR REPLACE preserves existing EXECUTE grants and SECURITY DEFINER scope.
-- The immutable triggers and the V2 catalogue's requires_versioned_writes flag stay enabled.
commit;
