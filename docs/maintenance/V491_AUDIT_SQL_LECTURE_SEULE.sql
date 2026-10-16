-- Eurésia V4.9.1 : SELECT agrégés uniquement ; aucune donnée individuelle exportée.
-- Pour ré-auditer après nouvelles sessions, exécuter les SELECT séparément.
-- Ne pas rejouer des tentatives incomplètes comme si contexte et optionCount étaient connus.

SELECT a.interaction_type AS format, a.interaction_difficulty::int AS difficulty,
 COUNT(*)::int AS attempts, COUNT(DISTINCT a.interaction_id)::int AS questions,
 COUNT(*) FILTER (WHERE a.is_correct)::int AS correct
FROM public.attempts a
WHERE a.is_correct IS NOT NULL AND a.interaction_difficulty BETWEEN 1 AND 5
GROUP BY 1,2 ORDER BY 1,2;

SELECT CASE WHEN a.diagnostic_run_id IS NOT NULL THEN 'diagnostic'
            WHEN a.mission_run_id IS NOT NULL THEN 'mission' ELSE 'unknown' END AS phase,
 a.interaction_type AS format, COUNT(*)::int AS attempts,
 COUNT(*) FILTER (WHERE a.is_correct)::int AS correct
FROM public.attempts a WHERE a.is_correct IS NOT NULL
GROUP BY 1,2 ORDER BY 1,2;

WITH ranked AS (
 SELECT user_id, knowledge_node_id, interaction_id,
  ROW_NUMBER() OVER (PARTITION BY user_id,knowledge_node_id ORDER BY created_at,id) AS node_rank,
  ROW_NUMBER() OVER (PARTITION BY user_id,interaction_id ORDER BY created_at,id) AS item_rank
 FROM public.attempts WHERE is_correct IS NOT NULL
)
SELECT COUNT(*)::int AS attempts,
 COUNT(*) FILTER(WHERE node_rank=1)::int AS first_knowledge_observations,
 COUNT(*) FILTER(WHERE node_rank>1)::int AS repeat_knowledge_observations,
 COUNT(*) FILTER(WHERE item_rank>1)::int AS repeat_exact_questions,
 COUNT(DISTINCT user_id)::int AS players
FROM ranked;

SELECT COUNT(*)::int AS attempts,
 COUNT(*) FILTER(WHERE content_release_id IS NULL)::int AS without_content_release_id,
 COUNT(*) FILTER(WHERE presentation_id IS NULL)::int AS without_presentation_id
FROM public.attempts;
