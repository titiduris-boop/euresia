-- Private, server-maintained reward baseline and acknowledgement ledger.
begin;

create table public.player_reward_state_v1 (
  user_id uuid primary key references auth.users(id) on delete cascade,
  completed_express_sessions integer not null default 0 check (completed_express_sessions >= 0),
  total_known integer not null default 0 check (total_known >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  total_xp bigint not null default 0 check (total_xp >= 0),
  best_global_rating numeric,
  completed_duels integer not null default 0 check (completed_duels >= 0),
  won_duels integer not null default 0 check (won_duels >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.player_reward_events_v1 (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('badge_unlock','level_up','streak_record')),
  event_key text not null,
  badge_key text,
  from_value numeric,
  to_value numeric not null,
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  unique (user_id, event_key),
  check ((event_type = 'badge_unlock') = (badge_key is not null))
);
create index player_reward_events_pending_v1 on public.player_reward_events_v1(user_id, created_at) where seen_at is null;

alter table public.player_reward_state_v1 enable row level security;
alter table public.player_reward_events_v1 enable row level security;
revoke all on public.player_reward_state_v1, public.player_reward_events_v1 from anon, authenticated;
grant select, insert, update, delete on public.player_reward_state_v1, public.player_reward_events_v1 to service_role;

-- Profiles created after deployment start at a genuine zero baseline. Existing profiles are
-- populated below from authoritative facts, with no reward event rows created by the backfill.
create function public.initialize_player_reward_state_v1() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.player_reward_state_v1(user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.initialize_player_reward_state_v1() from public, anon, authenticated;
create trigger profiles_initialize_player_reward_state_v1 after insert on public.profiles
for each row execute function public.initialize_player_reward_state_v1();

insert into public.player_reward_state_v1(
  user_id, completed_express_sessions, total_known, longest_streak, total_xp,
  best_global_rating, completed_duels, won_duels
)
select u.id,
  (select count(*)::integer from public.learning_sessions s where s.user_id=u.id and s.session_type='express' and s.status='completed'),
  (select count(*)::integer from public.user_knowledge_states k
    join public.knowledge_nodes n on n.id=k.knowledge_node_id
    join public.chapters c on c.id=n.chapter_id
    join public.themes t on t.id=c.theme_id where k.user_id=u.id),
  coalesce((select st.longest_streak from public.user_streaks st where st.user_id=u.id),0),
  coalesce((select sum(x.amount)::bigint from public.xp_events x where x.user_id=u.id),0),
  (select max(r.rating) from public.user_rating_history r where r.user_id=u.id and r.rating_scope='global'),
  (select count(*)::integer from public.duels d where d.status='completed' and u.id in(d.challenger_id,d.opponent_id)),
  (select count(*)::integer from public.duels d where d.status='completed' and
    ((d.challenger_id=u.id and (select count(*) from public.duel_answers a where a.duel_id=d.id and a.user_id=d.challenger_id and a.is_correct) > (select count(*) from public.duel_answers a where a.duel_id=d.id and a.user_id=d.opponent_id and a.is_correct))
     or (d.opponent_id=u.id and (select count(*) from public.duel_answers a where a.duel_id=d.id and a.user_id=d.opponent_id and a.is_correct) > (select count(*) from public.duel_answers a where a.duel_id=d.id and a.user_id=d.challenger_id and a.is_correct))))
from auth.users u
on conflict (user_id) do nothing;

-- A single RPC performs the ledger insert and monotone state advance in one transaction.
-- Concurrent snapshots may both propose a transition; UNIQUE suppresses duplicate events and
-- GREATEST ensures the durable fact snapshot never regresses.
create function public.advance_player_reward_state_v1(p_user_id uuid, p_facts jsonb, p_events jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.player_reward_events_v1(user_id,event_type,event_key,badge_key,from_value,to_value)
  select p_user_id, e.event_type, e.event_key, e.badge_key, e.from_value, e.to_value
  from jsonb_to_recordset(coalesce(p_events,'[]'::jsonb)) as e(event_type text,event_key text,badge_key text,from_value numeric,to_value numeric)
  where e.event_type in ('badge_unlock','level_up','streak_record') and e.event_key is not null and e.to_value is not null
  on conflict (user_id,event_key) do nothing;

  insert into public.player_reward_state_v1(user_id,completed_express_sessions,total_known,longest_streak,total_xp,best_global_rating,completed_duels,won_duels)
  values (p_user_id,
    greatest(0,coalesce((p_facts->>'completed_express_sessions')::integer,0)),
    greatest(0,coalesce((p_facts->>'total_known')::integer,0)),
    greatest(0,coalesce((p_facts->>'longest_streak')::integer,0)),
    greatest(0,coalesce((p_facts->>'total_xp')::bigint,0)),
    nullif(p_facts->>'best_global_rating','')::numeric,
    greatest(0,coalesce((p_facts->>'completed_duels')::integer,0)),
    greatest(0,coalesce((p_facts->>'won_duels')::integer,0)))
  on conflict (user_id) do update set
    completed_express_sessions=greatest(player_reward_state_v1.completed_express_sessions,excluded.completed_express_sessions),
    total_known=greatest(player_reward_state_v1.total_known,excluded.total_known),
    longest_streak=greatest(player_reward_state_v1.longest_streak,excluded.longest_streak),
    total_xp=greatest(player_reward_state_v1.total_xp,excluded.total_xp),
    best_global_rating=greatest(player_reward_state_v1.best_global_rating,excluded.best_global_rating),
    completed_duels=greatest(player_reward_state_v1.completed_duels,excluded.completed_duels),
    won_duels=greatest(player_reward_state_v1.won_duels,excluded.won_duels),
    updated_at=now();
end;
$$;
revoke all on function public.advance_player_reward_state_v1(uuid,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.advance_player_reward_state_v1(uuid,jsonb,jsonb) to service_role;
commit;
