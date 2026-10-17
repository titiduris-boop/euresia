-- V4.11: additive, OFFICIAL V0.1 UNCHANGED.
-- Reproducible migration; only new responses can acquire presentation evidence.
-- The registered presentation proves the server-issued content and its order,
-- NOT that a human read the browser. Never backfill historical attempts.
BEGIN;

CREATE TABLE public.v411_mission_presentations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  mission_run_id uuid NOT NULL REFERENCES public.mission_runs(id) ON DELETE RESTRICT,
  mission_step_id uuid NOT NULL REFERENCES public.mission_steps(id) ON DELETE RESTRICT,
  interaction_id uuid NOT NULL REFERENCES public.interactions(id) ON DELETE RESTRICT,
  release_id text NOT NULL,
  public_question jsonb NOT NULL CHECK (jsonb_typeof(public_question)='object'),
  proof_version text NOT NULL DEFAULT 'v4107-utf8-length-v1'
    CHECK (proof_version='v4107-utf8-length-v1'),
  public_content_digest text NOT NULL
    CHECK (public_content_digest ~ '^sha256:[0-9a-f]{64}$'),
  issued_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (mission_run_id, mission_step_id),
  FOREIGN KEY (release_id, interaction_id)
    REFERENCES public.interaction_versions_v2(release_id, interaction_id) ON DELETE RESTRICT
);
CREATE INDEX v411_presentations_owner_idx
  ON public.v411_mission_presentations(user_id, issued_at DESC);

ALTER TABLE public.attempts
  ADD COLUMN v411_presentation_id uuid NULL
    REFERENCES public.v411_mission_presentations(id) ON DELETE RESTRICT;

-- Exactly one future response can reference a specific server-issued question.
CREATE UNIQUE INDEX v411_attempt_evidence_once
  ON public.attempts(v411_presentation_id) WHERE v411_presentation_id IS NOT NULL;

CREATE TABLE public.v411_shadow_attempt_events (
  attempt_id uuid PRIMARY KEY REFERENCES public.attempts(id) ON DELETE RESTRICT,
  presentation_id uuid NOT NULL UNIQUE
    REFERENCES public.v411_mission_presentations(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  event_digest text NOT NULL CHECK(event_digest ~ '^sha256:[0-9a-f]{64}$'),
  observed_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX v411_shadow_event_owner_idx
  ON public.v411_shadow_attempt_events(user_id, observed_at DESC);

ALTER TABLE public.v411_mission_presentations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.v411_shadow_attempt_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.v411_mission_presentations,
  public.v411_shadow_attempt_events FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.v411_mission_presentations,
  public.v411_shadow_attempt_events TO service_role;

CREATE FUNCTION public.v411_reject_mutation() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
BEGIN
  RAISE EXCEPTION 'V4.11 immutable evidence cannot be updated or deleted'
    USING ERRCODE='23514';
END $fn$;
CREATE TRIGGER v411_presentation_immutable
  BEFORE UPDATE OR DELETE ON public.v411_mission_presentations
  FOR EACH ROW EXECUTE FUNCTION public.v411_reject_mutation();
CREATE TRIGGER v411_shadow_event_immutable
  BEFORE UPDATE OR DELETE ON public.v411_shadow_attempt_events
  FOR EACH ROW EXECUTE FUNCTION public.v411_reject_mutation();

-- One DB transaction issues all proofs for the public questions actually
-- delivered by /api/mission-runs/questions. Existing receipts are replayed
-- only when the release, identity, public payload and digest are identical.
CREATE FUNCTION public.v411_issue_presentations(
  p_actor_id uuid, p_run_id uuid, p_items jsonb
) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
DECLARE
  v_run public.mission_runs%ROWTYPE;
  v_step public.mission_steps%ROWTYPE;
  v_q public.interaction_versions_v2%ROWTYPE;
  v_saved public.v411_mission_presentations%ROWTYPE;
  v_item jsonb;
  v_expected jsonb;
  v_options jsonb;
  v_option jsonb;
  v_fields text[];
  v_field text;
  v_canonical text;
  v_digest text;
  v_out jsonb := '[]'::jsonb;
  v_id uuid;
  v_step_id uuid;
  v_interaction_id uuid;
  v_count int;
  v_seen_ids uuid[] := ARRAY[]::uuid[];
BEGIN
  IF p_actor_id IS NULL OR p_run_id IS NULL OR
     jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR
     jsonb_array_length(p_items) < 1 OR jsonb_array_length(p_items) > 20
  THEN RAISE EXCEPTION 'Invalid V4.11 issuance request'; END IF;

  SELECT * INTO v_run FROM public.mission_runs
   WHERE id=p_run_id AND user_id=p_actor_id AND status='in_progress'
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Mission unavailable or foreign'; END IF;

  SELECT count(*) INTO v_count FROM public.mission_steps
   WHERE mission_id=v_run.mission_id AND interaction_id IS NOT NULL;
  IF v_count <> jsonb_array_length(p_items) THEN
    RAISE EXCEPTION 'Incomplete public presentation set';
  END IF;
  -- No retroactive receipts: the player must not have answered ANY step
  -- before the first server-issued presentation request.
  IF EXISTS (SELECT 1 FROM public.attempts
             WHERE mission_run_id=p_run_id) AND
     (SELECT count(*) FROM public.v411_mission_presentations
      WHERE mission_run_id=p_run_id) <> v_count THEN
    RAISE EXCEPTION 'V4.11 refuses retrospective receipts for existing answers';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    IF v_item->>'stepId' IS NULL OR v_item->>'interactionId' IS NULL THEN
      RAISE EXCEPTION 'Invalid presentation identity';
    END IF;
    v_step_id := (v_item->>'stepId')::uuid;
    v_interaction_id := (v_item->>'interactionId')::uuid;
    IF v_step_id = ANY(v_seen_ids) THEN
      RAISE EXCEPTION 'Duplicate mission step in issuance';
    END IF;
    v_seen_ids := array_append(v_seen_ids, v_step_id);
    SELECT * INTO v_step FROM public.mission_steps
     WHERE id=v_step_id AND mission_id=v_run.mission_id
       AND interaction_id=v_interaction_id AND role<>'discovery';
    IF NOT FOUND THEN RAISE EXCEPTION 'Foreign or invalid mission step'; END IF;
    SELECT * INTO v_q FROM public.interaction_versions_v2
     WHERE release_id=v_run.content_release_id AND interaction_id=v_interaction_id;
    IF NOT FOUND OR v_q.interaction_type NOT IN('qcm','true_false','short_answer')
       OR v_q.base_difficulty<>trunc(v_q.base_difficulty) THEN
      RAISE EXCEPTION 'Unavailable question version';
    END IF;
    PERFORM 1 FROM public.interactions
      WHERE id=v_interaction_id AND validation_status='validated';
    IF NOT FOUND THEN RAISE EXCEPTION 'Question is not validated'; END IF;
    v_options := '[]'::jsonb;
    IF v_q.interaction_type='qcm' THEN
      IF jsonb_typeof(v_q.public_payload->'options') IS DISTINCT FROM 'array' THEN
        RAISE EXCEPTION 'Missing QCM choices';
      END IF;
      SELECT jsonb_agg(
          jsonb_build_object('id',e.item->>'id','label',e.item->>'label')
          ORDER BY e.ordinality
        )
        INTO v_options
      FROM jsonb_array_elements(v_q.public_payload->'options')
        WITH ORDINALITY AS e(item, ordinality);
      IF jsonb_array_length(coalesce(v_options,'[]'::jsonb)) NOT BETWEEN 2 AND 20 THEN
        RAISE EXCEPTION 'Invalid QCM options count';
      END IF;
    END IF;

    v_expected := jsonb_build_object(
      'id',v_interaction_id,'interactionType',v_q.interaction_type,
      'prompt',v_q.prompt,
      'publicPayload',CASE WHEN v_q.interaction_type='qcm'
        THEN jsonb_build_object('options',v_options) ELSE '{}'::jsonb END,
      'baseDifficulty',v_q.base_difficulty::int);
    IF v_item->'publicQuestion' IS DISTINCT FROM v_expected THEN
      RAISE EXCEPTION 'Public content mismatch';
    END IF;

    -- Recalculate V4.10.7 UTF-8 length-framed SHA256 INSIDE PostgreSQL.
    v_fields := ARRAY[
      p_run_id::text,v_step_id::text,v_run.content_release_id,
      v_interaction_id::text,v_q.interaction_type,v_q.base_difficulty::int::text,
      v_q.prompt,jsonb_array_length(v_options)::text
    ];
    FOR v_option IN SELECT value FROM jsonb_array_elements(v_options) LOOP
      IF coalesce(v_option->>'id','')='' OR coalesce(v_option->>'label','')='' THEN
        RAISE EXCEPTION 'Invalid public option';
      END IF;
      v_fields := array_append(v_fields,v_option->>'id');
      v_fields := array_append(v_fields,v_option->>'label');
    END LOOP;
    v_canonical := 'EURESIA-V4107-PUBLIC-QUESTION-V1' || chr(10);
    FOREACH v_field IN ARRAY v_fields LOOP
      IF v_field IS NULL THEN RAISE EXCEPTION 'Invalid canonical field'; END IF;
      v_canonical := v_canonical || octet_length(convert_to(v_field,'UTF8'))::text
        || ':' || v_field;
    END LOOP;
    v_digest := 'sha256:' || encode(sha256(convert_to(v_canonical,'UTF8')),'hex');
    IF v_item->>'publicContentDigest' IS DISTINCT FROM v_digest THEN
      RAISE EXCEPTION 'V4.11 public proof digest mismatch';
    END IF;

    v_id := NULL;
    INSERT INTO public.v411_mission_presentations(
      user_id,mission_run_id,mission_step_id,interaction_id,
      release_id,public_question,public_content_digest
    ) VALUES (
      p_actor_id,p_run_id,v_step_id,v_interaction_id,
      v_run.content_release_id,v_expected,v_digest
    )
    ON CONFLICT (mission_run_id,mission_step_id) DO NOTHING
    RETURNING id INTO v_id;

    IF v_id IS NULL THEN
      SELECT * INTO v_saved FROM public.v411_mission_presentations
        WHERE mission_run_id=p_run_id AND mission_step_id=v_step_id;
      IF NOT FOUND OR v_saved.user_id IS DISTINCT FROM p_actor_id OR
         v_saved.interaction_id IS DISTINCT FROM v_interaction_id OR
         v_saved.release_id IS DISTINCT FROM v_run.content_release_id OR
         v_saved.public_question IS DISTINCT FROM v_expected OR
         v_saved.public_content_digest IS DISTINCT FROM v_digest THEN
        RAISE EXCEPTION 'Conflicting immutable presentation retry';
      END IF;
      v_id := v_saved.id;
    END IF;
    v_out := v_out || jsonb_build_array(
      jsonb_build_object('stepId',v_step_id,'receiptId',v_id));
  END LOOP;
  RETURN v_out;
END $fn$;

-- No legacy V2 trigger is removed or loosened. The new column is separate.
CREATE FUNCTION public.v411_guard_attempt_reference() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
BEGIN
  IF NEW.v411_presentation_id IS DISTINCT FROM OLD.v411_presentation_id THEN
    RAISE EXCEPTION 'V4.11 attempt evidence is immutable';
  END IF;
  RETURN NEW;
END $fn$;
CREATE TRIGGER v411_attempt_reference_immutable
  BEFORE UPDATE ON public.attempts FOR EACH ROW
  EXECUTE FUNCTION public.v411_guard_attempt_reference();

-- A run for which receipts were issued cannot silently drop the
-- evidence when an old client or adversarial request submits a response.
-- Old runs (no receipts) continue to use the official V0.1 path.
CREATE FUNCTION public.v411_require_issued_evidence() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
BEGIN
  -- Serialize incoming answers against receipt issuance on the same run.
  -- This avoids races that could falsely issue proofs after an answer.
  IF NEW.mission_run_id IS NOT NULL AND NEW.mission_step_id IS NOT NULL THEN
    PERFORM 1 FROM public.mission_runs
      WHERE id=NEW.mission_run_id AND user_id=NEW.user_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'V4.11 foreign mission owner'; END IF;
  END IF;
  IF NEW.mission_run_id IS NOT NULL AND NEW.mission_step_id IS NOT NULL AND
     EXISTS (SELECT 1 FROM public.v411_mission_presentations
       WHERE mission_run_id=NEW.mission_run_id AND mission_step_id=NEW.mission_step_id)
     AND NEW.v411_presentation_id IS NULL THEN
    RAISE EXCEPTION 'V4.11 receipt missing for issued mission question';
  END IF;
  RETURN NEW;
END $fn$;
CREATE TRIGGER v411_attempt_requires_receipt
  BEFORE INSERT ON public.attempts FOR EACH ROW
  EXECUTE FUNCTION public.v411_require_issued_evidence();

-- Trigger uses the same transaction as the official attempt INSERT:
-- invalid evidence aborts that INSERT; concurrent idempotent retry has no
-- second INSERT/event, and the official V0 progression remains untouched.
CREATE FUNCTION public.v411_capture_atomic_shadow() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $fn$
DECLARE v_saved public.v411_mission_presentations%ROWTYPE;
DECLARE v_fingerprint text;
BEGIN
  SELECT * INTO v_saved FROM public.v411_mission_presentations
    WHERE id=NEW.v411_presentation_id;
  IF NOT FOUND OR NEW.mission_run_id IS NULL OR NEW.mission_step_id IS NULL
     OR v_saved.user_id IS DISTINCT FROM NEW.user_id
     OR v_saved.mission_run_id IS DISTINCT FROM NEW.mission_run_id
     OR v_saved.mission_step_id IS DISTINCT FROM NEW.mission_step_id
     OR v_saved.interaction_id IS DISTINCT FROM NEW.interaction_id
     OR v_saved.release_id IS DISTINCT FROM NEW.content_release_id THEN
    RAISE EXCEPTION 'V4.11 evidence does not match official attempt';
  END IF;
  v_fingerprint := NEW.id::text || ':' || NEW.user_id::text || ':' ||
    v_saved.public_content_digest || ':' || NEW.is_correct::text || ':' ||
    NEW.attempt_number::text;
  INSERT INTO public.v411_shadow_attempt_events (
    attempt_id,presentation_id,user_id,event_digest
  ) VALUES (
    NEW.id,v_saved.id,NEW.user_id,
    'sha256:' || encode(sha256(convert_to(v_fingerprint,'UTF8')),'hex')
  );
  RETURN NEW;
END $fn$;
CREATE TRIGGER v411_attempt_atomic_shadow
  AFTER INSERT ON public.attempts FOR EACH ROW
  WHEN (NEW.v411_presentation_id IS NOT NULL)
  EXECUTE FUNCTION public.v411_capture_atomic_shadow();

REVOKE ALL ON FUNCTION public.v411_reject_mutation(),
 public.v411_issue_presentations(uuid,uuid,jsonb),
 public.v411_guard_attempt_reference(),
 public.v411_require_issued_evidence(),
 public.v411_capture_atomic_shadow()
 FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.v411_issue_presentations(uuid,uuid,jsonb)
 TO service_role;
COMMIT;
