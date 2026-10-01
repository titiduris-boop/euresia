-- Step 22A: independent competition facts. No learning/XP/streak changes.
-- Central capacity setting; change this row for FUTURE groups, no schema redesign.
create table public.league_settings (
  singleton boolean primary key default true check (singleton),
  group_capacity integer not null check (group_capacity > 0)
);
insert into public.league_settings(singleton, group_capacity) values (true, 20);

create table public.league_seasons (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null unique,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (ends_at = starts_at + interval '168 hours'),
  check (starts_at = (date_trunc('week', starts_at at time zone 'UTC') at time zone 'UTC'))
);
create table public.league_groups (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.league_seasons(id),
  tier_level smallint not null check (tier_level between 1 and 5),
  capacity integer not null check (capacity > 0),
  group_index integer not null check (group_index > 0),
  created_at timestamptz not null default now(),
  unique (season_id, tier_level, group_index),
  unique (id, season_id)
);
create table public.league_memberships (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.league_seasons(id),
  group_id uuid not null,
  user_id uuid not null references auth.users(id),
  seat_number integer not null check (seat_number > 0),
  joined_at timestamptz not null default clock_timestamp(),
  foreign key (group_id, season_id) references public.league_groups(id, season_id),
  unique (season_id, user_id),
  unique (group_id, seat_number),
  unique (id, season_id, user_id)
);
create index league_memberships_user_season_idx on public.league_memberships(user_id, season_id);
create table public.league_point_events (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.league_seasons(id),
  membership_id uuid not null,
  user_id uuid not null references auth.users(id),
  learning_session_id uuid not null unique references public.learning_sessions(id),
  source_type text not null default 'express_session' check (source_type = 'express_session'),
  amount integer not null check (amount >= 0),
  scoring_day date not null,
  daily_ordinal integer not null check (daily_ordinal > 0),
  model_version text not null default 'v1' check (model_version = 'v1'),
  created_at timestamptz not null default clock_timestamp(),
  foreign key (membership_id, season_id, user_id) references public.league_memberships(id, season_id, user_id),
  unique (user_id, scoring_day, daily_ordinal),
  check (amount = case daily_ordinal when 1 then 25 when 2 then 10 when 3 then 5 else 0 end)
);
create index league_point_events_membership_idx on public.league_point_events(membership_id);

alter table public.league_settings enable row level security;
alter table public.league_seasons enable row level security;
alter table public.league_groups enable row level security;
alter table public.league_memberships enable row level security;
alter table public.league_point_events enable row level security;
-- No browser policies or direct browser reads, including internal identities.
revoke all on public.league_settings, public.league_seasons, public.league_groups, public.league_memberships, public.league_point_events from public, anon, authenticated, service_role;
grant select on public.league_settings, public.league_seasons, public.league_groups, public.league_memberships, public.league_point_events to service_role;

create function public.reject_league_event_mutation_v1() returns trigger
language plpgsql set search_path = public as $$
begin raise exception 'League point events are immutable'; end $$;
create trigger league_point_events_immutable before update or delete on public.league_point_events
for each row execute function public.reject_league_event_mutation_v1();
revoke all on function public.reject_league_event_mutation_v1() from public, anon, authenticated;

-- Internal ranking: timestamp of the last positive addition (zero never resets it).
create function public.league_group_ranking_v1(p_group_id uuid)
returns table (membership_id uuid, user_id uuid, seat_number integer, league_points bigint, rank bigint, participants bigint)
language sql stable security definer set search_path = public as $$
  with scores as (
    select m.id, m.user_id, m.seat_number, m.joined_at,
      coalesce(sum(e.amount), 0) as points,
      coalesce(max(e.created_at) filter (where e.amount > 0), m.joined_at) as reached_at
    from public.league_memberships m left join public.league_point_events e on e.membership_id = m.id
    where m.group_id = p_group_id group by m.id
  )
  select id, user_id, seat_number, points,
    row_number() over (order by points desc, reached_at, joined_at, id), count(*) over ()
  from scores
$$;
revoke all on function public.league_group_ranking_v1(uuid) from public, anon, authenticated, service_role;

-- Step 22B/C: one transaction, user lock then season/tier allocation lock.
create function public.ensure_express_session_league_points_v1(p_user_id uuid, p_learning_session_id uuid)
returns table (league_points_awarded integer)
language plpgsql security definer set search_path = public as $$
declare
  v_session public.learning_sessions%rowtype;
  v_season public.league_seasons%rowtype;
  v_membership public.league_memberships%rowtype;
  v_previous record;
  v_pending record;
  v_result record;
  v_tier integer := 1;
  v_group uuid;
  v_seat integer;
  v_start timestamptz;
  v_day date;
  v_ordinal integer;
  v_amount integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('league:user:' || p_user_id::text, 0));
  select * into v_session from public.learning_sessions
    where id = p_learning_session_id and user_id = p_user_id;
  if not found or v_session.session_type <> 'express' or v_session.status <> 'completed' or v_session.completed_at is null then
    raise exception 'Owned completed Express session required';
  end if;
  select amount into v_amount from public.league_point_events where learning_session_id = v_session.id;
  if found then return query select v_amount; return; end if;
  v_day := (v_session.completed_at at time zone 'UTC')::date;
  v_start := date_trunc('week', v_session.completed_at at time zone 'UTC') at time zone 'UTC';
  -- Repair earlier completed sessions of this season in chronological order.
  -- A delayed /next must not turn the second completion into the first reward.
  for v_pending in
    select s.id from public.learning_sessions s
    where s.user_id = p_user_id and s.session_type = 'express' and s.status = 'completed'
      and s.completed_at >= v_start
      and (s.completed_at, s.id) < (v_session.completed_at, v_session.id)
      and not exists (select 1 from public.league_point_events e where e.learning_session_id = s.id)
    order by s.completed_at, s.id
  loop
    perform public.ensure_express_session_league_points_v1(p_user_id, v_pending.id);
  end loop;
  insert into public.league_seasons(starts_at, ends_at) values (v_start, v_start + interval '168 hours')
    on conflict (starts_at) do nothing;
  select * into v_season from public.league_seasons where starts_at = v_start;
  select * into v_membership from public.league_memberships where season_id = v_season.id and user_id = p_user_id;
  if not found then
    select m.group_id, g.tier_level into v_previous
      from public.league_memberships m join public.league_groups g on g.id = m.group_id
      join public.league_seasons s on s.id = m.season_id
      where m.user_id = p_user_id and s.ends_at <= v_start order by s.starts_at desc limit 1;
    if found then
      v_tier := v_previous.tier_level;
      select * into v_result from public.league_group_ranking_v1(v_previous.group_id) where user_id = p_user_id;
      if v_result.participants >= 10 then
        if v_result.rank <= 3 then v_tier := least(5, v_tier + 1);
        elsif v_result.rank > v_result.participants - 3 then v_tier := greatest(1, v_tier - 1); end if;
      end if;
    end if;
    perform pg_advisory_xact_lock(hashtextextended('league:allocation:' || v_season.id::text || ':' || v_tier::text, 0));
    select g.id into v_group from public.league_groups g
      where g.season_id = v_season.id and g.tier_level = v_tier
      and (select count(*) from public.league_memberships m where m.group_id = g.id) < g.capacity
      order by g.group_index limit 1;
    if not found then
      insert into public.league_groups(season_id, tier_level, group_index, capacity)
        select v_season.id, v_tier, coalesce(max(group_index), 0) + 1, (select group_capacity from public.league_settings where singleton) from public.league_groups
        where season_id = v_season.id and tier_level = v_tier returning id into v_group;
    end if;
    select coalesce(max(seat_number), 0) + 1 into v_seat from public.league_memberships where group_id = v_group;
    insert into public.league_memberships(season_id, group_id, user_id, seat_number)
      values (v_season.id, v_group, p_user_id, v_seat) returning * into v_membership;
  end if;
  select count(*) + 1 into v_ordinal from public.league_point_events where user_id = p_user_id and scoring_day = v_day;
  v_amount := case v_ordinal when 1 then 25 when 2 then 10 when 3 then 5 else 0 end;
  insert into public.league_point_events(season_id, membership_id, user_id, learning_session_id, amount, scoring_day, daily_ordinal)
    values (v_season.id, v_membership.id, p_user_id, v_session.id, v_amount, v_day, v_ordinal);
  return query select v_amount;
end $$;
revoke all on function public.ensure_express_session_league_points_v1(uuid, uuid) from public, anon, authenticated;
grant execute on function public.ensure_express_session_league_points_v1(uuid, uuid) to service_role;

-- Read-only, no group parameter, no membership created by a page visit.
create function public.get_weekly_league_v1(p_user_id uuid, p_now timestamptz default now())
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_start timestamptz := date_trunc('week', p_now at time zone 'UTC') at time zone 'UTC';
  v_group uuid;
  v_tier integer;
  v_rows jsonb;
begin
  select m.group_id, g.tier_level into v_group, v_tier
    from public.league_memberships m join public.league_groups g on g.id = m.group_id
    join public.league_seasons s on s.id = m.season_id
    where m.user_id = p_user_id and s.starts_at = v_start;
  select coalesce(jsonb_agg(jsonb_build_object(
    'rank', r.rank, 'leaguePoints', r.league_points,
    'userId', r.user_id,
    'displayName', case when nullif(btrim(p.display_name), '') is not null
      and p.display_name !~ '[@[:cntrl:]]'
      and p.display_name !~* '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
      then left(btrim(p.display_name), 80) else 'Joueur ' || lpad(r.seat_number::text, 2, '0') end,
    'isCurrentUser', r.user_id = p_user_id,
    'zone', case when r.participants < 10 then 'maintien' when r.rank <= 3 then 'promotion'
      when r.rank > r.participants - 3 then 'relegation' else 'maintien' end
  ) order by r.rank), '[]'::jsonb) into v_rows from public.league_group_ranking_v1(v_group) r
    left join public.profiles p on p.id = r.user_id;
  return jsonb_build_object('startsAt', v_start, 'endsAt', v_start + interval '168 hours',
    'tierLevel', v_tier, 'participants', jsonb_array_length(v_rows), 'standings', v_rows);
end $$;
revoke all on function public.get_weekly_league_v1(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.get_weekly_league_v1(uuid, timestamptz) to service_role;
