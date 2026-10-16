-- Eurésia V4.9.4 -- AUDIT READ-ONLY. Never writes or migrates data.
-- Run in Supabase SQL Editor if a freshness check is needed.
-- No user IDs, responses, answer payloads or credentials returned.

WITH mission_sources AS (
 SELECT h.source_mission_run_id AS id,
        COUNT(*) AS history_rows,
        COUNT(*) FILTER (WHERE h.rating_scope='global') AS globals,
        COUNT(DISTINCT h.domain_id) FILTER (WHERE h.rating_scope='domain') AS domain_count,
        COUNT(DISTINCT h.model_version) AS model_count
 FROM public.user_rating_history h
 WHERE h.source_mission_run_id IS NOT NULL
 GROUP BY h.source_mission_run_id
)
SELECT COUNT(*) AS mission_sources,
       COALESCE(SUM(history_rows),0) AS post_event_rating_rows,
       COUNT(*) FILTER (WHERE globals=1) AS one_global_record,
       COUNT(*) FILTER (WHERE globals<>1 OR model_count<>1) AS incomplete_or_mixed_source,
       COUNT(*) FILTER (WHERE domain_count=7) AS all_seven_domains_present
FROM mission_sources;

WITH per_run AS (
 SELECT r.id, COUNT(h.id) AS history_rows,
        COUNT(h.id) FILTER (WHERE h.created_at < r.completed_at) AS too_early,
        COUNT(h.id) FILTER (WHERE h.user_id IS DISTINCT FROM r.user_id) AS wrong_owner
 FROM public.mission_runs r
 LEFT JOIN public.user_rating_history h ON h.source_mission_run_id=r.id
 WHERE r.status='completed'
 GROUP BY r.id,r.completed_at,r.user_id
)
SELECT COUNT(*) AS completed_missions,
       COUNT(*) FILTER (WHERE history_rows>0) AS with_post_records,
       COUNT(*) FILTER (WHERE history_rows=0) AS without_post_records,
       COALESCE(SUM(too_early),0) AS records_before_completion,
       COALESCE(SUM(wrong_owner),0) AS cross_user_records
FROM per_run;

SELECT COUNT(*) AS duplicate_scope_source_groups FROM (
  SELECT user_id, source_mission_run_id, rating_scope, domain_id
  FROM public.user_rating_history
  WHERE source_mission_run_id IS NOT NULL
  GROUP BY user_id, source_mission_run_id, rating_scope, domain_id
  HAVING COUNT(*)>1
) duplicated;
