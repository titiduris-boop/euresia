-- V4.10.9: fully local PostgreSQL bridge from immutable public proof to canonical answer.
-- DISPOSABLE SANDBOX ONLY. Never run on production Supabase or real player data.
-- Dependencies, installed IN ORDER: V496, V4102, V4104, V4106, V4107.
-- Phase A issues public presentation + versioned proof in one transaction.
-- Phase B persists canonical answer + shadow + evidence link in one transaction.
BEGIN;

-- The V4107 function previously was STABLE for separate reads. For the new
-- same-statement issue+proof transaction it must observe the row just inserted.
-- VOLATILE affects MVCC visibility only: no writes are added to that function.
ALTER FUNCTION euresia_v496_lab.public_question_proof_v4107(uuid,uuid,uuid) VOLATILE;

CREATE TABLE euresia_v496_lab.proved_presentations_v4109 (
 presentation_id uuid PRIMARY KEY
    REFERENCES euresia_v496_lab.presentations_v4104(presentation_id),
 user_id uuid NOT NULL,
 run_id uuid NOT NULL,
 step_id uuid NOT NULL,
 release_id text NOT NULL,
 interaction_id uuid NOT NULL,
 presentation_hash text NOT NULL CHECK (presentation_hash ~ '^sha256:[0-9a-f]{64}$'),
 proof_version text NOT NULL CHECK (proof_version='v4107-utf8-length-v1'),
 public_content_digest text NOT NULL CHECK (public_content_digest ~ '^sha256:[0-9a-f]{64}$'),
 issued_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE (run_id,step_id),
 FOREIGN KEY (run_id,user_id) REFERENCES euresia_v496_lab.runs(run_id,user_id),
 FOREIGN KEY (run_id,step_id) REFERENCES euresia_v496_lab.run_question_map_v4104(run_id,step_id)
);
ALTER TABLE euresia_v496_lab.proved_presentations_v4109 ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER v4109_proof_immutable BEFORE UPDATE OR DELETE
 ON euresia_v496_lab.proved_presentations_v4109 FOR EACH ROW
 EXECUTE FUNCTION euresia_v496_lab.reject_change();

CREATE FUNCTION euresia_v496_lab.issue_proved_presentation_v4109(
 p_user uuid,p_run uuid,p_step uuid,p_presentation uuid
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_receipt jsonb; v_computed jsonb;
 v_present euresia_v496_lab.presentations_v4104%ROWTYPE;
 v_stored euresia_v496_lab.proved_presentations_v4109%ROWTYPE;
 v_had_presentation boolean; v_had_proof boolean;
BEGIN
 IF p_user IS NULL OR p_run IS NULL OR p_step IS NULL OR p_presentation IS NULL THEN
   RAISE EXCEPTION 'Incomplete proved presentation context' USING ERRCODE='P0001'; END IF;
 -- Match the existing V496/V4106 lock order; two concurrent tabs serialize here.
 PERFORM 1 FROM euresia_v496_lab.players WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown player' USING ERRCODE='P0001'; END IF;
 PERFORM 1 FROM euresia_v496_lab.runs WHERE run_id=p_run AND user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Run unavailable or foreign' USING ERRCODE='P0001'; END IF;

 SELECT * INTO v_present FROM euresia_v496_lab.presentations_v4104
  WHERE run_id=p_run AND step_id=p_step;
 v_had_presentation := FOUND;
 SELECT * INTO v_stored FROM euresia_v496_lab.proved_presentations_v4109
  WHERE run_id=p_run AND step_id=p_step;
 v_had_proof := FOUND;
 IF v_had_presentation IS DISTINCT FROM v_had_proof THEN
   RAISE EXCEPTION 'Refusing retrospective or orphan public proof' USING ERRCODE='P0001';
 END IF;

 v_receipt := euresia_v496_lab.issue_next_presentation_v4106(
   p_user,p_run,p_step,p_presentation);
 IF (v_receipt->>'duplicate') IS NULL
    OR (v_receipt->>'duplicate') NOT IN ('true','false')
    OR ((v_receipt->>'duplicate') = 'true') IS DISTINCT FROM v_had_presentation THEN
    RAISE EXCEPTION 'Inconsistent presentation replay' USING ERRCODE='P0001';
 END IF;

 SELECT * INTO v_present FROM euresia_v496_lab.presentations_v4104
  WHERE presentation_id=p_presentation AND run_id=p_run AND step_id=p_step AND user_id=p_user;
 IF NOT FOUND THEN RAISE EXCEPTION 'Missing authoritative presentation' USING ERRCODE='P0001'; END IF;
 v_computed := euresia_v496_lab.public_question_proof_v4107(p_user,p_run,p_step);
 IF (v_computed->>'version') IS DISTINCT FROM 'v4107-utf8-length-v1'
    OR (v_computed->>'publicContentDigest') !~ '^sha256:[0-9a-f]{64}$'
    OR (v_computed->>'browserDisplayAttested') IS DISTINCT FROM 'false'
    OR (v_computed->>'scoringEnabled') IS DISTINCT FROM 'false' THEN
    RAISE EXCEPTION 'Public proof is not canonical or still untrusted' USING ERRCODE='P0001';
 END IF;

 IF v_had_proof THEN
   IF v_stored.presentation_id IS DISTINCT FROM v_present.presentation_id OR
      v_stored.user_id IS DISTINCT FROM p_user OR
      v_stored.release_id IS DISTINCT FROM v_present.release_id OR
      v_stored.interaction_id IS DISTINCT FROM v_present.interaction_id OR
      v_stored.presentation_hash IS DISTINCT FROM v_present.presentation_hash OR
      v_stored.proof_version IS DISTINCT FROM v_computed->>'version' OR
      v_stored.public_content_digest IS DISTINCT FROM v_computed->>'publicContentDigest' THEN
     RAISE EXCEPTION 'Contradictory proved presentation replay' USING ERRCODE='P0001';
   END IF;
 ELSE
   -- Same transaction as public presentation issuance; an INSERT failure rolls it back.
   INSERT INTO euresia_v496_lab.proved_presentations_v4109(
     presentation_id,user_id,run_id,step_id,release_id,interaction_id,
     presentation_hash,proof_version,public_content_digest)
   VALUES (p_presentation,p_user,p_run,p_step,v_present.release_id,
     v_present.interaction_id,v_present.presentation_hash,
     v_computed->>'version',v_computed->>'publicContentDigest');
 END IF;
 RETURN v_receipt || jsonb_build_object(
   'proofPersisted',true,'proofVersion',v_computed->>'version',
   'publicContentDigest',v_computed->>'publicContentDigest',
   'databaseWritePerformed',NOT v_had_proof,
   'browserDisplayAttested',false,'historicalDeltaAttested',false,
   'scoringEnabled',false,'provenance','sandbox_only');
END $fn$;

CREATE FUNCTION euresia_v496_lab.submit_proved_answer_v4109(
 p_user uuid,p_run uuid,p_attempt uuid,p_step uuid,
 p_presentation uuid,p_payload_hash text
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_stored euresia_v496_lab.proved_presentations_v4109%ROWTYPE;
 v_present euresia_v496_lab.presentations_v4104%ROWTYPE;
 v_recomputed jsonb; v_receipt jsonb;
BEGIN
 IF p_user IS NULL OR p_run IS NULL OR p_attempt IS NULL OR p_step IS NULL
    OR p_presentation IS NULL OR COALESCE(p_payload_hash,'') !~ '^sha256:[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Invalid answer receipt' USING ERRCODE='P0001'; END IF;
 PERFORM 1 FROM euresia_v496_lab.players WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown player' USING ERRCODE='P0001'; END IF;
 PERFORM 1 FROM euresia_v496_lab.runs WHERE run_id=p_run AND user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Run unavailable or foreign' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_stored FROM euresia_v496_lab.proved_presentations_v4109
   WHERE presentation_id=p_presentation AND run_id=p_run
     AND step_id=p_step AND user_id=p_user;
 IF NOT FOUND THEN RAISE EXCEPTION 'Answer has no persisted public proof' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_present FROM euresia_v496_lab.presentations_v4104
   WHERE presentation_id=p_presentation;
 IF NOT FOUND OR v_present.user_id IS DISTINCT FROM p_user OR
    v_present.run_id IS DISTINCT FROM p_run OR
    v_present.step_id IS DISTINCT FROM p_step OR
    v_present.release_id IS DISTINCT FROM v_stored.release_id OR
    v_present.interaction_id IS DISTINCT FROM v_stored.interaction_id OR
    v_present.presentation_hash IS DISTINCT FROM v_stored.presentation_hash THEN
    RAISE EXCEPTION 'Changed or foreign public presentation' USING ERRCODE='P0001'; END IF;
 v_recomputed:=euresia_v496_lab.public_question_proof_v4107(p_user,p_run,p_step);
 IF v_stored.proof_version IS DISTINCT FROM v_recomputed->>'version' OR
    v_stored.public_content_digest IS DISTINCT FROM v_recomputed->>'publicContentDigest' THEN
    RAISE EXCEPTION 'Question proof mismatch before canonical answer' USING ERRCODE='P0001'; END IF;
 -- This V4106 function inserts canonical attempt, event and link atomically.
 v_receipt:=euresia_v496_lab.submit_linked_answer_v4106(
   p_user,p_run,p_attempt,p_step,p_presentation,p_payload_hash);
 IF (v_receipt->>'evidenceLinkPersisted') IS DISTINCT FROM 'true' THEN
   RAISE EXCEPTION 'Atomic linked answer missing evidence' USING ERRCODE='P0001'; END IF;
 RETURN v_receipt || jsonb_build_object('proofPersisted',true,
   'proofVersion',v_stored.proof_version,
   'publicContentDigest',v_stored.public_content_digest,
   'browserDisplayAttested',false,'historicalDeltaAttested',false,
   'scoringEnabled',false,'provenance','sandbox_only');
END $fn$;

CREATE FUNCTION euresia_v496_lab.audit_proved_run_v4109(
 p_user uuid,p_run uuid
) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_base jsonb; v_expected integer; v_total integer; v_matching integer;
 v_complete boolean;
BEGIN
 v_base:=euresia_v496_lab.audit_linked_run_v4106(p_user,p_run);
 v_expected:=(v_base->>'expectedSteps')::integer;
 SELECT count(*) INTO v_total
 FROM euresia_v496_lab.proved_presentations_v4109
 WHERE run_id=p_run AND user_id=p_user;
 SELECT count(*) INTO v_matching
 FROM euresia_v496_lab.proved_presentations_v4109 pr
 JOIN euresia_v496_lab.presentations_v4104 p
   ON p.presentation_id=pr.presentation_id AND p.user_id=pr.user_id
   AND p.run_id=pr.run_id AND p.step_id=pr.step_id
   AND p.release_id=pr.release_id AND p.interaction_id=pr.interaction_id
   AND p.presentation_hash=pr.presentation_hash
 JOIN euresia_v496_lab.answer_evidence_links_v4106 l
   ON l.presentation_id=pr.presentation_id AND l.run_id=pr.run_id
   AND l.step_id=pr.step_id AND l.user_id=pr.user_id
   AND l.presentation_hash=pr.presentation_hash
 WHERE pr.user_id=p_user AND pr.run_id=p_run AND
   pr.proof_version='v4107-utf8-length-v1' AND
   pr.public_content_digest=(euresia_v496_lab.public_question_proof_v4107(
     p_user,p_run,pr.step_id)->>'publicContentDigest');
 v_complete:=v_base->>'evidenceLinksComplete'='true' AND
   v_expected=v_total AND v_expected=v_matching;
 RETURN v_base || jsonb_build_object(
   'provedCaptureComplete',v_complete,'provedPresentationCount',v_total,
   'provedLinkedAnswerCount',v_matching,
   'browserDisplayAttested',false,'historicalDeltaAttested',false,
   'scoringEnabled',false,'provenance','sandbox_only');
END $fn$;

CREATE FUNCTION euresia_v496_lab.finish_proved_run_v4109(
 p_user uuid,p_run uuid
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_audit jsonb; v_result jsonb;
BEGIN
 PERFORM 1 FROM euresia_v496_lab.players WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown player' USING ERRCODE='P0001'; END IF;
 PERFORM 1 FROM euresia_v496_lab.runs WHERE run_id=p_run AND user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Run unavailable or foreign' USING ERRCODE='P0001'; END IF;
 v_audit:=euresia_v496_lab.audit_proved_run_v4109(p_user,p_run);
 IF (v_audit->>'provedCaptureComplete') IS DISTINCT FROM 'true' THEN
   RAISE EXCEPTION 'Proved capture incomplete at completion' USING ERRCODE='P0001'; END IF;
 v_result:=euresia_v496_lab.finish_linked_run_v4106(p_user,p_run);
 v_audit:=euresia_v496_lab.audit_proved_run_v4109(p_user,p_run);
 IF (v_audit->>'provedCaptureComplete') IS DISTINCT FROM 'true' THEN
   RAISE EXCEPTION 'Completion lost proved capture chain' USING ERRCODE='P0001'; END IF;
 RETURN v_result || jsonb_build_object('provedCaptureComplete',true,
   'browserDisplayAttested',false,'historicalDeltaAttested',false,
   'scoringEnabled',false,'provenance','sandbox_only');
END $fn$;

REVOKE ALL ON euresia_v496_lab.proved_presentations_v4109 FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA euresia_v496_lab FROM PUBLIC;
DO $roles$
BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
   EXECUTE 'REVOKE ALL ON euresia_v496_lab.proved_presentations_v4109 FROM anon';
   EXECUTE 'REVOKE ALL ON ALL FUNCTIONS IN SCHEMA euresia_v496_lab FROM anon';
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
   EXECUTE 'REVOKE ALL ON euresia_v496_lab.proved_presentations_v4109 FROM authenticated';
   EXECUTE 'REVOKE ALL ON ALL FUNCTIONS IN SCHEMA euresia_v496_lab FROM authenticated';
 END IF;
END $roles$;
COMMIT;
