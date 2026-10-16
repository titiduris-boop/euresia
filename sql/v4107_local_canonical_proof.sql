-- EURESIA V4.10.7: length-framed UTF-8 canonical public proof.
-- DISPOSABLE LOCAL POSTGRES ONLY; NO LIVE DB / SUPABASE / PLAYER SCORING.
-- Depends on v496, v4102, v4104 and v4106 local laboratory scripts.
BEGIN;

-- Trusted fixture metadata: the original V4.10.4 catalogue lacks base difficulty.
-- Never obtain base difficulty from the caller or untrusted browser payload.
CREATE TABLE euresia_v496_lab.public_difficulties_v4107 (
 release_id text NOT NULL,
 interaction_id uuid NOT NULL,
 base_difficulty smallint NOT NULL CHECK(base_difficulty BETWEEN 1 AND 5),
 PRIMARY KEY(release_id,interaction_id),
 FOREIGN KEY(release_id,interaction_id)
   REFERENCES euresia_v496_lab.catalogue_versions_v4104(release_id,interaction_id)
);
ALTER TABLE euresia_v496_lab.public_difficulties_v4107 ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER v4107_difficulties_immutable BEFORE UPDATE OR DELETE
 ON euresia_v496_lab.public_difficulties_v4107
 FOR EACH ROW EXECUTE FUNCTION euresia_v496_lab.reject_change();

-- Exact language-neutral protocol: <byteLength decimal>:<raw UTF8 string>.
-- No NFC/NFD normalization, JSON serialization or locale-dependent conversion.
CREATE FUNCTION euresia_v496_lab.utf8_frame_v4107(p_value text)
 RETURNS text LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT octet_length(convert_to(p_value,'UTF8'))::text || ':' || p_value;
$fn$;

-- Read-only digest for an immutable server-issued presentation.
-- Runs/steps/versions are looked up from the trusted local database.
CREATE FUNCTION euresia_v496_lab.public_question_proof_v4107(
 p_user uuid,p_run uuid,p_step uuid
) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_run euresia_v496_lab.runs%ROWTYPE;
        v_p euresia_v496_lab.presentations_v4104%ROWTYPE;
        v_m euresia_v496_lab.run_question_map_v4104%ROWTYPE;
        v_v euresia_v496_lab.catalogue_versions_v4104%ROWTYPE;
        v_d euresia_v496_lab.public_difficulties_v4107%ROWTYPE;
        v_option jsonb; v_payload text; v_count integer;
        v_expected_render jsonb;
BEGIN
 IF p_user IS NULL OR p_run IS NULL OR p_step IS NULL THEN
   RAISE EXCEPTION 'V4.10.7 missing actor, mission or step' USING ERRCODE='P0001';
 END IF;
 SELECT * INTO v_run FROM euresia_v496_lab.runs
   WHERE run_id=p_run AND user_id=p_user;
 IF NOT FOUND OR array_position(v_run.expected_steps,p_step) IS NULL THEN
   RAISE EXCEPTION 'V4.10.7 foreign or unknown mission step' USING ERRCODE='P0001';
 END IF;
 SELECT * INTO v_p FROM euresia_v496_lab.presentations_v4104
   WHERE run_id=p_run AND step_id=p_step AND user_id=p_user;
 IF NOT FOUND THEN RAISE EXCEPTION 'V4.10.7 presentation not issued' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_m FROM euresia_v496_lab.run_question_map_v4104
   WHERE run_id=p_run AND step_id=p_step;
 IF NOT FOUND OR v_m.release_id IS DISTINCT FROM v_p.release_id OR
   v_m.interaction_id IS DISTINCT FROM v_p.interaction_id OR
   v_run.content_release_id IS DISTINCT FROM v_p.release_id THEN
   RAISE EXCEPTION 'V4.10.7 mapping mismatch' USING ERRCODE='P0001';
 END IF;
 SELECT * INTO v_v FROM euresia_v496_lab.catalogue_versions_v4104
   WHERE release_id=v_p.release_id AND interaction_id=v_p.interaction_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'V4.10.7 missing trusted catalogue' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_d FROM euresia_v496_lab.public_difficulties_v4107
   WHERE release_id=v_p.release_id AND interaction_id=v_p.interaction_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'V4.10.7 no trusted base difficulty' USING ERRCODE='P0001'; END IF;
 IF octet_length(convert_to(v_v.prompt,'UTF8'))>4000 OR
    octet_length(convert_to(v_p.release_id,'UTF8'))>120 THEN
    RAISE EXCEPTION 'V4.10.7 public content exceeds byte bound' USING ERRCODE='P0001';
 END IF;
 v_expected_render:=jsonb_build_object('schema','v4.10.4-public-render-v1',
   'releaseId',v_v.release_id,'interactionId',v_v.interaction_id,
   'type',v_v.interaction_type,'prompt',v_v.prompt,'options',v_v.options);
 IF v_p.public_render IS DISTINCT FROM v_expected_render OR
    v_p.presentation_hash IS DISTINCT FROM
      ('sha256:'||encode(sha256(convert_to(v_p.public_render::text,'UTF8')),'hex')) THEN
    RAISE EXCEPTION 'V4.10.7 immutable render mismatch' USING ERRCODE='P0001';
 END IF;
 v_count:=jsonb_array_length(v_v.options);
 v_payload := 'EURESIA-V4107-PUBLIC-QUESTION-V1'||chr(10)||
   euresia_v496_lab.utf8_frame_v4107(p_run::text)||
   euresia_v496_lab.utf8_frame_v4107(p_step::text)||
   euresia_v496_lab.utf8_frame_v4107(v_v.release_id)||
   euresia_v496_lab.utf8_frame_v4107(v_v.interaction_id::text)||
   euresia_v496_lab.utf8_frame_v4107(v_v.interaction_type)||
   euresia_v496_lab.utf8_frame_v4107(v_d.base_difficulty::text)||
   euresia_v496_lab.utf8_frame_v4107(v_v.prompt)||
   euresia_v496_lab.utf8_frame_v4107(v_count::text);
 FOR v_option IN SELECT value FROM jsonb_array_elements(v_v.options) AS x(value) LOOP
   IF octet_length(convert_to(v_option->>'id','UTF8'))>100 OR
      octet_length(convert_to(v_option->>'label','UTF8'))>500 THEN
      RAISE EXCEPTION 'V4.10.7 public option exceeds byte bound' USING ERRCODE='P0001';
   END IF;
   v_payload:=v_payload||
      euresia_v496_lab.utf8_frame_v4107(v_option->>'id')||
      euresia_v496_lab.utf8_frame_v4107(v_option->>'label');
 END LOOP;
 RETURN jsonb_build_object('version','v4107-utf8-length-v1',
   'digestAlgorithm','sha256-utf8-framed-v1',
   'publicContentDigest','sha256:'||encode(sha256(convert_to(v_payload,'UTF8')),'hex'),
   'serverPrepared',true,'browserDisplayAttested',false,
   'historicalDeltaAttested',false,'scoringEnabled',false,
   'provenance','sandbox_only');
END $fn$;

REVOKE ALL ON euresia_v496_lab.public_difficulties_v4107 FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA euresia_v496_lab FROM PUBLIC;
DO $roles$
BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
   EXECUTE 'REVOKE ALL ON euresia_v496_lab.public_difficulties_v4107 FROM anon';
   EXECUTE 'REVOKE ALL ON ALL FUNCTIONS IN SCHEMA euresia_v496_lab FROM anon';
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
   EXECUTE 'REVOKE ALL ON euresia_v496_lab.public_difficulties_v4107 FROM authenticated';
   EXECUTE 'REVOKE ALL ON ALL FUNCTIONS IN SCHEMA euresia_v496_lab FROM authenticated';
 END IF;
END $roles$;
COMMIT;
