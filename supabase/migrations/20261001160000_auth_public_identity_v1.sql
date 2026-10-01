-- Step 23: additive public identity; no competition fact is changed.
begin;
alter table public.profiles add column username text;
alter table public.profiles add constraint profiles_username_length_v1
  check (username is null or char_length(username) between 3 and 20);
alter table public.profiles add constraint profiles_username_characters_v1
  check (username is null or username ~ '^[A-Za-z0-9_]+$');
alter table public.profiles add constraint profiles_username_reserved_v1
  check (username is null or lower(username) not in
    ('admin','administrator','moderator','mod','support','system','culturepointg','culture_point_g','openai'));
create unique index profiles_username_unique_v1 on public.profiles (lower(username) collate "C") where username is not null;
-- RLS own-row UPDATE alone would allow bypassing the one-time server claim.
-- Preserve historical browser-editable columns, but revoke table-level mutation.
revoke insert, update, delete on public.profiles from public, anon, authenticated;
grant update (display_name, timezone) on public.profiles to authenticated;
grant select on public.profiles to authenticated;

-- Only trusted server code can provide p_user_id, derived from getUser().
create function public.claim_username_v1(p_user_id uuid, p_username text)
returns text language plpgsql security definer set search_path = '' as $$
declare v_username text := btrim(p_username, E' \t\n\r\f' || chr(11)); v_existing text;
begin
  if v_username is null or char_length(v_username) not between 3 and 20
     or v_username !~ '^[A-Za-z0-9_]+$' then return 'invalid'; end if;
  if lower(v_username) in ('admin','administrator','moderator','mod','support','system','culturepointg','culture_point_g','openai') then return 'reserved'; end if;
  select username into v_existing from public.profiles where id = p_user_id for update;
  if not found then return 'profile_missing'; end if;
  if v_existing is not null then
    if lower(v_existing) = lower(v_username) then return 'claimed'; end if;
    return 'already_complete';
  end if;
  begin
    update public.profiles set username = v_username where id = p_user_id;
  exception when unique_violation then return 'taken';
  end;
  return 'claimed';
end $$;
revoke all on function public.claim_username_v1(uuid,text) from public, anon, authenticated;
grant execute on function public.claim_username_v1(uuid,text) to service_role;

create or replace function public.get_weekly_league_v1(p_user_id uuid, p_now timestamptz default now())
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
    'displayName', coalesce(p.username, 'Joueur ' || lpad(r.seat_number::text, 2, '0')),
    'isCurrentUser', r.user_id = p_user_id,
    'zone', case when r.participants < 10 then 'maintien' when r.rank <= 3 then 'promotion'
      when r.rank > r.participants - 3 then 'relegation' else 'maintien' end
  ) order by r.rank), '[]'::jsonb) into v_rows from public.league_group_ranking_v1(v_group) r left join public.profiles p on p.id = r.user_id;
  return jsonb_build_object('startsAt', v_start, 'endsAt', v_start + interval '168 hours',
    'tierLevel', v_tier, 'participants', jsonb_array_length(v_rows), 'standings', v_rows);
end $$;
revoke all on function public.get_weekly_league_v1(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.get_weekly_league_v1(uuid, timestamptz) to service_role;

commit;
