-- Add Review as a first-class learning session type.
-- Existing active-session uniqueness is already scoped by (user_id, session_type),
-- so one active Express and one active Review session can coexist.
alter table public.learning_sessions
  drop constraint learning_sessions_session_type_check;

alter table public.learning_sessions
  add constraint learning_sessions_session_type_check
  check (session_type in ('express', 'review'));
