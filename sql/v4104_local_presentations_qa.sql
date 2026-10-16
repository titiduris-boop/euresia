-- V4.10.4 LOCAL SANDBOX QA. Everything in this file is rolled back.
\set ON_ERROR_STOP on
BEGIN;
CREATE OR REPLACE FUNCTION euresia_v496_lab.v4104_injected_failure() RETURNS trigger
 LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 IF NEW.payload_hash=('sha256:'||repeat('f',64)) THEN
   RAISE EXCEPTION 'Synthetic canonical insert aborted' USING ERRCODE='P0001'; END IF;
 RETURN NEW;
END $fn$;
CREATE TRIGGER v4104_fail_canonical BEFORE INSERT
 ON euresia_v496_lab.canonical_attempts_v4102
 FOR EACH ROW EXECUTE FUNCTION euresia_v496_lab.v4104_injected_failure();

DO $qa$
DECLARE
  player uuid := 'a4000000-0000-4000-8000-000000000001';
  intruder uuid := 'a4000000-0000-4000-8000-000000000002';
  run uuid := 'b4000000-0000-4000-8000-000000000001';
  s1 uuid := 'c4000000-0000-4000-8000-000000000001';
  s2 uuid := 'c4000000-0000-4000-8000-000000000002';
  i1 uuid := 'd4000000-0000-4000-8000-000000000001';
  i2 uuid := 'd4000000-0000-4000-8000-000000000002';
  presentation1 uuid := 'e4000000-0000-4000-8000-000000000001';
  presentation2 uuid := 'e4000000-0000-4000-8000-000000000002';
  event1 uuid := 'f4000000-0000-4000-8000-000000000001';
  event2 uuid := 'f4000000-0000-4000-8000-000000000002';
  bad_event uuid := 'f4000000-0000-4000-8000-000000000003';
  release text := 'lab-v4104';
  v_issue jsonb;
  v_ans jsonb;
  v_refused boolean;
  v_rev bigint;
  payload_ok text := 'sha256:'||repeat('3',64);
  payload_fail text := 'sha256:'||repeat('f',64);
BEGIN
  PERFORM euresia_v496_lab.register_player(player);
  PERFORM euresia_v496_lab.register_player(intruder);
  PERFORM euresia_v496_lab.register_run(player,run,ARRAY[s1,s2],release,
     'shadow-draft','sha256:'||repeat('1',64));
  INSERT INTO euresia_v496_lab.catalogue_versions_v4104
      (release_id,interaction_id,interaction_type,prompt,options) VALUES
     (release,i1,'qcm','Quelle option est la bonne ?',
         '[{"id":"a","label":"Première"},{"id":"b","label":"Deuxième"},{"id":"c","label":"Troisième"}]'::jsonb),
     (release,i2,'true_false','Le ciel est-il bleu ?','[]'::jsonb);
  PERFORM euresia_v496_lab.map_question_v4104(player,run,s1,i1);
  PERFORM euresia_v496_lab.map_question_v4104(player,run,s2,i2);

  -- No answer may exist without a real persisted presentation.
  v_refused:=false;
  BEGIN
   PERFORM euresia_v496_lab.submit_presented_answer_v4104(
     player,run,event1,s1,presentation1,payload_ok);
  EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
  IF NOT v_refused THEN RAISE EXCEPTION 'Answer accepted without presentation'; END IF;

  v_issue := euresia_v496_lab.issue_presentation_v4104(player,run,s1,presentation1);
  IF (v_issue->>'duplicate')::boolean OR
    v_issue->>'serverPrepared'<>'true' OR v_issue->>'browserDisplayAttested'<>'false' OR
    v_issue->'publicRender'->>'prompt'<>'Quelle option est la bonne ?' OR
    v_issue->'publicRender'->'options'->0->>'id'<>'a' OR
    v_issue->'publicRender'->'options'->1->>'id'<>'b' THEN
    RAISE EXCEPTION 'Public snapshot not ordered or claims browser display'; END IF;
  IF v_issue->>'hash'<>('sha256:'||encode(sha256(
    convert_to((v_issue->'publicRender')::text,'UTF8')),'hex')) THEN
    RAISE EXCEPTION 'Saved render digest is invalid'; END IF;
  IF NOT (euresia_v496_lab.issue_presentation_v4104(
     player,run,s1,presentation1)->>'duplicate')::boolean THEN
    RAISE EXCEPTION 'Presentation retry not idempotent'; END IF;
  v_refused:=false;
  BEGIN
   PERFORM euresia_v496_lab.issue_presentation_v4104(player,run,s1,presentation2);
  EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
  IF NOT v_refused THEN RAISE EXCEPTION 'Contradictory presentation retry accepted'; END IF;

  v_refused:=false;
  BEGIN
   PERFORM euresia_v496_lab.issue_presentation_v4104(intruder,run,s1,presentation1);
  EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
  IF NOT v_refused THEN RAISE EXCEPTION 'Foreign player issued a presentation'; END IF;

  v_refused:=false;
  BEGIN
   PERFORM euresia_v496_lab.submit_presented_answer_v4104(player,run,event1,s2,presentation1,payload_ok);
  EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
  IF NOT v_refused THEN RAISE EXCEPTION 'Presentation can be rebound to another step'; END IF;

  v_ans := euresia_v496_lab.submit_presented_answer_v4104(
    player,run,event1,s1,presentation1,payload_ok);
  IF (v_ans->>'duplicate')::boolean OR
    v_ans->>'serverPresentationPersisted'<>'true' OR
    v_ans->>'scoreComputed'<>'false' OR
    v_ans->>'historicallyAttested'<>'false' THEN
     RAISE EXCEPTION 'Initial answer falsely attested'; END IF;
  IF NOT (euresia_v496_lab.submit_presented_answer_v4104(
    player,run,event1,s1,presentation1,payload_ok)->>'duplicate')::boolean THEN
     RAISE EXCEPTION 'Idempotent answer replay failed'; END IF;
  IF (SELECT count(*) FROM euresia_v496_lab.events WHERE event_id=event1)<>1 OR
     (SELECT count(*) FROM euresia_v496_lab.canonical_attempts_v4102 WHERE attempt_id=event1)<>1 THEN
     RAISE EXCEPTION 'Atomic answer/ledger mismatch'; END IF;

  PERFORM euresia_v496_lab.issue_presentation_v4104(player,run,s2,presentation2);
  SELECT revision INTO v_rev FROM euresia_v496_lab.players WHERE user_id=player;
  v_refused:=false;
  BEGIN
   PERFORM euresia_v496_lab.submit_presented_answer_v4104(
     player,run,bad_event,s2,presentation2,payload_fail);
  EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
  IF NOT v_refused THEN RAISE EXCEPTION 'Synthetic failure did not abort'; END IF;
  IF (SELECT count(*) FROM euresia_v496_lab.events WHERE event_id=bad_event)<>0 OR
     (SELECT count(*) FROM euresia_v496_lab.canonical_attempts_v4102 WHERE attempt_id=bad_event)<>0 OR
     (SELECT revision FROM euresia_v496_lab.players WHERE user_id=player)<>v_rev THEN
       RAISE EXCEPTION 'Partial transaction persisted after failure'; END IF;
  -- Modifying the recorded public render after issue is forbidden.
  v_refused:=false;
  BEGIN
   UPDATE euresia_v496_lab.presentations_v4104 SET public_render='{}'::jsonb
    WHERE presentation_id=presentation1;
  EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
  IF NOT v_refused THEN RAISE EXCEPTION 'Public render mutated after issuance'; END IF;
  v_refused:=false;
  BEGIN
   UPDATE euresia_v496_lab.catalogue_versions_v4104 SET prompt='New prompt'
     WHERE release_id=release AND interaction_id=i1;
  EXCEPTION WHEN SQLSTATE 'P0001' THEN v_refused:=true; END;
  IF NOT v_refused THEN RAISE EXCEPTION 'Catalogue version modified after issuance'; END IF;

  PERFORM euresia_v496_lab.submit_presented_answer_v4104(player,run,event2,s2,presentation2,payload_ok);
  v_ans := euresia_v496_lab.finish_run(player,run);
  IF v_ans->>'outcome'<>'envelope_consistent' OR
     v_ans->>'historicallyAttested'<>'false' OR
     (SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id=run)<>2 THEN
    RAISE EXCEPTION 'Mission completion incorrectly attested'; END IF;
  RAISE NOTICE 'PASS V4.10.4: ordered server render, immutable content, owner, step, idempotence, atomic rollback; browser display NOT attested';
END $qa$;
ROLLBACK;
