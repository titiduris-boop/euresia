-- Shared order: Friends advisory pair lock -> friendship row -> duel row.
-- create/respond also take that same pair lock before any duel row lock.
-- submit takes only the duel row lock and never waits for the pair lock.
-- No second advisory lock, and no duel-row -> pair-lock path.
begin;
create or replace function public.remove_friend_v1(p_actor_id uuid,p_username text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_target uuid;
begin
  select id into v_target from public.profiles where lower(username)=lower(btrim(p_username));
  if not found then return 'not_found'; end if;
  if v_target=p_actor_id then return 'self_add'; end if;
  perform public.lock_friend_pair_v1(p_actor_id,v_target);
  delete from public.friendships where user_a_id=least(p_actor_id,v_target) and user_b_id=greatest(p_actor_id,v_target);
  update public.duels set status='cancelled',responded_at=clock_timestamp()
  where least(challenger_id,opponent_id)=least(p_actor_id,v_target)
    and greatest(challenger_id,opponent_id)=greatest(p_actor_id,v_target) and status='pending';
  return 'removed';
end $$;

revoke all on function public.remove_friend_v1(uuid,text) from public,anon,authenticated;
grant execute on function public.remove_friend_v1(uuid,text) to service_role;
-- Repair orphan pending rows present before this additive migration. No history deletion.
update public.duels d set status='cancelled',responded_at=clock_timestamp()
where d.status='pending' and not exists (
 select 1 from public.friendships f
 where f.user_a_id=least(d.challenger_id,d.opponent_id)
 and f.user_b_id=greatest(d.challenger_id,d.opponent_id)
);
commit;
