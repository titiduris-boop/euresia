-- EURÉSIA V4.10.6. DISPOSABLE LOCAL POSTGRESQL ONLY.
-- Two distinct transactions are mandatory across human interaction:
-- (1) server-prepared presentation; (2) answer + canonical event + evidence link.
-- Never deploy to Supabase. Not a cryptographic browser-display attestation.
BEGIN;

CREATE TABLE euresia_v496_lab.answer_evidence_links_v4106 (
 attempt_id uuid PRIMARY KEY REFERENCES euresia_v496_lab.canonical_attempts_v4102(attempt_id),
 presentation_id uuid NOT NULL UNIQUE REFERENCES euresia_v496_lab.presentations_v4104(presentation_id),
 user_id uuid NOT NULL,
 run_id uuid NOT NULL,
 step_id uuid NOT NULL,
 release_id text NOT NULL,
 presentation_hash text NOT NULL CHECK(presentation_hash ~ '^sha256:[0-9a-f]{64}$'),
 payload_hash text NOT NULL CHECK(payload_hash ~ '^sha256:[0-9a-f]{64}$'),
 linked_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(run_id,step_id),
 FOREIGN KEY(run_id,user_id) REFERENCES euresia_v496_lab.runs(run_id,user_id)
);
ALTER TABLE euresia_v496_lab.answer_evidence_links_v4106 ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER v4106_links_immutable BEFORE UPDATE OR DELETE
 ON euresia_v496_lab.answer_evidence_links_v4106
 FOR EACH ROW EXECUTE FUNCTION euresia_v496_lab.reject_change();

-- Call from trusted lab operator only. The map (run,step,question version)
-- MUST already have been populated from server-side mission_steps, NOT the browser.
CREATE FUNCTION euresia_v496_lab.issue_next_presentation_v4106(
 p_user uuid,p_run uuid,p_step uuid,p_presentation uuid
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_run euresia_v496_lab.runs%ROWTYPE;
        v_existing euresia_v496_lab.presentations_v4104%ROWTYPE;
        v_count integer; v_receipt jsonb;
BEGIN
 IF p_user IS NULL OR p_run IS NULL OR p_step IS NULL OR p_presentation IS NULL THEN
   RAISE EXCEPTION 'Missing presentation context' USING ERRCODE='P0001'; END IF;
 -- Match canonical global lock order and serialize across retrying tabs.
 PERFORM 1 FROM euresia_v496_lab.players WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown actor' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_run FROM euresia_v496_lab.runs WHERE run_id=p_run FOR UPDATE;
 IF NOT FOUND OR v_run.user_id IS DISTINCT FROM p_user THEN
   RAISE EXCEPTION 'Run unavailable or foreign' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_existing FROM euresia_v496_lab.presentations_v4104
  WHERE run_id=p_run AND step_id=p_step;
 IF FOUND THEN
   IF v_existing.user_id IS DISTINCT FROM p_user OR
      v_existing.presentation_id IS DISTINCT FROM p_presentation OR
      v_existing.release_id IS DISTINCT FROM v_run.content_release_id OR
      v_existing.presentation_hash IS DISTINCT FROM
      ('sha256:'||encode(sha256(convert_to(v_existing.public_render::text,'UTF8')),'hex')) THEN
       RAISE EXCEPTION 'Presentation retry differs from immutable receipt' USING ERRCODE='P0001';
   END IF;
   -- Permits repeat reads of a previously-issued presentation after completion
   -- without issuing a new one, even if this run is already completed.
   RETURN jsonb_build_object('duplicate',true,'presentationId',v_existing.presentation_id,
     'hash',v_existing.presentation_hash,'publicRender',v_existing.public_render,
     'serverPrepared',true,'browserDisplayAttested',false,
     'provenance','sandbox_only','protocol','v4106-linked');
 END IF;
 IF v_run.status <> 'in_progress' THEN
   RAISE EXCEPTION 'Completed run cannot issue a new presentation' USING ERRCODE='P0001';
 END IF;
 SELECT count(*) INTO v_count FROM euresia_v496_lab.events
  WHERE run_id=p_run AND kind='mission_answer';
 IF v_count >= cardinality(v_run.expected_steps) OR
    v_run.expected_steps[v_count+1] IS DISTINCT FROM p_step THEN
    RAISE EXCEPTION 'Future, past or non-canonical presentation step' USING ERRCODE='P0001';
 END IF;
 v_receipt:=euresia_v496_lab.issue_presentation_v4104(p_user,p_run,p_step,p_presentation);
 RETURN v_receipt || jsonb_build_object('protocol','v4106-linked');
END $fn$;

-- This call runs inside ONE PostgreSQL transaction: append_answer + BEFORE
-- snapshot + canonical insert + evidence-link insert. Any error rolls all back.
CREATE FUNCTION euresia_v496_lab.submit_linked_answer_v4106(
 p_user uuid,p_run uuid,p_attempt uuid,p_step uuid,p_presentation uuid,p_payload_hash text
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_run euresia_v496_lab.runs%ROWTYPE;
        v_p euresia_v496_lab.presentations_v4104%ROWTYPE;
        v_map euresia_v496_lab.run_question_map_v4104%ROWTYPE;
        v_existing euresia_v496_lab.answer_evidence_links_v4106%ROWTYPE;
        v_receipt jsonb; v_actual_hash text; v_had_existing boolean;
BEGIN
 IF p_user IS NULL OR p_run IS NULL OR p_attempt IS NULL OR p_step IS NULL OR
    p_presentation IS NULL OR COALESCE(p_payload_hash,'') !~ '^sha256:[0-9a-f]{64}$' THEN
   RAISE EXCEPTION 'Incomplete answer context' USING ERRCODE='P0001'; END IF;
 PERFORM 1 FROM euresia_v496_lab.players WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown actor' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_run FROM euresia_v496_lab.runs WHERE run_id=p_run FOR UPDATE;
 IF NOT FOUND OR v_run.user_id IS DISTINCT FROM p_user THEN
   RAISE EXCEPTION 'Run unavailable or foreign' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_p FROM euresia_v496_lab.presentations_v4104
  WHERE presentation_id=p_presentation;
 IF NOT FOUND OR v_p.run_id IS DISTINCT FROM p_run OR v_p.user_id IS DISTINCT FROM p_user OR
   v_p.step_id IS DISTINCT FROM p_step OR v_p.release_id IS DISTINCT FROM v_run.content_release_id THEN
   RAISE EXCEPTION 'Presentation missing or mismatched' USING ERRCODE='P0001';
 END IF;
 SELECT * INTO v_map FROM euresia_v496_lab.run_question_map_v4104
   WHERE run_id=p_run AND step_id=p_step;
 IF NOT FOUND OR v_map.release_id IS DISTINCT FROM v_p.release_id OR
    v_map.interaction_id IS DISTINCT FROM v_p.interaction_id THEN
    RAISE EXCEPTION 'Presented question differs from trusted step map' USING ERRCODE='P0001';
 END IF;
 v_actual_hash:='sha256:'||encode(sha256(convert_to(v_p.public_render::text,'UTF8')),'hex');
 IF v_p.presentation_hash IS DISTINCT FROM v_actual_hash OR
    v_p.public_render->>'releaseId' IS DISTINCT FROM v_p.release_id OR
    v_p.public_render->>'interactionId' IS DISTINCT FROM v_p.interaction_id::text THEN
    RAISE EXCEPTION 'Presentation snapshot inconsistent' USING ERRCODE='P0001';
 END IF;
 SELECT * INTO v_existing FROM euresia_v496_lab.answer_evidence_links_v4106
    WHERE run_id=p_run AND step_id=p_step;
 v_had_existing:=FOUND;
 IF v_had_existing AND (v_existing.attempt_id IS DISTINCT FROM p_attempt OR
               v_existing.presentation_id IS DISTINCT FROM p_presentation OR
               v_existing.user_id IS DISTINCT FROM p_user OR
               v_existing.release_id IS DISTINCT FROM v_p.release_id OR
               v_existing.presentation_hash IS DISTINCT FROM v_p.presentation_hash OR
               v_existing.payload_hash IS DISTINCT FROM p_payload_hash) THEN
    RAISE EXCEPTION 'Contradictory answer-evidence replay' USING ERRCODE='P0001';
 END IF;

 v_receipt:=euresia_v496_lab.submit_presented_answer_v4104(
  p_user,p_run,p_attempt,p_step,p_presentation,p_payload_hash);
 IF v_had_existing AND (v_receipt->>'duplicate') IS DISTINCT FROM 'true' THEN
   RAISE EXCEPTION 'Linked retry did not return duplicate canonical receipt' USING ERRCODE='P0001';
 END IF;
 IF NOT v_had_existing THEN
   IF (v_receipt->>'duplicate') IS DISTINCT FROM 'false' THEN
     RAISE EXCEPTION 'Refusing retrospective linking of legacy canonical answer' USING ERRCODE='P0001';
   END IF;
   INSERT INTO euresia_v496_lab.answer_evidence_links_v4106 (
     attempt_id,presentation_id,user_id,run_id,step_id,release_id,presentation_hash,payload_hash)
   VALUES(p_attempt,p_presentation,p_user,p_run,p_step,v_p.release_id,v_p.presentation_hash,p_payload_hash);
 END IF;

 RETURN v_receipt || jsonb_build_object(
   'evidenceLinkPersisted',true,'evidenceVersion','v4106-local-linked-v1',
   'serverPrepared',true,'browserDisplayAttested',false,
   'historicallyAttested',false,'scoreComputed',false,
   'calibrated',false,'provenance','sandbox_only');
END $fn$;

-- Observational audit, NOT an attestation of actual browser visibility.
CREATE FUNCTION euresia_v496_lab.audit_linked_run_v4106(p_user uuid,p_run uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_run euresia_v496_lab.runs%ROWTYPE; v_expected integer;
        v_events integer; v_canonical integer; v_links integer;
        v_matches integer; v_before integer; v_after integer; v_complete boolean;
BEGIN
 SELECT * INTO v_run FROM euresia_v496_lab.runs
  WHERE run_id=p_run AND user_id=p_user;
 IF NOT FOUND THEN RAISE EXCEPTION 'Run unavailable or foreign' USING ERRCODE='P0001'; END IF;
 v_expected:=cardinality(v_run.expected_steps);
 SELECT count(*) INTO v_events FROM euresia_v496_lab.events
  WHERE run_id=p_run AND kind='mission_answer';
 SELECT count(*) INTO v_canonical FROM euresia_v496_lab.canonical_attempts_v4102 WHERE run_id=p_run;
 SELECT count(*) INTO v_links FROM euresia_v496_lab.answer_evidence_links_v4106 WHERE run_id=p_run;
 SELECT count(*) INTO v_matches
 FROM euresia_v496_lab.events e
 JOIN euresia_v496_lab.canonical_attempts_v4102 c
   ON c.attempt_id=e.event_id AND c.run_id=e.run_id AND c.step_id=e.step_id
   AND c.user_id=e.user_id AND c.content_release_id=e.content_release_id
   AND c.presentation_hash=e.presentation_hash AND c.payload_hash=e.payload_hash
 JOIN euresia_v496_lab.answer_evidence_links_v4106 l
   ON l.attempt_id=c.attempt_id AND l.run_id=c.run_id AND l.step_id=c.step_id
   AND l.user_id=c.user_id AND l.release_id=c.content_release_id
   AND l.presentation_hash=c.presentation_hash AND l.payload_hash=c.payload_hash
 JOIN euresia_v496_lab.presentations_v4104 p
   ON p.presentation_id=l.presentation_id AND p.user_id=l.user_id
   AND p.run_id=l.run_id AND p.step_id=l.step_id AND p.release_id=l.release_id
   AND p.presentation_hash=l.presentation_hash
 WHERE e.run_id=p_run AND e.kind='mission_answer'
   AND p.presentation_hash=('sha256:'||encode(sha256(convert_to(p.public_render::text,'UTF8')),'hex'));
 SELECT count(*) INTO v_before FROM euresia_v496_lab.snapshots
   WHERE run_id=p_run AND boundary='before';
 SELECT count(*) INTO v_after FROM euresia_v496_lab.snapshots
   WHERE run_id=p_run AND boundary='after';
 v_complete := v_events=v_expected AND v_canonical=v_expected AND
    v_links=v_expected AND v_matches=v_expected AND v_before=1 AND
    (v_run.status='in_progress' AND v_after=0 OR
     v_run.status='completed' AND v_after=1);
 RETURN jsonb_build_object('evidenceLinksComplete',v_complete,
   'expectedSteps',v_expected,'answerEvents',v_events,'canonicalAttempts',v_canonical,
   'immutableLinks',v_links,'matchingChains',v_matches,
   'beforeBoundaries',v_before,'afterBoundaries',v_after,
   'runStatus',v_run.status,'captureOutcome',v_run.capture_outcome,
   'serverPreparedOnly',true,'browserDisplayAttested',false,
   'historicalDeltaAttested',false,'scoreComputed',false,'provenance','sandbox_only');
END $fn$;

CREATE FUNCTION euresia_v496_lab.finish_linked_run_v4106(p_user uuid,p_run uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_audit jsonb; v_result jsonb;
BEGIN
 PERFORM 1 FROM euresia_v496_lab.players WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown actor' USING ERRCODE='P0001'; END IF;
 PERFORM 1 FROM euresia_v496_lab.runs WHERE run_id=p_run AND user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Run unavailable or foreign' USING ERRCODE='P0001'; END IF;
 v_audit:=euresia_v496_lab.audit_linked_run_v4106(p_user,p_run);
 IF (v_audit->>'evidenceLinksComplete') IS DISTINCT FROM 'true' THEN
   RAISE EXCEPTION 'Run contains missing or mismatched evidence links' USING ERRCODE='P0001';
 END IF;
 v_result:=euresia_v496_lab.finish_run(p_user,p_run);
 v_audit:=euresia_v496_lab.audit_linked_run_v4106(p_user,p_run);
 IF (v_audit->>'evidenceLinksComplete') IS DISTINCT FROM 'true' THEN
   RAISE EXCEPTION 'Completed run lost evidence coherence' USING ERRCODE='P0001'; END IF;
 RETURN v_result || jsonb_build_object('evidenceLinkPersisted',true,
   'evidenceVersion','v4106-local-linked-v1','browserDisplayAttested',false,
   'historicalDeltaAttested',false,'scoreComputed',false,'provenance','sandbox_only');
END $fn$;

-- Deny exposed roles by default; lab owner only, no SECURITY DEFINER.
REVOKE ALL ON euresia_v496_lab.answer_evidence_links_v4106 FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA euresia_v496_lab FROM PUBLIC;
DO $roles$
BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
  EXECUTE 'REVOKE ALL ON euresia_v496_lab.answer_evidence_links_v4106 FROM anon';
  EXECUTE 'REVOKE ALL ON ALL FUNCTIONS IN SCHEMA euresia_v496_lab FROM anon';
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
  EXECUTE 'REVOKE ALL ON euresia_v496_lab.answer_evidence_links_v4106 FROM authenticated';
  EXECUTE 'REVOKE ALL ON ALL FUNCTIONS IN SCHEMA euresia_v496_lab FROM authenticated';
 END IF;
END $roles$;
COMMIT;
