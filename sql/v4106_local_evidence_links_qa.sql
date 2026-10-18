-- V4.10.6: all rows and injected-failure trigger are ROLLED BACK.
\set ON_ERROR_STOP on
BEGIN;
CREATE FUNCTION euresia_v496_lab.v4106_inject_link_failure() RETURNS trigger
 LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 IF NEW.payload_hash='sha256:'||repeat('f',64) THEN
   RAISE EXCEPTION 'Synthetic failure in evidence-link insertion' USING ERRCODE='P0001';
 END IF;
 RETURN NEW;
END $fn$;
CREATE TRIGGER v4106_injected_link_failure BEFORE INSERT
 ON euresia_v496_lab.answer_evidence_links_v4106
 FOR EACH ROW EXECUTE FUNCTION euresia_v496_lab.v4106_inject_link_failure();

DO $qa$
DECLARE
 player uuid := 'a6000000-0000-4000-8000-000000000001';
 intruder uuid := 'a6000000-0000-4000-8000-000000000002';
 run uuid := 'b6000000-0000-4000-8000-000000000001';
 s1 uuid := 'c6000000-0000-4000-8000-000000000001';
 s2 uuid := 'c6000000-0000-4000-8000-000000000002';
 i1 uuid := 'd6000000-0000-4000-8000-000000000001';
 i2 uuid := 'd6000000-0000-4000-8000-000000000002';
 p1 uuid := 'e6000000-0000-4000-8000-000000000001';
 p2 uuid := 'e6000000-0000-4000-8000-000000000002';
 a1 uuid := 'f6000000-0000-4000-8000-000000000001';
 a2 uuid := 'f6000000-0000-4000-8000-000000000002';
 a3 uuid := 'f6000000-0000-4000-8000-000000000003';
 good text := 'sha256:'||repeat('3',64);
 bad text := 'sha256:'||repeat('f',64);
 v_receipt jsonb; v_rev bigint; v_refused boolean;
BEGIN
 PERFORM euresia_v496_lab.register_player(player);
 PERFORM euresia_v496_lab.register_player(intruder);
 PERFORM euresia_v496_lab.register_run(player,run,ARRAY[s1,s2],'lab-v4106','shadow-local',
   'sha256:'||repeat('1',64));
 INSERT INTO euresia_v496_lab.catalogue_versions_v4104(release_id,interaction_id,interaction_type,prompt,options)
 VALUES('lab-v4106',i1,'qcm','Question V4.10.6 de test',
   '[{"id":"b","label":"Option B"},{"id":"a","label":"Option A"}]'::jsonb),
   ('lab-v4106',i2,'true_false','Question booléenne','[]'::jsonb);
 PERFORM euresia_v496_lab.map_question_v4104(player,run,s1,i1);
 PERFORM euresia_v496_lab.map_question_v4104(player,run,s2,i2);
 v_refused:=false;
 BEGIN
   PERFORM euresia_v496_lab.issue_next_presentation_v4106(player,run,s2,p2);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
 IF NOT v_refused THEN RAISE EXCEPTION 'Future question issued early'; END IF;
 v_refused:=false;
 BEGIN
   PERFORM euresia_v496_lab.issue_next_presentation_v4106(intruder,run,s1,p1);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
 IF NOT v_refused THEN RAISE EXCEPTION 'Foreign actor issued receipt'; END IF;
 v_receipt:=euresia_v496_lab.issue_next_presentation_v4106(player,run,s1,p1);
 IF v_receipt->>'duplicate'<>'false' OR
    v_receipt->'publicRender'->'options'->0->>'id'<>'b' OR
    v_receipt->>'browserDisplayAttested'<>'false' THEN
   RAISE EXCEPTION 'Public option order or attribution wrong'; END IF;
 IF (euresia_v496_lab.issue_next_presentation_v4106(player,run,s1,p1)->>'duplicate')<>'true'
 THEN RAISE EXCEPTION 'Repeat issue must be idempotent'; END IF;
 v_refused:=false;
 BEGIN
   PERFORM euresia_v496_lab.submit_linked_answer_v4106(player,run,a2,s2,p2,good);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
 IF NOT v_refused THEN RAISE EXCEPTION 'Answer without persisted presentation accepted'; END IF;
 v_receipt:=euresia_v496_lab.submit_linked_answer_v4106(player,run,a1,s1,p1,good);
 IF v_receipt->>'duplicate'<>'false' OR v_receipt->>'evidenceLinkPersisted'<>'true' OR
    v_receipt->>'scoreComputed'<>'false' OR v_receipt->>'historicallyAttested'<>'false' THEN
   RAISE EXCEPTION 'Canonical/ledger/binding did not commit together'; END IF;
 IF (euresia_v496_lab.submit_linked_answer_v4106(player,run,a1,s1,p1,good)->>'duplicate')<>'true'
 THEN RAISE EXCEPTION 'Answer replay not idempotent'; END IF;
 v_refused:=false;
 BEGIN
   PERFORM euresia_v496_lab.submit_linked_answer_v4106(player,run,a1,s1,p1,bad);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
 IF NOT v_refused THEN RAISE EXCEPTION 'Contradictory replay allowed'; END IF;
 IF (SELECT count(*) FROM euresia_v496_lab.answer_evidence_links_v4106 WHERE run_id=run)<>1 THEN
    RAISE EXCEPTION 'Evidence link first receipt mismatch'; END IF;
 v_receipt:=euresia_v496_lab.issue_next_presentation_v4106(player,run,s2,p2);
 IF v_receipt->>'duplicate'<>'false' THEN RAISE EXCEPTION 'Second step could not be issued'; END IF;
 SELECT revision INTO v_rev FROM euresia_v496_lab.players WHERE user_id=player;
 v_refused:=false;
 BEGIN
   PERFORM euresia_v496_lab.submit_linked_answer_v4106(player,run,a3,s2,p2,bad);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
 IF NOT v_refused THEN RAISE EXCEPTION 'Synthetic evidence-link failure did not abort'; END IF;
 IF (SELECT count(*) FROM euresia_v496_lab.events WHERE event_id=a3)<>0 OR
    (SELECT count(*) FROM euresia_v496_lab.canonical_attempts_v4102 WHERE attempt_id=a3)<>0 OR
    (SELECT count(*) FROM euresia_v496_lab.answer_evidence_links_v4106 WHERE attempt_id=a3)<>0 OR
    (SELECT revision FROM euresia_v496_lab.players WHERE user_id=player)<>v_rev THEN
    RAISE EXCEPTION 'Canonical or chain mutated after link failure'; END IF;
 v_refused:=false;
 BEGIN
   PERFORM euresia_v496_lab.finish_linked_run_v4106(player,run);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
 IF NOT v_refused THEN RAISE EXCEPTION 'Incomplete run finalized'; END IF;
 PERFORM euresia_v496_lab.submit_linked_answer_v4106(player,run,a2,s2,p2,good);
 v_receipt:=euresia_v496_lab.audit_linked_run_v4106(player,run);
 IF v_receipt->>'evidenceLinksComplete'<>'true' OR
    v_receipt->>'matchingChains'<>'2' THEN RAISE EXCEPTION 'Audit before close failed'; END IF;
 v_receipt:=euresia_v496_lab.finish_linked_run_v4106(player,run);
 IF v_receipt->>'outcome'<>'envelope_consistent' OR
    v_receipt->>'historicallyAttested'<>'false' OR
    (SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id=run)<>2 THEN
    RAISE EXCEPTION 'Linked finish wrongly attested or incomplete'; END IF;
 IF (euresia_v496_lab.issue_next_presentation_v4106(player,run,s1,p1)->>'duplicate')<>'true'
 THEN RAISE EXCEPTION 'Old receipt unreadable after close'; END IF;
 IF (euresia_v496_lab.submit_linked_answer_v4106(player,run,a1,s1,p1,good)->>'duplicate')<>'true'
 THEN RAISE EXCEPTION 'Old answer duplicate rejected after close'; END IF;
 v_refused:=false;
 BEGIN
   UPDATE euresia_v496_lab.answer_evidence_links_v4106 SET payload_hash=bad WHERE attempt_id=a1;
 EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
 IF NOT v_refused THEN RAISE EXCEPTION 'Evidence link mutable'; END IF;
 RAISE NOTICE 'PASS V4.10.6 linked PostgreSQL QA: ordered server receipts, atomic answer+link rollback, idempotence, history not attested';
END $qa$;
ROLLBACK;
