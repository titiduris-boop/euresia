-- V1 Diagnostic targets a first estimate with one question per active Domain.
alter table public.diagnostic_runs
  alter column target_question_count set default 7;

alter table public.diagnostic_runs
  drop constraint if exists diagnostic_runs_target_question_count_check;

alter table public.diagnostic_runs
  add constraint diagnostic_runs_target_question_count_check
  check (target_question_count >= 7 and target_question_count <= 20);

-- Shorten only ongoing runs that still have the former longer target.
update public.diagnostic_runs
set target_question_count = 7,
    updated_at = now()
where status = 'in_progress'
  and target_question_count > 7;
