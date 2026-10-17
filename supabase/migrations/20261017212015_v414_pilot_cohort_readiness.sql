-- V4.14 applied 20261017212015: opt-in preview pilot and owner-only aggregate report.
-- Additive: preserves V0.1, XP and old player progression.
BEGIN;
CREATE TABLE public.v414_pilot_invites (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 invited_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
 invited_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'invited' CHECK(status IN('invited','active','withdrawn')),
 consented_at timestamptz,
 changed_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT v414_active_requires_consent CHECK(
  (status='active' AND consented_at IS NOT NULL) OR
  (status<>'active' AND consented_at IS NULL)
 )
);
ALTER TABLE public.v414_pilot_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.v414_pilot_invites FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.v414_pilot_invites TO service_role;

CREATE OR REPLACE FUNCTION public.v414_cohort_report()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
WITH joined AS (
 SELECT e.attempt_id,e.user_id, a.id a_id,a.user_id a_owner,
  a.mission_run_id,a.mission_step_id,a.interaction_id,
  a.v411_presentation_id,a.content_release_id,a.knowledge_node_id,
  a.interaction_type,a.interaction_difficulty,a.is_correct,a.attempt_number,a.created_at,
  p.id p_id,p.user_id p_owner,p.mission_run_id p_run,p.mission_step_id p_step,
  p.interaction_id p_interaction,p.release_id,p.public_content_digest,
  p.proof_version,p.issued_at,p.public_question,
  k.id k_id,ch.id ch_id,th.id th_id,th.domain_id,
  e.event_digest
 FROM public.v411_shadow_attempt_events e
 LEFT JOIN public.attempts a ON a.id=e.attempt_id
 LEFT JOIN public.v411_mission_presentations p ON p.id=e.presentation_id
 LEFT JOIN public.knowledge_nodes k ON k.id=a.knowledge_node_id
 LEFT JOIN public.chapters ch ON ch.id=k.chapter_id
 LEFT JOIN public.themes th ON th.id=ch.theme_id
), checked AS (
 SELECT j.*,
   (j.a_id IS NOT NULL AND j.p_id IS NOT NULL AND j.k_id IS NOT NULL
    AND j.ch_id IS NOT NULL AND j.th_id IS NOT NULL
    AND j.user_id=j.a_owner AND j.user_id=j.p_owner
    AND j.v411_presentation_id=j.p_id
    AND j.mission_run_id=j.p_run AND j.mission_step_id=j.p_step
    AND j.interaction_id=j.p_interaction AND j.content_release_id=j.release_id
    AND j.proof_version='v4107-utf8-length-v1'
    AND j.public_content_digest ~ '^sha256:[0-9a-f]{64}$'
    AND j.issued_at<=j.created_at+interval '1 second'
    AND j.interaction_type=j.public_question->>'interactionType'
    AND j.interaction_difficulty=(j.public_question->>'baseDifficulty')::numeric
    AND j.event_digest=('sha256:'||encode(sha256(convert_to(
     j.a_id::text||':'||j.user_id::text||':'||j.public_content_digest||':'||
     j.is_correct::text||':'||j.attempt_number::text,'UTF8')),'hex'))
   ) IS TRUE AS sound
 FROM joined j
), verified AS (SELECT * FROM checked WHERE sound),
by_domain AS (
 SELECT d.id::text AS id,d.name,d.slug,d.sort_order,
  count(v.attempt_id)::int AS events,
  count(distinct v.user_id)::int AS players,
  count(distinct v.knowledge_node_id)::int AS distinct_knowledge,
  count(v.attempt_id) FILTER (WHERE v.is_correct)::int AS correct
 FROM public.domains d LEFT JOIN verified v ON v.domain_id=d.id
 WHERE d.is_active IS TRUE
 GROUP BY d.id,d.name,d.slug,d.sort_order
), combinations AS (
 SELECT x.interaction_type,y.difficulty,
  count(v.attempt_id)::int AS events,
  count(DISTINCT v.user_id)::int AS players
 FROM (VALUES('qcm'),('true_false'),('short_answer')) AS x(interaction_type)
 CROSS JOIN (VALUES(1),(2),(3),(4),(5)) AS y(difficulty)
 LEFT JOIN verified v ON v.interaction_type=x.interaction_type
  AND v.interaction_difficulty=y.difficulty
 GROUP BY x.interaction_type,y.difficulty
), missing AS (
 SELECT count(*)::int AS missing_events
 FROM public.attempts a
 JOIN public.v411_mission_presentations p
  ON p.mission_run_id=a.mission_run_id AND p.mission_step_id=a.mission_step_id
  AND p.user_id=a.user_id
 LEFT JOIN public.v411_shadow_attempt_events e ON e.attempt_id=a.id
 WHERE e.attempt_id IS NULL
)
SELECT jsonb_build_object(
 'version','v4.14-cohort-readiness-1',
 'generatedAt',now(),
 'eventsTotal',(SELECT count(*) FROM checked),
 'eventsVerified',(SELECT count(*) FROM verified),
 'eventsRejected',(SELECT count(*) FROM checked WHERE NOT sound),
 'participants',(SELECT count(DISTINCT user_id) FROM verified),
 'missions',(SELECT count(DISTINCT mission_run_id) FROM verified),
 'knowledge',(SELECT count(DISTINCT knowledge_node_id) FROM verified),
 'answeredWithoutEvidence',(SELECT missing_events FROM missing),
 'domains',COALESCE((SELECT jsonb_agg(to_jsonb(d) - 'sort_order' ORDER BY d.sort_order) FROM by_domain d),'[]'::jsonb),
 'formatDifficulty',COALESCE((SELECT jsonb_agg(to_jsonb(c) ORDER BY c.interaction_type,c.difficulty) FROM combinations c),'[]'::jsonb),
 'invited',(SELECT count(*) FROM public.v414_pilot_invites WHERE status='invited'),
 'activePilots',(SELECT count(*) FROM public.v414_pilot_invites WHERE status='active'),
 'withdrawn',(SELECT count(*) FROM public.v414_pilot_invites WHERE status='withdrawn')
);
$function$
;

REVOKE ALL ON FUNCTION public.v414_cohort_report() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.v414_cohort_report() TO service_role;
COMMIT;
