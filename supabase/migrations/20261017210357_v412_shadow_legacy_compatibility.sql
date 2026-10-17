-- V4.12 compatibility: preserve official V0.1 mission answers when a
-- mission first visited on the experimental V4 preview is resumed on
-- the official V0.1 site. Shadow with missing receipts is rejected by
-- calculateVerifiedShadowV412 plus assertCompleteShadowRunCoverageV412.
CREATE OR REPLACE FUNCTION public.v411_require_issued_evidence()
RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
BEGIN
  IF NEW.mission_run_id IS NOT NULL AND NEW.mission_step_id IS NOT NULL THEN
    PERFORM 1 FROM public.mission_runs
      WHERE id=NEW.mission_run_id AND user_id=NEW.user_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'V4.11 foreign mission owner';
    END IF;
  END IF;
  -- Null V4.11 references are legitimate official V0.1 writes.
  -- They will not get a V4 event, and make the V4 run ineligible.
  -- Non-null V4 references still reach AFTER INSERT validation.
  RETURN NEW;
END $fn$;
