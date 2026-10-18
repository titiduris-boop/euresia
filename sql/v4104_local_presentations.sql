-- EURÉSIA V4.10.4 — server-prepared public presentation receipts, LOCAL SANDBOX ONLY.
-- Requires sql/v496_isolated_lab.sql and sql/v4102_local_atomic_shadow.sql.
-- DO NOT APPLY TO LIVE SUPABASE, PLAYER TABLES, OR PRODUCTION DATABASES.
-- Metadata and answer hashes are entirely synthetic; no private solutions or XP.
BEGIN;

CREATE OR REPLACE FUNCTION euresia_v496_lab.valid_public_options_v4104(
 p_type text,p_options jsonb
) RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
DECLARE v_option jsonb; v_id text; v_label text; v_ids text[] := ARRAY[]::text[];
BEGIN
 IF p_type IN ('true_false','short_answer') THEN
   RETURN p_options='[]'::jsonb;
 END IF;
 IF p_type IS DISTINCT FROM 'qcm' OR jsonb_typeof(p_options) IS DISTINCT FROM 'array'
    OR jsonb_array_length(p_options) NOT BETWEEN 2 AND 20 THEN RETURN false; END IF;
 FOR v_option IN SELECT value FROM jsonb_array_elements(p_options) AS x(value) LOOP
   IF jsonb_typeof(v_option) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
   IF (SELECT count(*) FROM jsonb_object_keys(v_option))<>2 OR
      jsonb_typeof(v_option->'id') IS DISTINCT FROM 'string' OR
      jsonb_typeof(v_option->'label') IS DISTINCT FROM 'string' THEN RETURN false; END IF;
   v_id := v_option->>'id'; v_label := v_option->>'label';
   IF length(btrim(v_id))=0 OR length(btrim(v_label))=0 OR
      length(v_id)>100 OR length(v_label)>500 OR
      v_id=ANY(v_ids) THEN RETURN false; END IF;
   v_ids:=array_append(v_ids,v_id);
 END LOOP;
 RETURN true;
END $fn$;

CREATE TABLE IF NOT EXISTS euresia_v496_lab.catalogue_versions_v4104 (
  release_id text NOT NULL CHECK(length(btrim(release_id)) BETWEEN 1 AND 120),
  interaction_id uuid NOT NULL,
  interaction_type text NOT NULL CHECK(interaction_type IN ('qcm','true_false','short_answer')),
  prompt text NOT NULL CHECK(length(btrim(prompt)) BETWEEN 1 AND 4000),
  options jsonb NOT NULL,
  PRIMARY KEY(release_id,interaction_id),
  CHECK(euresia_v496_lab.valid_public_options_v4104(interaction_type, options))
);
ALTER TABLE euresia_v496_lab.catalogue_versions_v4104 ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER v4104_catalog_immutable BEFORE UPDATE OR DELETE
 ON euresia_v496_lab.catalogue_versions_v4104
 FOR EACH ROW EXECUTE FUNCTION euresia_v496_lab.reject_change();

-- Synthetic map for which immutable catalogue interaction belongs to each step.
CREATE TABLE IF NOT EXISTS euresia_v496_lab.run_question_map_v4104 (
  run_id uuid NOT NULL REFERENCES euresia_v496_lab.runs(run_id),
  step_id uuid NOT NULL,
  interaction_id uuid NOT NULL,
  release_id text NOT NULL,
  PRIMARY KEY(run_id,step_id),
  FOREIGN KEY(release_id,interaction_id)
    REFERENCES euresia_v496_lab.catalogue_versions_v4104(release_id,interaction_id)
);
ALTER TABLE euresia_v496_lab.run_question_map_v4104 ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER v4104_map_immutable BEFORE UPDATE OR DELETE
 ON euresia_v496_lab.run_question_map_v4104
 FOR EACH ROW EXECUTE FUNCTION euresia_v496_lab.reject_change();

CREATE TABLE IF NOT EXISTS euresia_v496_lab.presentations_v4104 (
  presentation_id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  run_id uuid NOT NULL,
  step_id uuid NOT NULL,
  interaction_id uuid NOT NULL,
  release_id text NOT NULL,
  public_render jsonb NOT NULL CHECK(jsonb_typeof(public_render)='object'),
  presentation_hash text NOT NULL CHECK(presentation_hash ~ '^sha256:[0-9a-f]{64}$'),
  issued_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE(run_id,step_id),
  FOREIGN KEY(run_id,user_id) REFERENCES euresia_v496_lab.runs(run_id,user_id),
  FOREIGN KEY(run_id,step_id) REFERENCES euresia_v496_lab.run_question_map_v4104(run_id,step_id)
);
ALTER TABLE euresia_v496_lab.presentations_v4104 ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER v4104_presentation_immutable BEFORE UPDATE OR DELETE
 ON euresia_v496_lab.presentations_v4104
 FOR EACH ROW EXECUTE FUNCTION euresia_v496_lab.reject_change();

-- Trusted fixture setup. In the future, step mapping must be taken from
-- mission_steps SERVER-SIDE; never accept browser interaction/release metadata.
CREATE OR REPLACE FUNCTION euresia_v496_lab.map_question_v4104(
 p_user uuid,p_run uuid,p_step uuid,p_interaction uuid
) RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_run euresia_v496_lab.runs%ROWTYPE;
        v_map euresia_v496_lab.run_question_map_v4104%ROWTYPE;
BEGIN
 IF p_user IS NULL OR p_run IS NULL OR p_step IS NULL OR p_interaction IS NULL THEN
   RAISE EXCEPTION 'Missing question map identifiers' USING ERRCODE='P0001'; END IF;
 PERFORM 1 FROM euresia_v496_lab.players WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown player' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_run FROM euresia_v496_lab.runs WHERE run_id=p_run FOR UPDATE;
 IF NOT FOUND OR v_run.user_id IS DISTINCT FROM p_user OR v_run.status<>'in_progress' OR
    array_position(v_run.expected_steps,p_step) IS NULL THEN
   RAISE EXCEPTION 'Invalid run/step ownership or order' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_map FROM euresia_v496_lab.run_question_map_v4104 WHERE run_id=p_run AND step_id=p_step;
 IF FOUND THEN
   IF v_map.interaction_id=p_interaction AND v_map.release_id=v_run.content_release_id
     THEN RETURN 'duplicate'; END IF;
   RAISE EXCEPTION 'Contradictory question map' USING ERRCODE='P0001';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM euresia_v496_lab.catalogue_versions_v4104
     WHERE release_id=v_run.content_release_id AND interaction_id=p_interaction) THEN
   RAISE EXCEPTION 'Unregistered immutable question version' USING ERRCODE='P0001'; END IF;
 INSERT INTO euresia_v496_lab.run_question_map_v4104(run_id,step_id,interaction_id,release_id)
 VALUES(p_run,p_step,p_interaction,v_run.content_release_id);
 RETURN 'created';
END $fn$;

-- This creates the PUBLIC content that the server INTENDS to send.
-- A receipt is NOT cryptographic evidence that a browser displayed it.
CREATE OR REPLACE FUNCTION euresia_v496_lab.issue_presentation_v4104(
 p_user uuid,p_run uuid,p_step uuid,p_presentation uuid
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_run euresia_v496_lab.runs%ROWTYPE;
        v_map euresia_v496_lab.run_question_map_v4104%ROWTYPE;
        v_version euresia_v496_lab.catalogue_versions_v4104%ROWTYPE;
        v_old euresia_v496_lab.presentations_v4104%ROWTYPE;
        v_render jsonb; v_hash text;
BEGIN
 IF p_user IS NULL OR p_run IS NULL OR p_step IS NULL OR p_presentation IS NULL THEN
   RAISE EXCEPTION 'Missing presentation identifiers' USING ERRCODE='P0001'; END IF;
 PERFORM 1 FROM euresia_v496_lab.players WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown player' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_run FROM euresia_v496_lab.runs WHERE run_id=p_run FOR UPDATE;
 IF NOT FOUND OR v_run.user_id IS DISTINCT FROM p_user OR v_run.status<>'in_progress' THEN
   RAISE EXCEPTION 'Unavailable or foreign run' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_map FROM euresia_v496_lab.run_question_map_v4104
  WHERE run_id=p_run AND step_id=p_step;
 IF NOT FOUND OR v_map.release_id IS DISTINCT FROM v_run.content_release_id OR
   array_position(v_run.expected_steps,p_step) IS NULL THEN
   RAISE EXCEPTION 'No trusted mapping for this step' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_version FROM euresia_v496_lab.catalogue_versions_v4104
  WHERE release_id=v_map.release_id AND interaction_id=v_map.interaction_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Immutable catalogue version missing' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_old FROM euresia_v496_lab.presentations_v4104
  WHERE run_id=p_run AND step_id=p_step;
 IF FOUND THEN
   IF v_old.presentation_id IS DISTINCT FROM p_presentation THEN
      RAISE EXCEPTION 'Contradictory presentation retry' USING ERRCODE='P0001'; END IF;
   RETURN jsonb_build_object('duplicate',true,'presentationId',v_old.presentation_id,
        'hash',v_old.presentation_hash,'publicRender',v_old.public_render,
        'serverPrepared',true,'browserDisplayAttested',false,'provenance','sandbox_only');
 END IF;
 v_render := jsonb_build_object('schema','v4.10.4-public-render-v1',
    'releaseId',v_map.release_id,'interactionId',v_map.interaction_id,
    'type',v_version.interaction_type,'prompt',v_version.prompt,
    'options',v_version.options);
 v_hash:='sha256:'||encode(sha256(convert_to(v_render::text,'UTF8')),'hex');
 INSERT INTO euresia_v496_lab.presentations_v4104(
    presentation_id,user_id,run_id,step_id,interaction_id,release_id,public_render,presentation_hash)
 VALUES(p_presentation,p_user,p_run,p_step,v_map.interaction_id,v_map.release_id,v_render,v_hash);
 RETURN jsonb_build_object('duplicate',false,'presentationId',p_presentation,
     'hash',v_hash,'publicRender',v_render,'serverPrepared',true,
     'browserDisplayAttested',false,'provenance','sandbox_only');
END $fn$;

-- Answer+shadow remain atomic via the previously verified V4.10.2 function.
-- Caller cannot select/forge the presentation digest: it is read from the DB.
CREATE OR REPLACE FUNCTION euresia_v496_lab.submit_presented_answer_v4104(
 p_user uuid,p_run uuid,p_attempt uuid,p_step uuid,p_presentation uuid,
 p_payload_hash text
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_presentation euresia_v496_lab.presentations_v4104%ROWTYPE;
        v_receipt jsonb;
BEGIN
 IF p_user IS NULL OR p_run IS NULL OR p_attempt IS NULL OR p_step IS NULL
    OR p_presentation IS NULL OR COALESCE(p_payload_hash,'') !~ '^sha256:[0-9a-f]{64}$' THEN
   RAISE EXCEPTION 'Incomplete answer receipt' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_presentation FROM euresia_v496_lab.presentations_v4104
  WHERE presentation_id=p_presentation;
 IF NOT FOUND OR v_presentation.user_id IS DISTINCT FROM p_user OR
   v_presentation.run_id IS DISTINCT FROM p_run OR
   v_presentation.step_id IS DISTINCT FROM p_step THEN
   RAISE EXCEPTION 'Missing or foreign server-prepared presentation' USING ERRCODE='P0001'; END IF;
 v_receipt:=euresia_v496_lab.submit_canonical_with_shadow_v4102(
  p_user,p_run,p_attempt,p_step,v_presentation.release_id,
  v_presentation.presentation_hash,p_payload_hash);
 RETURN v_receipt || jsonb_build_object('serverPresentationPersisted',true,
   'browserDisplayAttested',false,'historicallyAttested',false,
   'historicalDelta',NULL,'scoreComputed',false,'provenance','sandbox_only');
END $fn$;

-- Explicitly deny exposed roles even if default grants change in the future.
REVOKE ALL ON ALL TABLES IN SCHEMA euresia_v496_lab FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA euresia_v496_lab FROM PUBLIC;
DO $roles$
BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
   EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA euresia_v496_lab FROM anon';
   EXECUTE 'REVOKE ALL ON ALL FUNCTIONS IN SCHEMA euresia_v496_lab FROM anon';
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
   EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA euresia_v496_lab FROM authenticated';
   EXECUTE 'REVOKE ALL ON ALL FUNCTIONS IN SCHEMA euresia_v496_lab FROM authenticated';
 END IF;
END $roles$;
COMMIT;
