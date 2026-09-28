alter table public.streak_events
add column timezone text not null
default 'UTC';

alter table public.streak_events
add constraint streak_events_timezone_length_check
check (
  char_length(timezone) >= 1
  and char_length(timezone) <= 100
);

alter table public.streak_events
add constraint streak_events_source_mission_run_unique
unique (source_mission_run_id);