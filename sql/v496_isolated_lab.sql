-- EURÉSIA V4.9.6 — isolated PostgreSQL transactional-envelope prototype.
-- INSTALL ONLY ON A DISPOSABLE / ISOLATED PostgreSQL DATABASE. NEVER ON LIVE SUPABASE.
-- This schema does NOT touch attempts, mission_runs, KR V0.1, XP, auth users,
-- or public schemas. It DOES NOT certify a real scoring value.
-- Run using: psql -X -v ON_ERROR_STOP=1 -f sql/v496_isolated_lab.sql

BEGIN;
CREATE SCHEMA IF NOT EXISTS euresia_v496_lab;
REVOKE ALL ON SCHEMA euresia_v496_lab FROM PUBLIC;
DO $roles$
BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
  EXECUTE 'REVOKE ALL ON SCHEMA euresia_v496_lab FROM anon';
 END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
  EXECUTE 'REVOKE ALL ON SCHEMA euresia_v496_lab FROM authenticated';
 END IF;
END $roles$;

CREATE TABLE IF NOT EXISTS euresia_v496_lab.players (
 user_id uuid PRIMARY KEY,
 revision bigint NOT NULL DEFAULT 0 CHECK(revision >= 0),
 chain_hash text NOT NULL DEFAULT ('sha256:' || repeat('0',64)) CHECK(chain_hash ~ '^sha256:[0-9a-f]{64}$')
);
CREATE TABLE IF NOT EXISTS euresia_v496_lab.runs (
 run_id uuid PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES euresia_v496_lab.players(user_id),
 expected_steps uuid[] NOT NULL CHECK(cardinality(expected_steps)>0),
 content_release_id text NOT NULL CHECK(length(content_release_id)>0),
 model_version text NOT NULL CHECK(length(model_version)>0),
 config_hash text NOT NULL CHECK(config_hash ~ '^sha256:[0-9a-f]{64}$'),
 status text NOT NULL DEFAULT 'in_progress' CHECK(status IN ('in_progress','completed')),
 capture_outcome text NOT NULL DEFAULT 'pending' CHECK(capture_outcome IN ('pending','envelope_consistent','blocked_overlap')),
 completed_at timestamptz,
 UNIQUE(run_id,user_id),
 CHECK((status='completed')=(completed_at IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS euresia_v496_lab.events (
 event_id uuid PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES euresia_v496_lab.players(user_id),
 run_id uuid,
 kind text NOT NULL CHECK(kind IN ('mission_answer','diagnostic_answer','other_learning')),
 step_id uuid,
 revision bigint NOT NULL CHECK(revision>0),
 content_release_id text,
 presentation_hash text,
 payload_hash text NOT NULL CHECK(payload_hash ~ '^sha256:[0-9a-f]{64}$'),
 prev_chain_hash text NOT NULL CHECK(prev_chain_hash ~ '^sha256:[0-9a-f]{64}$'),
 chain_hash text NOT NULL CHECK(chain_hash ~ '^sha256:[0-9a-f]{64}$'),
 recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(user_id, revision),
 FOREIGN KEY(run_id,user_id) REFERENCES euresia_v496_lab.runs(run_id,user_id),
 CHECK((kind='mission_answer' AND run_id IS NOT NULL AND step_id IS NOT NULL
        AND content_release_id IS NOT NULL AND presentation_hash IS NOT NULL
        AND presentation_hash ~ '^sha256:[0-9a-f]{64}$')
    OR (kind<>'mission_answer' AND run_id IS NULL AND step_id IS NULL))
);
-- Deny row access by default even if someone accidentally exposes the private schema.
ALTER TABLE euresia_v496_lab.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE euresia_v496_lab.runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE euresia_v496_lab.events ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS v496_one_answer_per_step ON euresia_v496_lab.events(run_id,step_id)
 WHERE kind='mission_answer';
CREATE INDEX IF NOT EXISTS v496_user_event_revision ON euresia_v496_lab.events(user_id,revision);
CREATE TABLE IF NOT EXISTS euresia_v496_lab.snapshots (
 run_id uuid NOT NULL,
 user_id uuid NOT NULL,
 boundary text NOT NULL CHECK(boundary IN ('before','after')),
 revision bigint NOT NULL CHECK(revision>=0),
 chain_hash text NOT NULL CHECK(chain_hash ~ '^sha256:[0-9a-f]{64}$'),
 boundary_event_id uuid NOT NULL,
 content_release_id text NOT NULL,
 model_version text NOT NULL,
 config_hash text NOT NULL,
 captured_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 score numeric, -- ALWAYS NULL: scorer and causal attestation are NOT implemented here.
 PRIMARY KEY(run_id,boundary),
 FOREIGN KEY(run_id,user_id) REFERENCES euresia_v496_lab.runs(run_id,user_id),
 CHECK(score IS NULL)
);

ALTER TABLE euresia_v496_lab.snapshots ENABLE ROW LEVEL SECURITY;

-- Immutable event/snapshot receipts. Lab setup/teardown use DROP SCHEMA, not UPDATE.
CREATE OR REPLACE FUNCTION euresia_v496_lab.reject_change() RETURNS trigger
 LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 RAISE EXCEPTION 'V4.9.6 immutable ledger/snapshot: modification refused' USING ERRCODE='P0001';
END $fn$;
DROP TRIGGER IF EXISTS v496_events_immutable ON euresia_v496_lab.events;
CREATE TRIGGER v496_events_immutable BEFORE UPDATE OR DELETE ON euresia_v496_lab.events
 FOR EACH ROW EXECUTE FUNCTION euresia_v496_lab.reject_change();
DROP TRIGGER IF EXISTS v496_snapshots_immutable ON euresia_v496_lab.snapshots;
CREATE TRIGGER v496_snapshots_immutable BEFORE UPDATE OR DELETE ON euresia_v496_lab.snapshots
 FOR EACH ROW EXECUTE FUNCTION euresia_v496_lab.reject_change();

-- SHA-256 over canonically ordered fields. Internal consistency only (not HMAC/signature).
CREATE OR REPLACE FUNCTION euresia_v496_lab.advance_hash(
 p_previous text,p_user uuid,p_rev bigint,p_event uuid,p_kind text,
 p_run uuid,p_step uuid,p_payload text,p_release text,p_presentation text
) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT 'sha256:' || encode(sha256(convert_to(
  array_to_string(ARRAY[p_previous,p_user::text,p_rev::text,p_event::text,p_kind,
   COALESCE(p_run::text,'-'),COALESCE(p_step::text,'-'),p_payload,
   COALESCE(p_release,'-'),COALESCE(p_presentation,'-')], E'\x1f'), 'UTF8')), 'hex');
$fn$;

CREATE OR REPLACE FUNCTION euresia_v496_lab.register_player(p_user uuid) RETURNS text
 LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
BEGIN
 IF p_user IS NULL THEN RAISE EXCEPTION 'Player ID required' USING ERRCODE='P0001'; END IF;
 INSERT INTO euresia_v496_lab.players(user_id) VALUES(p_user) ON CONFLICT DO NOTHING;
 RETURN 'ok';
END $fn$;

CREATE OR REPLACE FUNCTION euresia_v496_lab.register_run(
 p_user uuid,p_run uuid,p_steps uuid[],p_release text,p_model text,p_config_hash text
) RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_existing euresia_v496_lab.runs%ROWTYPE; v_player euresia_v496_lab.players%ROWTYPE;
BEGIN
 IF p_user IS NULL OR p_run IS NULL OR p_steps IS NULL OR cardinality(p_steps)=0 OR
    (SELECT count(DISTINCT step_id) FROM unnest(p_steps) AS x(step_id)) <> cardinality(p_steps) OR
    array_position(p_steps, NULL::uuid) IS NOT NULL OR COALESCE(length(p_release),0)=0 OR
    COALESCE(length(p_model),0)=0 OR COALESCE(p_config_hash,'') !~ '^sha256:[0-9a-f]{64}$' THEN
   RAISE EXCEPTION 'Invalid run contract' USING ERRCODE='P0001';
 END IF;
 SELECT * INTO v_player FROM euresia_v496_lab.players WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown synthetic player' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_existing FROM euresia_v496_lab.runs WHERE run_id=p_run;
 IF FOUND THEN
   IF v_existing.user_id=p_user AND v_existing.expected_steps=p_steps AND
      v_existing.content_release_id=p_release AND v_existing.model_version=p_model AND v_existing.config_hash=p_config_hash
     THEN RETURN 'duplicate'; END IF;
   RAISE EXCEPTION 'Conflicting run registration' USING ERRCODE='P0001';
 END IF;
 INSERT INTO euresia_v496_lab.runs(run_id,user_id,expected_steps,content_release_id,model_version,config_hash)
 VALUES(p_run,p_user,p_steps,p_release,p_model,p_config_hash);
 RETURN 'created';
END $fn$;

CREATE OR REPLACE FUNCTION euresia_v496_lab.append_answer(
 p_user uuid,p_run uuid,p_event uuid,p_step uuid,p_release text,p_presentation_hash text,p_payload_hash text
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_player euresia_v496_lab.players%ROWTYPE; v_run euresia_v496_lab.runs%ROWTYPE;
 v_existing euresia_v496_lab.events%ROWTYPE; v_count integer; v_revision bigint; v_hash text;
BEGIN
 IF p_event IS NULL OR p_step IS NULL OR p_run IS NULL OR
    COALESCE(p_presentation_hash,'') !~ '^sha256:[0-9a-f]{64}$' OR
    COALESCE(p_payload_hash,'') !~ '^sha256:[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Missing immutable answer metadata' USING ERRCODE='P0001'; END IF;
 -- Global lock ordering: lock the synthetic player FIRST, run SECOND.
 SELECT * INTO v_player FROM euresia_v496_lab.players WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown player' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_run FROM euresia_v496_lab.runs WHERE run_id=p_run FOR UPDATE;
 IF NOT FOUND OR v_run.user_id<>p_user THEN RAISE EXCEPTION 'Run ownership mismatch' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_existing FROM euresia_v496_lab.events WHERE event_id=p_event;
 IF FOUND THEN
   IF v_existing.user_id=p_user AND v_existing.run_id=p_run AND v_existing.kind='mission_answer'
    AND v_existing.step_id=p_step AND v_existing.content_release_id=p_release
    AND v_existing.presentation_hash=p_presentation_hash AND v_existing.payload_hash=p_payload_hash THEN
      RETURN jsonb_build_object('duplicate',true,'revision',v_existing.revision,'provenance','sandbox_only');
   END IF;
   RAISE EXCEPTION 'Contradictory retry' USING ERRCODE='P0001';
 END IF;
 IF v_run.status<>'in_progress' THEN RAISE EXCEPTION 'Completed run cannot accept new answers' USING ERRCODE='P0001'; END IF;
 IF p_release<>v_run.content_release_id OR p_release IS NULL THEN
    RAISE EXCEPTION 'Content release mismatch' USING ERRCODE='P0001'; END IF;
 SELECT count(*) INTO v_count FROM euresia_v496_lab.events WHERE run_id=p_run AND kind='mission_answer';
 IF v_count >= cardinality(v_run.expected_steps) OR v_run.expected_steps[v_count+1] IS DISTINCT FROM p_step THEN
    RAISE EXCEPTION 'Unexpected or non-canonical step order' USING ERRCODE='P0001'; END IF;
 IF v_count=0 THEN
   INSERT INTO euresia_v496_lab.snapshots(run_id,user_id,boundary,revision,chain_hash,boundary_event_id,
            content_release_id,model_version,config_hash)
   VALUES(p_run,p_user,'before',v_player.revision,v_player.chain_hash,p_event,
          v_run.content_release_id,v_run.model_version,v_run.config_hash);
 END IF;
 v_revision := v_player.revision+1;
 v_hash := euresia_v496_lab.advance_hash(v_player.chain_hash,p_user,v_revision,p_event,'mission_answer',
                    p_run,p_step,p_payload_hash,p_release,p_presentation_hash);
 INSERT INTO euresia_v496_lab.events(event_id,user_id,run_id,kind,step_id,revision,content_release_id,
            presentation_hash,payload_hash,prev_chain_hash,chain_hash)
 VALUES(p_event,p_user,p_run,'mission_answer',p_step,v_revision,p_release,p_presentation_hash,
        p_payload_hash,v_player.chain_hash,v_hash);
 UPDATE euresia_v496_lab.players SET revision=v_revision,chain_hash=v_hash WHERE user_id=p_user;
 RETURN jsonb_build_object('duplicate',false,'revision',v_revision,'provenance','sandbox_only');
END $fn$;

CREATE OR REPLACE FUNCTION euresia_v496_lab.append_other(
 p_user uuid,p_event uuid,p_kind text,p_payload_hash text
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_player euresia_v496_lab.players%ROWTYPE; v_existing euresia_v496_lab.events%ROWTYPE;
 v_revision bigint; v_hash text;
BEGIN
 IF p_event IS NULL OR (p_kind IS NULL OR p_kind NOT IN ('diagnostic_answer','other_learning')) OR
   COALESCE(p_payload_hash,'') !~ '^sha256:[0-9a-f]{64}$' THEN
   RAISE EXCEPTION 'Invalid concurrent learning event' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_player FROM euresia_v496_lab.players WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown player' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_existing FROM euresia_v496_lab.events WHERE event_id=p_event;
 IF FOUND THEN
  IF v_existing.user_id=p_user AND v_existing.kind=p_kind AND v_existing.payload_hash=p_payload_hash THEN
   RETURN jsonb_build_object('duplicate',true,'revision',v_existing.revision,'provenance','sandbox_only');
  END IF;
  RAISE EXCEPTION 'Contradictory learning retry' USING ERRCODE='P0001';
 END IF;
 v_revision:=v_player.revision+1;
 v_hash:=euresia_v496_lab.advance_hash(v_player.chain_hash,p_user,v_revision,p_event,p_kind,
              NULL,NULL,p_payload_hash,NULL,NULL);
 INSERT INTO euresia_v496_lab.events(event_id,user_id,run_id,kind,step_id,revision,
             payload_hash,prev_chain_hash,chain_hash)
 VALUES(p_event,p_user,NULL,p_kind,NULL,v_revision,p_payload_hash,v_player.chain_hash,v_hash);
 UPDATE euresia_v496_lab.players SET revision=v_revision,chain_hash=v_hash WHERE user_id=p_user;
 RETURN jsonb_build_object('duplicate',false,'revision',v_revision,'provenance','sandbox_only');
END $fn$;

CREATE OR REPLACE FUNCTION euresia_v496_lab.finish_run(p_user uuid,p_run uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE v_player euresia_v496_lab.players%ROWTYPE; v_run euresia_v496_lab.runs%ROWTYPE;
 v_before euresia_v496_lab.snapshots%ROWTYPE; v_last euresia_v496_lab.events%ROWTYPE;
 v_count integer; v_foreign integer; v_outcome text;
BEGIN
 SELECT * INTO v_player FROM euresia_v496_lab.players WHERE user_id=p_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown player' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_run FROM euresia_v496_lab.runs WHERE run_id=p_run FOR UPDATE;
 IF NOT FOUND OR v_run.user_id<>p_user THEN RAISE EXCEPTION 'Run ownership mismatch' USING ERRCODE='P0001'; END IF;
 IF v_run.status='completed' THEN
   RETURN jsonb_build_object('duplicate',true,'outcome',v_run.capture_outcome,
          'historicallyAttested',false,'historicalDelta',NULL,'provenance','sandbox_only');
 END IF;
 SELECT * INTO v_before FROM euresia_v496_lab.snapshots WHERE run_id=p_run AND boundary='before';
 SELECT count(*) INTO v_count FROM euresia_v496_lab.events
    WHERE run_id=p_run AND kind='mission_answer';
 IF NOT FOUND OR v_count<>cardinality(v_run.expected_steps) OR v_before.run_id IS NULL THEN
   RAISE EXCEPTION 'Mission has incomplete canonical answers' USING ERRCODE='P0001'; END IF;
 SELECT * INTO v_last FROM euresia_v496_lab.events
    WHERE run_id=p_run AND kind='mission_answer' ORDER BY revision DESC LIMIT 1;
 SELECT count(*) INTO v_foreign FROM euresia_v496_lab.events
    WHERE user_id=p_user AND revision>v_before.revision AND revision<=v_player.revision
    AND (kind<>'mission_answer' OR run_id IS DISTINCT FROM p_run);
 v_outcome:=CASE WHEN v_foreign=0 AND v_last.revision=v_player.revision AND
                        (v_last.revision-v_before.revision)=v_count
               THEN 'envelope_consistent' ELSE 'blocked_overlap' END;
 INSERT INTO euresia_v496_lab.snapshots(run_id,user_id,boundary,revision,chain_hash,boundary_event_id,
          content_release_id,model_version,config_hash)
 VALUES(p_run,p_user,'after',v_player.revision,v_player.chain_hash,v_last.event_id,
        v_run.content_release_id,v_run.model_version,v_run.config_hash);
 UPDATE euresia_v496_lab.runs SET status='completed',capture_outcome=v_outcome,completed_at=clock_timestamp()
 WHERE run_id=p_run;
 RETURN jsonb_build_object('duplicate',false,'outcome',v_outcome,
       'historicallyAttested',false,'historicalDelta',NULL,'provenance','sandbox_only');
END $fn$;

-- No anonymous/authenticated access to schema, tables, or any functions.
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
