-- V4.10.2 sandbox-only atomic bridge. DO NOT EXECUTE ON SUPABASE OR PRODUCTION.
-- Models a canonical answer AND an experimental shadow receipt in the SAME SQL call.
-- No user scores, XP, calibrated scores or real answers are stored.
BEGIN;
CREATE TABLE IF NOT EXISTS euresia_v496_lab.canonical_attempts_v4102 (
  attempt_id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  run_id uuid NOT NULL,
  step_id uuid NOT NULL,
  content_release_id text NOT NULL,
  presentation_hash text NOT NULL CHECK(presentation_hash ~ '^sha256:[0-9a-f]{64}$'),
  payload_hash text NOT NULL CHECK(payload_hash ~ '^sha256:[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE(run_id,step_id),
  FOREIGN KEY(run_id,user_id) REFERENCES euresia_v496_lab.runs(run_id,user_id)
);
ALTER TABLE euresia_v496_lab.canonical_attempts_v4102 ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER v4102_canonical_immutable
  BEFORE UPDATE OR DELETE ON euresia_v496_lab.canonical_attempts_v4102
  FOR EACH ROW EXECUTE FUNCTION euresia_v496_lab.reject_change();

-- First append locks the player and validates mission step/release/deduplication.
-- If canonical INSERT fails, the ledger EVENT and BEFORE snapshot roll back with it.
-- On retries, BOTH canonical and shadow receipts must already agree.
CREATE OR REPLACE FUNCTION euresia_v496_lab.submit_canonical_with_shadow_v4102(
  p_user uuid, p_run uuid, p_attempt uuid, p_step uuid,
  p_release text, p_presentation_hash text, p_payload_hash text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_receipt jsonb;
        v_existing euresia_v496_lab.canonical_attempts_v4102%ROWTYPE;
BEGIN
  v_receipt := euresia_v496_lab.append_answer(
    p_user,p_run,p_attempt,p_step,p_release,p_presentation_hash,p_payload_hash
  );

  IF (v_receipt->>'duplicate')::boolean THEN
    SELECT * INTO v_existing FROM euresia_v496_lab.canonical_attempts_v4102
      WHERE attempt_id=p_attempt;
    IF NOT FOUND OR v_existing.user_id IS DISTINCT FROM p_user
      OR v_existing.run_id IS DISTINCT FROM p_run
      OR v_existing.step_id IS DISTINCT FROM p_step
      OR v_existing.content_release_id IS DISTINCT FROM p_release
      OR v_existing.presentation_hash IS DISTINCT FROM p_presentation_hash
      OR v_existing.payload_hash IS DISTINCT FROM p_payload_hash THEN
      RAISE EXCEPTION 'Canonical receipt missing or conflicting on retry' USING ERRCODE='P0001';
    END IF;
  ELSE
    INSERT INTO euresia_v496_lab.canonical_attempts_v4102(
       attempt_id,user_id,run_id,step_id,content_release_id,presentation_hash,payload_hash)
    VALUES(p_attempt,p_user,p_run,p_step,p_release,p_presentation_hash,p_payload_hash);
  END IF;
  RETURN v_receipt || jsonb_build_object(
    'canonicalPersisted',true,
    'historicallyAttested',false,
    'historicalDelta',NULL,
    'provenance','sandbox_only'
  );
END $fn$;

REVOKE ALL ON euresia_v496_lab.canonical_attempts_v4102 FROM PUBLIC;
REVOKE ALL ON FUNCTION euresia_v496_lab.submit_canonical_with_shadow_v4102(
  uuid,uuid,uuid,uuid,text,text,text) FROM PUBLIC;
DO $roles$
BEGIN
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
    EXECUTE 'REVOKE ALL ON euresia_v496_lab.canonical_attempts_v4102 FROM anon';
    EXECUTE 'REVOKE ALL ON FUNCTION euresia_v496_lab.submit_canonical_with_shadow_v4102(uuid,uuid,uuid,uuid,text,text,text) FROM anon';
  END IF;
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
    EXECUTE 'REVOKE ALL ON euresia_v496_lab.canonical_attempts_v4102 FROM authenticated';
    EXECUTE 'REVOKE ALL ON FUNCTION euresia_v496_lab.submit_canonical_with_shadow_v4102(uuid,uuid,uuid,uuid,text,text,text) FROM authenticated';
  END IF;
END $roles$;
COMMIT;
