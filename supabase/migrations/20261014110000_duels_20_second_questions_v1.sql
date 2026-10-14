-- Duels: 20 seconds for new presentations; existing 10-second presentations remain valid.
-- Deploy this migration BEFORE the client change. Never extend already-served deadlines.
-- The old constraint continues to accept existing rows and the new limit accepts new rows.
ALTER TABLE public.duel_question_presentations DROP CONSTRAINT duel_question_presentations_check;
ALTER TABLE public.duel_question_presentations ADD CONSTRAINT duel_question_presentations_check
  CHECK (expires_at = presented_at + interval '10 seconds' OR expires_at = presented_at + interval '20 seconds');

CREATE OR REPLACE FUNCTION public.guard_duel_presentation_v1()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d public.duels%rowtype; n integer; t timestamptz;
begin
 select * into d from public.duels where id=new.duel_id for update;
 if d.status is distinct from 'active' or new.user_id not in(d.challenger_id,d.opponent_id) then raise exception 'Active participant required'; end if;
 select count(*) into n from public.duel_answers where duel_id=d.id and user_id=new.user_id;
 if not exists(select 1 from public.duel_questions where id=new.duel_question_id and duel_id=d.id and position=n+1) then raise exception 'Expected next question'; end if;
 t:=clock_timestamp(); new.presented_at:=t; new.expires_at:=t+interval '20 seconds'; return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.resolve_duel_timeout_v1(p_actor_id uuid, p_duel_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p public.duel_question_presentations%rowtype; t timestamptz;
begin
 select pr.* into p from public.duel_question_presentations pr
 where pr.duel_id=p_duel_id and pr.user_id=p_actor_id and not exists(select 1 from public.duel_answers a where a.duel_question_id=pr.duel_question_id and a.user_id=p_actor_id);
 t:=clock_timestamp();
 if found and t>=p.expires_at then
 insert into public.duel_answers(duel_id,duel_question_id,user_id,answer_payload,is_correct,response_time_ms,answered_at)
 values(p_duel_id,p.duel_question_id,p_actor_id,'{"timeout":true}',false,(extract(epoch from (p.expires_at-p.presented_at))*1000)::integer,t);
 if (select count(*) from public.duel_answers where duel_id=p_duel_id)=20 then
 update public.duels set status='completed',completed_at=clock_timestamp() where id=p_duel_id;
 end if;
 end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.submit_duel_answer_v1(p_actor_id uuid, p_duel_id uuid, p_duel_question_id uuid, p_answer_payload jsonb, p_response_time_ms integer, p_is_correct boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 least((extract(epoch from (p.expires_at-p.presented_at))*1000)::integer,greatest(0,floor(extract(epoch from(t-p.presented_at))*1000)))::integer,t);
 if (select count(*) from public.duel_answers where duel_id=d.id)=20 then update public.duels set status='completed',completed_at=clock_timestamp() where id=d.id; end if;
 return jsonb_build_object('recorded',true);
end $function$
;
