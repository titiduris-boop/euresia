-- Friends foundation only. Trusted backend supplies the session-derived actor.
begin;
create table public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default clock_timestamp(),
  responded_at timestamptz,
  check (requester_id <> addressee_id),
  check ((status = 'pending') = (responded_at is null))
);
create unique index friend_requests_pending_pair_v1 on public.friend_requests
  (least(requester_id,addressee_id), greatest(requester_id,addressee_id)) where status = 'pending';
create index friend_requests_requester_status_v1 on public.friend_requests(requester_id,status);
create index friend_requests_addressee_status_v1 on public.friend_requests(addressee_id,status);
create table public.friendships (
  user_a_id uuid not null references auth.users(id) on delete cascade,
  user_b_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  primary key (user_a_id,user_b_id),
  check (user_a_id < user_b_id)
);
create index friendships_user_b_v1 on public.friendships(user_b_id);
alter table public.friend_requests enable row level security;
alter table public.friendships enable row level security;
revoke all on public.friend_requests, public.friendships from public, anon, authenticated, service_role;
-- Mutations only through atomic RPC; no direct service-role writes needed.
grant select on public.friend_requests, public.friendships to service_role;

create function public.lock_friend_pair_v1(p_a uuid,p_b uuid) returns void
language sql security definer set search_path = '' as $$
  select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    'friends:v1:' || least(p_a,p_b)::text || ':' || greatest(p_a,p_b)::text,0));
$$;
revoke all on function public.lock_friend_pair_v1(uuid,uuid) from public, anon, authenticated, service_role;

create function public.send_friend_request_v1(p_actor_id uuid,p_username text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_target uuid; v_request public.friend_requests%rowtype;
begin
  if not exists(select 1 from public.profiles where id=p_actor_id and username is not null) then return 'identity_required'; end if;
  select id into v_target from public.profiles where lower(username)=lower(btrim(p_username));
  if not found then return 'not_found'; end if;
  if v_target=p_actor_id then return 'self_add'; end if;
  perform public.lock_friend_pair_v1(p_actor_id,v_target);
  if exists(select 1 from public.friendships where user_a_id=least(p_actor_id,v_target) and user_b_id=greatest(p_actor_id,v_target)) then return 'already_friends'; end if;
  select * into v_request from public.friend_requests where status='pending'
    and least(requester_id,addressee_id)=least(p_actor_id,v_target)
    and greatest(requester_id,addressee_id)=greatest(p_actor_id,v_target);
  if found then
    if v_request.requester_id=p_actor_id then return 'pending_outgoing'; end if;
    return 'incoming_pending';
  end if;
  insert into public.friend_requests(requester_id,addressee_id,status) values(p_actor_id,v_target,'pending');
  return 'sent';
exception when foreign_key_violation then return 'not_found';
end $$;

create function public.accept_friend_request_v1(p_actor_id uuid,p_request_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_request public.friend_requests%rowtype;
begin
  select * into v_request from public.friend_requests where id=p_request_id;
  if not found then return 'not_found'; end if;
  if v_request.addressee_id is distinct from p_actor_id then return 'forbidden'; end if;
  -- All operations take the pair lock BEFORE the row lock, avoiding lock-order inversion.
  perform public.lock_friend_pair_v1(v_request.requester_id,v_request.addressee_id);
  select * into v_request from public.friend_requests where id=p_request_id for update;
  if not found then return 'not_found'; end if;
  if v_request.status='accepted' then return 'accepted'; end if;
  if v_request.status<>'pending' then return 'not_pending'; end if;
  update public.friend_requests set status='accepted',responded_at=clock_timestamp() where id=p_request_id;
  insert into public.friendships(user_a_id,user_b_id)
    values(least(v_request.requester_id,v_request.addressee_id),greatest(v_request.requester_id,v_request.addressee_id)) on conflict do nothing;
  return 'accepted';
end $$;

create function public.decline_friend_request_v1(p_actor_id uuid,p_request_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_request public.friend_requests%rowtype;
begin
  select * into v_request from public.friend_requests where id=p_request_id;
  if not found then return 'not_found'; end if;
  if v_request.addressee_id is distinct from p_actor_id then return 'forbidden'; end if;
  -- All operations take the pair lock BEFORE the row lock, avoiding lock-order inversion.
  perform public.lock_friend_pair_v1(v_request.requester_id,v_request.addressee_id);
  select * into v_request from public.friend_requests where id=p_request_id for update;
  if not found then return 'not_found'; end if;
  if v_request.status='declined' then return 'declined'; end if;
  if v_request.status<>'pending' then return 'not_pending'; end if;
  update public.friend_requests set status='declined',responded_at=clock_timestamp() where id=p_request_id;
  return 'declined';
end $$;

create function public.cancel_friend_request_v1(p_actor_id uuid,p_request_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_request public.friend_requests%rowtype;
begin
  select * into v_request from public.friend_requests where id=p_request_id;
  if not found then return 'not_found'; end if;
  if v_request.requester_id is distinct from p_actor_id then return 'forbidden'; end if;
  -- All operations take the pair lock BEFORE the row lock, avoiding lock-order inversion.
  perform public.lock_friend_pair_v1(v_request.requester_id,v_request.addressee_id);
  select * into v_request from public.friend_requests where id=p_request_id for update;
  if not found then return 'not_found'; end if;
  if v_request.status='cancelled' then return 'cancelled'; end if;
  if v_request.status<>'pending' then return 'not_pending'; end if;
  update public.friend_requests set status='cancelled',responded_at=clock_timestamp() where id=p_request_id;
  return 'cancelled';
end $$;

create function public.remove_friend_v1(p_actor_id uuid,p_username text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_target uuid;
begin
  select id into v_target from public.profiles where lower(username)=lower(btrim(p_username));
  if not found then return 'not_found'; end if;
  if v_target=p_actor_id then return 'self_add'; end if;
  perform public.lock_friend_pair_v1(p_actor_id,v_target);
  delete from public.friendships where user_a_id=least(p_actor_id,v_target) and user_b_id=greatest(p_actor_id,v_target);
  return 'removed';
end $$;

-- Literal substring search: strpos has no wildcard semantics, including underscores.
create function public.search_friend_candidates_v1(p_actor_id uuid,p_query text)
returns table(username text, relation_state text)
language sql stable security definer set search_path = '' as $$
  select p.username, case
    when exists(select 1 from public.friendships f where f.user_a_id=least(p_actor_id,p.id) and f.user_b_id=greatest(p_actor_id,p.id)) then 'friend'
    when exists(select 1 from public.friend_requests r where r.requester_id=p_actor_id and r.addressee_id=p.id and r.status='pending') then 'outgoing_pending'
    when exists(select 1 from public.friend_requests r where r.addressee_id=p_actor_id and r.requester_id=p.id and r.status='pending') then 'incoming_pending'
    else 'none' end
  from public.profiles p where p.id<>p_actor_id and p.username is not null
    and char_length(btrim(p_query)) between 3 and 20
    and strpos(lower(p.username),lower(btrim(p_query)))>0
  order by lower(p.username) collate "C",p.username limit 10;
$$;
create function public.get_friends_overview_v1(p_actor_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
 select jsonb_build_object(
   'received',coalesce((select jsonb_agg(jsonb_build_object('requestId',r.id,'username',p.username) order by r.created_at,r.id)
      from public.friend_requests r join public.profiles p on p.id=r.requester_id
      where r.addressee_id=p_actor_id and r.status='pending' and p.username is not null),'[]'::jsonb),
   'sent',coalesce((select jsonb_agg(jsonb_build_object('requestId',r.id,'username',p.username) order by r.created_at,r.id)
      from public.friend_requests r join public.profiles p on p.id=r.addressee_id
      where r.requester_id=p_actor_id and r.status='pending' and p.username is not null),'[]'::jsonb),
   'friends',coalesce((select jsonb_agg(jsonb_build_object('username',p.username) order by lower(p.username) collate "C")
      from public.friendships f join public.profiles p on p.id=case when f.user_a_id=p_actor_id then f.user_b_id else f.user_a_id end
      where p_actor_id in (f.user_a_id,f.user_b_id) and p.username is not null),'[]'::jsonb));
$$;
revoke all on function public.send_friend_request_v1(uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.send_friend_request_v1(uuid,text) to service_role;
revoke all on function public.accept_friend_request_v1(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.accept_friend_request_v1(uuid,uuid) to service_role;
revoke all on function public.decline_friend_request_v1(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.decline_friend_request_v1(uuid,uuid) to service_role;
revoke all on function public.cancel_friend_request_v1(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.cancel_friend_request_v1(uuid,uuid) to service_role;
revoke all on function public.remove_friend_v1(uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.remove_friend_v1(uuid,text) to service_role;
revoke all on function public.search_friend_candidates_v1(uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.search_friend_candidates_v1(uuid,text) to service_role;
revoke all on function public.get_friends_overview_v1(uuid) from public, anon, authenticated, service_role;
grant execute on function public.get_friends_overview_v1(uuid) to service_role;
commit;
