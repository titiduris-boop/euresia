-- EURÉSIA V4.9.6: isolated-only QA, always rolls back fixture rows.
-- PREREQUISITE: v496_isolated_lab.sql applied in a DISPOSABLE DB.
-- Do NOT run on production, even though this file ends with ROLLBACK.
\set ON_ERROR_STOP on
BEGIN;
-- QA-only trigger forces failure AFTER the before-snapshot INSERT but BEFORE event append.
-- Both the trigger and every test row are rolled back at the end of this script.
CREATE FUNCTION euresia_v496_lab.qa_reject_injected_event() RETURNS trigger
 LANGUAGE plpgsql AS $injected$
BEGIN
 IF NEW.payload_hash = ('sha256:' || repeat('f',64)) THEN
  RAISE EXCEPTION 'QA injected event failure' USING ERRCODE='P0001';
 END IF;
 RETURN NEW;
END $injected$;
CREATE TRIGGER v496_qa_reject BEFORE INSERT ON euresia_v496_lab.events
 FOR EACH ROW EXECUTE FUNCTION euresia_v496_lab.qa_reject_injected_event();
DO $qa$
DECLARE
 p uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
 other_player uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
 run_ok uuid := '11111111-1111-4111-8111-111111111111';
 run_overlap uuid := '22222222-2222-4222-8222-222222222222';
 run_fail uuid := '33333333-3333-4333-8333-333333333333';
 run_other uuid := '44444444-4444-4444-8444-444444444444';
 s1 uuid := '10000000-0000-4000-8000-000000000001';
 s2 uuid := '10000000-0000-4000-8000-000000000002';
 s3 uuid := '10000000-0000-4000-8000-000000000003';
 e1 uuid := '20000000-0000-4000-8000-000000000001';
 e2 uuid := '20000000-0000-4000-8000-000000000002';
 e3 uuid := '20000000-0000-4000-8000-000000000003';
 foreign_e uuid := '30000000-0000-4000-8000-000000000001';
 event_fail uuid := '30000000-0000-4000-8000-000000000002';
 rel text := 'synthetic-release-v496';
 cfg text := 'sha256:' || repeat('1',64);
 presentation text := 'sha256:' || repeat('2',64);
 payload text := 'sha256:' || repeat('3',64);
 response jsonb;
 rev_before bigint;
 count_snapshots int;
 refused boolean;
BEGIN
 PERFORM euresia_v496_lab.register_player(p);
 PERFORM euresia_v496_lab.register_player(other_player);
 IF euresia_v496_lab.register_run(p,run_ok,ARRAY[s1,s2,s3],rel,'v4.9.1-shadow',cfg)<>'created' THEN
  RAISE EXCEPTION 'Failed registration'; END IF;
 IF euresia_v496_lab.register_run(p,run_ok,ARRAY[s1,s2,s3],rel,'v4.9.1-shadow',cfg)<>'duplicate' THEN
  RAISE EXCEPTION 'Duplicate registration is not idempotent'; END IF;
 refused:=false;
 BEGIN
  PERFORM euresia_v496_lab.register_run(other_player,run_ok,ARRAY[s1,s2,s3],rel,'v4.9.1-shadow',cfg);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN refused:=true;
 END;
 IF NOT refused THEN RAISE EXCEPTION 'Cross-owner registration accepted'; END IF;

 response:=euresia_v496_lab.append_answer(p,run_ok,e1,s1,rel,presentation,payload);
 IF (response->>'duplicate')::boolean OR (response->>'revision')::int<>1 THEN
  RAISE EXCEPTION 'First answer not authoritative'; END IF;
 SELECT revision INTO rev_before FROM euresia_v496_lab.snapshots WHERE run_id=run_ok AND boundary='before';
 IF rev_before<>0 THEN RAISE EXCEPTION 'Before snapshot not at original revision'; END IF;
 response:=euresia_v496_lab.append_answer(p,run_ok,e1,s1,rel,presentation,payload);
 IF NOT (response->>'duplicate')::boolean THEN RAISE EXCEPTION 'Retry double-counted'; END IF;
 SELECT revision INTO rev_before FROM euresia_v496_lab.players WHERE user_id=p;
 IF rev_before<>1 THEN RAISE EXCEPTION 'Retry advanced revision'; END IF;

 refused:=false;
 BEGIN
  PERFORM euresia_v496_lab.append_answer(p,run_ok,e1,s1,rel,presentation,'sha256:'||repeat('4',64));
 EXCEPTION WHEN SQLSTATE 'P0001' THEN refused:=true;
 END;
 IF NOT refused THEN RAISE EXCEPTION 'Contradictory retry accepted'; END IF;
 refused:=false;
 BEGIN
  PERFORM euresia_v496_lab.append_answer(p,run_ok,e2,s3,rel,presentation,payload);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN refused:=true;
 END;
 IF NOT refused THEN RAISE EXCEPTION 'Out-of-order canonical step accepted'; END IF;
 refused:=false;
 BEGIN
  PERFORM euresia_v496_lab.append_answer(other_player,run_ok,e2,s2,rel,presentation,payload);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN refused:=true;
 END;
 IF NOT refused THEN RAISE EXCEPTION 'Run IDOR accepted'; END IF;
 refused:=false;
 BEGIN
  PERFORM euresia_v496_lab.append_answer(p,run_ok,e2,s2,'bad-release',presentation,payload);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN refused:=true;
 END;
 IF NOT refused THEN RAISE EXCEPTION 'Content version mismatch accepted'; END IF;
 refused:=false;
 BEGIN
  PERFORM euresia_v496_lab.append_answer(p,run_ok,e2,s2,rel,NULL,payload);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN refused:=true;
 END;
 IF NOT refused THEN RAISE EXCEPTION 'Missing presentation fingerprint accepted'; END IF;

 PERFORM euresia_v496_lab.append_answer(p,run_ok,e2,s2,rel,presentation,payload);
 PERFORM euresia_v496_lab.append_answer(p,run_ok,e3,s3,rel,presentation,payload);
 response:=euresia_v496_lab.finish_run(p,run_ok);
 IF response->>'outcome'<>'envelope_consistent' OR jsonb_typeof(response->'historicalDelta')<>'null' OR
    (response->>'historicallyAttested')::boolean THEN
  RAISE EXCEPTION 'Complete case incorrectly attested'; END IF;
 response:=euresia_v496_lab.finish_run(p,run_ok);
 IF NOT (response->>'duplicate')::boolean THEN RAISE EXCEPTION 'Completion not idempotent'; END IF;
 response:=euresia_v496_lab.append_answer(p,run_ok,e1,s1,rel,presentation,payload);
 IF NOT (response->>'duplicate')::boolean THEN RAISE EXCEPTION 'Completed mission identical retry not idempotent'; END IF;
 refused:=false;
 BEGIN
  PERFORM euresia_v496_lab.append_answer(p,run_ok,'40000000-0000-4000-8000-000000000001',s3,rel,presentation,payload);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN refused:=true;
 END;
 IF NOT refused THEN RAISE EXCEPTION 'New answer accepted after completion'; END IF;

 PERFORM euresia_v496_lab.register_run(p,run_overlap,ARRAY[s1,s2],rel,'v4.9.1-shadow',cfg);
 PERFORM euresia_v496_lab.append_answer(p,run_overlap,'50000000-0000-4000-8000-000000000001',s1,rel,presentation,payload);
 PERFORM euresia_v496_lab.append_other(p,foreign_e,'diagnostic_answer',payload);
 PERFORM euresia_v496_lab.append_answer(p,run_overlap,'50000000-0000-4000-8000-000000000002',s2,rel,presentation,payload);
 response:=euresia_v496_lab.finish_run(p,run_overlap);
 IF response->>'outcome'<>'blocked_overlap' OR (response->>'historicallyAttested')::boolean THEN
  RAISE EXCEPTION 'Overlapping diagnostic should fail closed'; END IF;

 -- Inject failure AFTER the BEFORE snapshot insert; the function must roll back both writes.
 PERFORM euresia_v496_lab.register_run(p,run_fail,ARRAY[s1],rel,'v4.9.1-shadow',cfg);
 SELECT revision INTO rev_before FROM euresia_v496_lab.players WHERE user_id=p;
 refused:=false;
 BEGIN
  PERFORM euresia_v496_lab.append_answer(p,run_fail,event_fail,s1,rel,presentation, 'sha256:'||repeat('f',64));
 EXCEPTION WHEN SQLSTATE 'P0001' THEN refused:=true;
 END;
 -- The injected event INSERT exception must roll back its preceding BEFORE snapshot write.
 IF NOT refused THEN RAISE EXCEPTION 'Collision not rejected'; END IF;
 SELECT count(*) INTO count_snapshots FROM euresia_v496_lab.snapshots WHERE run_id=run_fail;
 IF count_snapshots<>0 THEN RAISE EXCEPTION 'Rejected event persisted snapshot'; END IF;
 IF (SELECT revision FROM euresia_v496_lab.players WHERE user_id=p)<>rev_before THEN
  RAISE EXCEPTION 'Rejected event altered user revision'; END IF;

 -- Cross-player isolated revisions and forbidden direct ledger mutations.
 PERFORM euresia_v496_lab.register_run(other_player,run_other,ARRAY[s1],rel,'v4.9.1-shadow',cfg);
 PERFORM euresia_v496_lab.append_answer(other_player,run_other,'60000000-0000-4000-8000-000000000001',s1,rel,presentation,payload);
 IF (SELECT revision FROM euresia_v496_lab.players WHERE user_id=other_player)<>1 THEN
  RAISE EXCEPTION 'Player revision isolation failed'; END IF;
 refused:=false;
 BEGIN
  DELETE FROM euresia_v496_lab.events WHERE event_id=e1;
 EXCEPTION WHEN SQLSTATE 'P0001' THEN refused:=true;
 END;
 IF NOT refused THEN RAISE EXCEPTION 'Direct event delete accepted'; END IF;
 refused:=false;
 BEGIN
  UPDATE euresia_v496_lab.snapshots SET revision=999 WHERE run_id=run_ok AND boundary='before';
 EXCEPTION WHEN SQLSTATE 'P0001' THEN refused:=true;
 END;
 IF NOT refused THEN RAISE EXCEPTION 'Snapshot mutation accepted'; END IF;
 RAISE NOTICE 'PASS V4.9.6 isolated PG checks: serialization envelope, canonical order, ownership, version, immutable snapshots, retries and diagnostic overlap';
END $qa$;
ROLLBACK;
