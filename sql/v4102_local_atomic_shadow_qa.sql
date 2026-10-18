-- V4.10.2 rollback-only QA: isolated PostgreSQL after v496 + bridge.
\set ON_ERROR_STOP on
BEGIN;
CREATE FUNCTION euresia_v496_lab.v4102_reject_canonical_fixture() RETURNS trigger
LANGUAGE plpgsql AS $trigger$
BEGIN
  IF NEW.payload_hash=('sha256:'||repeat('f',64)) THEN
    RAISE EXCEPTION 'Synthetic canonical failure' USING ERRCODE='P0001';
  END IF;
  RETURN NEW;
END $trigger$;
CREATE TRIGGER v4102_qa_fail BEFORE INSERT
ON euresia_v496_lab.canonical_attempts_v4102
FOR EACH ROW EXECUTE FUNCTION euresia_v496_lab.v4102_reject_canonical_fixture();

DO $qa$
DECLARE
  player uuid := 'a1000000-0000-4000-8000-000000000001';
  stranger uuid := 'b1000000-0000-4000-8000-000000000001';
  run uuid := 'c1000000-0000-4000-8000-000000000001';
  failed_run uuid := 'c1000000-0000-4000-8000-000000000002';
  step1 uuid := 'd1000000-0000-4000-8000-000000000001';
  step2 uuid := 'd1000000-0000-4000-8000-000000000002';
  event1 uuid := 'e1000000-0000-4000-8000-000000000001';
  event2 uuid := 'e1000000-0000-4000-8000-000000000002';
  failed_event uuid := 'e1000000-0000-4000-8000-000000000003';
  release text := 'sandbox-v4102';
  model text := 'v4.9.1-shadow-only';
  config text := 'sha256:'||repeat('1',64);
  presentation text := 'sha256:'||repeat('2',64);
  payload text := 'sha256:'||repeat('3',64);
  v_result jsonb;
  refused boolean;
  revision_before bigint;
BEGIN
  PERFORM euresia_v496_lab.register_player(player);
  PERFORM euresia_v496_lab.register_player(stranger);
  PERFORM euresia_v496_lab.register_run(player,run,ARRAY[step1,step2],release,model,config);
  v_result := euresia_v496_lab.submit_canonical_with_shadow_v4102(
    player,run,event1,step1,release,presentation,payload
  );
  IF (v_result->>'duplicate')::boolean OR NOT (v_result->>'canonicalPersisted')::boolean OR
    (v_result->>'historicallyAttested')::boolean OR
    jsonb_typeof(v_result->'historicalDelta')<>'null' THEN
    RAISE EXCEPTION 'Initial dual-write incorrectly represented'; END IF;
  IF (SELECT count(*) FROM euresia_v496_lab.events WHERE event_id=event1)<>1 OR
     (SELECT count(*) FROM euresia_v496_lab.canonical_attempts_v4102 WHERE attempt_id=event1)<>1 OR
     (SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id=run AND boundary='before')<>1 THEN
    RAISE EXCEPTION 'Atomic canonical+shadow insert incomplete'; END IF;
  v_result := euresia_v496_lab.submit_canonical_with_shadow_v4102(
    player,run,event1,step1,release,presentation,payload
  );
  IF NOT (v_result->>'duplicate')::boolean THEN RAISE EXCEPTION 'Identical replay not idempotent'; END IF;
  IF (SELECT revision FROM euresia_v496_lab.players WHERE user_id=player)<>1 THEN
    RAISE EXCEPTION 'Duplicate advanced learning revision'; END IF;
  refused := false;
  BEGIN
    PERFORM euresia_v496_lab.submit_canonical_with_shadow_v4102(
      stranger,run,event1,step1,release,presentation,payload
    );
  EXCEPTION WHEN SQLSTATE 'P0001' THEN refused := true;
  END;
  IF NOT refused THEN RAISE EXCEPTION 'Cross-user replay accepted'; END IF;
  refused := false;
  BEGIN
    PERFORM euresia_v496_lab.submit_canonical_with_shadow_v4102(
      player,run,event1,step1,release,presentation,'sha256:'||repeat('4',64)
    );
  EXCEPTION WHEN SQLSTATE 'P0001' THEN refused := true;
  END;
  IF NOT refused THEN RAISE EXCEPTION 'Contradictory replay accepted'; END IF;
  PERFORM euresia_v496_lab.submit_canonical_with_shadow_v4102(
    player,run,event2,step2,release,presentation,payload
  );
  v_result := euresia_v496_lab.finish_run(player,run);
  IF v_result->>'outcome'<>'envelope_consistent' OR
     (v_result->>'historicallyAttested')::boolean THEN
    RAISE EXCEPTION 'Completion attested something it cannot prove'; END IF;
  IF (SELECT count(*) FROM euresia_v496_lab.canonical_attempts_v4102 WHERE run_id=run)<>2 OR
     (SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id=run)<>2 THEN
    RAISE EXCEPTION 'Completion dropped a receipt'; END IF;

  PERFORM euresia_v496_lab.register_run(
    player,failed_run,ARRAY[step1],release,model,config
  );
  SELECT revision INTO revision_before FROM euresia_v496_lab.players WHERE user_id=player;
  refused := false;
  BEGIN
    PERFORM euresia_v496_lab.submit_canonical_with_shadow_v4102(
      player,failed_run,failed_event,step1,release,presentation,'sha256:'||repeat('f',64)
    );
  EXCEPTION WHEN SQLSTATE 'P0001' THEN refused := true;
  END;
  IF NOT refused THEN RAISE EXCEPTION 'Injected failure accepted'; END IF;
  IF (SELECT count(*) FROM euresia_v496_lab.events WHERE event_id=failed_event)<>0 OR
     (SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id=failed_run)<>0 OR
     (SELECT count(*) FROM euresia_v496_lab.canonical_attempts_v4102 WHERE run_id=failed_run)<>0 OR
     (SELECT revision FROM euresia_v496_lab.players WHERE user_id=player)<>revision_before THEN
     RAISE EXCEPTION 'Atomic rollback failed; partial receipt persisted'; END IF;

  refused := false;
  BEGIN
    DELETE FROM euresia_v496_lab.canonical_attempts_v4102 WHERE attempt_id=event1;
  EXCEPTION WHEN SQLSTATE 'P0001' THEN refused := true;
  END;
  IF NOT refused THEN RAISE EXCEPTION 'Canonical receipt should be immutable'; END IF;
  RAISE NOTICE 'PASS V4.10.2: atomic canonical+shadow, rollback on failure, idempotence, ownership, immutability';
END $qa$;
ROLLBACK;
