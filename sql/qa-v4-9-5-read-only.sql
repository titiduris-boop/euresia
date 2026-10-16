-- EURESIA V4.9.5 - INFORMATIONAL AUDIT ONLY.
-- Read-only queries. No DDL, no row data, no user IDs returned.
-- Do not confuse run lifetime overlap with actual simultaneous answers.

SELECT count(*)::int AS completed_runs
FROM public.mission_runs WHERE status = 'completed';

SELECT count(*)::int AS snapshots_after_missions
FROM public.user_rating_history WHERE source_mission_run_id IS NOT NULL;

WITH runs AS (
 SELECT id,user_id,started_at,completed_at FROM public.mission_runs
), overlap AS (
 SELECT a.user_id FROM runs a JOIN runs b
 ON a.user_id=b.user_id AND a.id<b.id
 AND a.started_at<coalesce(b.completed_at,'infinity'::timestamptz)
 AND b.started_at<coalesce(a.completed_at,'infinity'::timestamptz)
)
SELECT count(*)::int AS overlapping_lifetime_pairs,
 count(DISTINCT user_id)::int AS players_affected FROM overlap;

SELECT count(*)::int AS mission_attempts,
 count(*) FILTER(WHERE content_release_id IS NULL)::int AS missing_release,
 count(*) FILTER(WHERE presentation_id IS NULL)::int AS missing_presentation,
 count(*) FILTER(WHERE mission_step_id IS NULL)::int AS missing_step
FROM public.attempts WHERE mission_run_id IS NOT NULL;

SELECT table_name,column_name,data_type
FROM information_schema.columns
WHERE table_schema='public' AND table_name IN
 ('attempts','mission_runs','user_knowledge_states','user_rating_history')
AND column_name IN
 ('user_id','model_version','content_release_id','presentation_id','source_mission_run_id')
ORDER BY table_name,column_name;
