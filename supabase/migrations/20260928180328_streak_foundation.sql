-- =========================================================
-- Culture Point G — Streak foundation
-- =========================================================
--
-- streak_events = immutable daily activity facts
-- user_streaks   = derived current state
--
-- One user can receive only ONE streak credit per day.
-- =========================================================


-- ---------------------------------------------------------
-- User timezone
-- ---------------------------------------------------------
--
-- Daily streaks depend on the user's local calendar day.
--
-- We store the IANA timezone on the profile.
-- Example:
-- Europe/Paris
-- America/New_York
-- Asia/Tokyo
--
-- The application server will validate the timezone.
-- ---------------------------------------------------------

alter table public.profiles
add column timezone text not null
default 'UTC';

alter table public.profiles
add constraint profiles_timezone_length_check
check (
  char_length(timezone) >= 1
  and char_length(timezone) <= 100
);


-- ---------------------------------------------------------
-- Immutable streak events
-- ---------------------------------------------------------

create table public.streak_events (
  id uuid primary key
    default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  activity_date date not null,

  source_mission_run_id uuid not null
    references public.mission_runs(id)
    on delete cascade,

  created_at timestamptz not null
    default now(),

  -- Only one streak credit per user per calendar day.
  unique (
    user_id,
    activity_date
  )
);


-- ---------------------------------------------------------
-- Current streak state
-- ---------------------------------------------------------
--
-- This is derived/cache data.
--
-- If the streak algorithm changes later,
-- streak_events can be replayed.
-- ---------------------------------------------------------

create table public.user_streaks (
  user_id uuid primary key
    references auth.users(id)
    on delete cascade,

  current_streak integer not null
    default 0
    check (
      current_streak >= 0
    ),

  longest_streak integer not null
    default 0
    check (
      longest_streak >= 0
    ),

  last_active_date date,

  created_at timestamptz not null
    default now(),

  updated_at timestamptz not null
    default now(),

  check (
    longest_streak >= current_streak
    or current_streak = 0
  )
);


create trigger user_streaks_set_updated_at
before update on public.user_streaks
for each row
execute function public.set_updated_at();


-- ---------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------

create index streak_events_user_date_idx
on public.streak_events (
  user_id,
  activity_date desc
);


-- ---------------------------------------------------------
-- RLS
-- ---------------------------------------------------------

alter table public.streak_events
enable row level security;

alter table public.user_streaks
enable row level security;


create policy "Users can read own streak events"
on public.streak_events
for select
to authenticated
using (
  (select auth.uid()) = user_id
);


create policy "Users can read own streak state"
on public.user_streaks
for select
to authenticated
using (
  (select auth.uid()) = user_id
);


-- ---------------------------------------------------------
-- Browser permissions
-- ---------------------------------------------------------
--
-- Browser can read its streak,
-- but cannot invent activity days or modify its streak.
-- ---------------------------------------------------------

revoke insert, update, delete
on table
  public.streak_events,
  public.user_streaks
from anon, authenticated;


grant select, insert
on table public.streak_events
to service_role;


grant select, insert, update
on table public.user_streaks
to service_role;