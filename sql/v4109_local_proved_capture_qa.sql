-- V4.10.9. All synthetic fixture rows and failure triggers roll back.
\set ON_ERROR_STOP on
BEGIN;
CREATE FUNCTION euresia_v496_lab.v4109_inject_bad_proof() RETURNS trigger
 LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 IF NEW.presentation_id='e9000000-0000-4000-8000-000000000099'::uuid THEN
   RAISE EXCEPTION 'Injected proof insert failure' USING ERRCODE='P0001';
 END IF;
 RETURN NEW;
END $fn$;
CREATE TRIGGER v4109_test_injected_proof BEFORE INSERT
 ON euresia_v496_lab.proved_presentations_v4109 FOR EACH ROW
 EXECUTE FUNCTION euresia_v496_lab.v4109_inject_bad_proof();

CREATE FUNCTION euresia_v496_lab.v4109_inject_bad_link() RETURNS trigger
 LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 IF NEW.payload_hash='sha256:'||repeat('f',64) THEN
   RAISE EXCEPTION 'Injected canonical evidence-link failure' USING ERRCODE='P0001';
 END IF;
 RETURN NEW;
END $fn$;
CREATE TRIGGER v4109_test_injected_link BEFORE INSERT
 ON euresia_v496_lab.answer_evidence_links_v4106 FOR EACH ROW
 EXECUTE FUNCTION euresia_v496_lab.v4109_inject_bad_link();

DO $qa$
DECLARE
 actor uuid:='a9000000-0000-4000-8000-000000000001';
 intruder uuid:='a9000000-0000-4000-8000-000000000002';
 run uuid:='b9000000-0000-4000-8000-000000000001';
 s1 uuid:='c9000000-0000-4000-8000-000000000001';
 s2 uuid:='c9000000-0000-4000-8000-000000000002';
 i1 uuid:='d9000000-0000-4000-8000-000000000001';
 i2 uuid:='d9000000-0000-4000-8000-000000000002';
 p1 uuid:='e9000000-0000-4000-8000-000000000001';
 p2 uuid:='e9000000-0000-4000-8000-000000000002';
 bad_p uuid:='e9000000-0000-4000-8000-000000000099';
 a1 uuid:='f9000000-0000-4000-8000-000000000001';
 a2 uuid:='f9000000-0000-4000-8000-000000000002';
 bad_a uuid:='f9000000-0000-4000-8000-000000000099';
 legacy_run uuid:='b9000000-0000-4000-8000-000000000003';
 legacy_step uuid:='c9000000-0000-4000-8000-000000000003';
 legacy_i uuid:='d9000000-0000-4000-8000-000000000003';
 legacy_p uuid:='e9000000-0000-4000-8000-000000000003';
 good text:='sha256:'||repeat('3',64);
 bad text:='sha256:'||repeat('f',64);
 rec jsonb; audit jsonb; denied boolean; rev bigint;
BEGIN
 PERFORM euresia_v496_lab.register_player(actor);
 PERFORM euresia_v496_lab.register_player(intruder);
 PERFORM euresia_v496_lab.register_run(actor,run,ARRAY[s1,s2],'lab-v4109','v4109-local',
    'sha256:'||repeat('1',64));
 INSERT INTO euresia_v496_lab.catalogue_versions_v4104(
     release_id,interaction_id,interaction_type,prompt,options)
 VALUES
 ('lab-v4109',i1,'qcm','Test V4.10.9 : ordonner le contenu',
   '[{"id":"b","label":"Deuxieme"},{"id":"a","label":"Premier"}]'::jsonb),
 ('lab-v4109',i2,'true_false','Test V4.10.9 : nouvelle question','[]'::jsonb);
 PERFORM euresia_v496_lab.map_question_v4104(actor,run,s1,i1);
 PERFORM euresia_v496_lab.map_question_v4104(actor,run,s2,i2);

 denied:=false;
 BEGIN
   PERFORM euresia_v496_lab.issue_proved_presentation_v4109(actor,run,s1,p1);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN denied:=true; END;
 IF NOT denied OR (SELECT count(*) FROM euresia_v496_lab.presentations_v4104 WHERE run_id=run)<>0 THEN
   RAISE EXCEPTION 'Missing trusted difficulty did not atomically roll back presentation';
 END IF;
 INSERT INTO euresia_v496_lab.public_difficulties_v4107(
     release_id,interaction_id,base_difficulty)
 VALUES ('lab-v4109',i1,2),('lab-v4109',i2,3);

 denied:=false;
 BEGIN
  PERFORM euresia_v496_lab.issue_proved_presentation_v4109(actor,run,s2,p2);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Future step issued prematurely'; END IF;
 denied:=false;
 BEGIN
  PERFORM euresia_v496_lab.issue_proved_presentation_v4109(intruder,run,s1,p1);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Intruder issued another player proof'; END IF;

 denied:=false;
 BEGIN
  PERFORM euresia_v496_lab.issue_proved_presentation_v4109(actor,run,s1,bad_p);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN denied:=true; END;
 IF NOT denied OR
    (SELECT count(*) FROM euresia_v496_lab.presentations_v4104 WHERE run_id=run)<>0 OR
    (SELECT count(*) FROM euresia_v496_lab.proved_presentations_v4109 WHERE run_id=run)<>0 THEN
  RAISE EXCEPTION 'Presentation and proof did not roll back together';
 END IF;

 rec:=euresia_v496_lab.issue_proved_presentation_v4109(actor,run,s1,p1);
 IF rec->>'duplicate'<>'false' OR rec->>'proofPersisted'<>'true' OR
    rec->>'databaseWritePerformed'<>'true' OR
    rec->'publicRender'->'options'->0->>'id'<>'b' OR
    rec->>'browserDisplayAttested'<>'false' OR
    rec->>'scoringEnabled'<>'false' OR
    rec->>'publicContentDigest' !~ '^sha256:[0-9a-f]{64}$' THEN
  RAISE EXCEPTION 'First issued presentation missing canonical immutable public proof';
 END IF;
 IF (euresia_v496_lab.issue_proved_presentation_v4109(actor,run,s1,p1)->>'duplicate')<>'true'
 THEN RAISE EXCEPTION 'Proof reissue not idempotent'; END IF;
 denied:=false;
 BEGIN
  PERFORM euresia_v496_lab.issue_proved_presentation_v4109(actor,run,s1,bad_p);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Mismatched presentation reissue accepted'; END IF;

 denied:=false;
 BEGIN
  PERFORM euresia_v496_lab.submit_proved_answer_v4109(actor,run,a2,s2,p2,good);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Answer accepted without persisted proof'; END IF;
 rec:=euresia_v496_lab.submit_proved_answer_v4109(actor,run,a1,s1,p1,good);
 IF rec->>'duplicate'<>'false' OR rec->>'evidenceLinkPersisted'<>'true'
    OR rec->>'proofPersisted'<>'true' OR rec->>'scoringEnabled'<>'false' THEN
    RAISE EXCEPTION 'Atomic proof-linked answer not stored';
 END IF;
 IF (euresia_v496_lab.submit_proved_answer_v4109(actor,run,a1,s1,p1,good)->>'duplicate')<>'true'
 THEN RAISE EXCEPTION 'Canonical answer retry was not idempotent'; END IF;
 denied:=false;
 BEGIN
  PERFORM euresia_v496_lab.submit_proved_answer_v4109(actor,run,a1,s1,p1,bad);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Contradictory payload replay accepted'; END IF;

 audit:=euresia_v496_lab.audit_proved_run_v4109(actor,run);
 IF audit->>'provedCaptureComplete'<>'false' THEN
  RAISE EXCEPTION 'Incomplete two-step capture misrepresented as complete';
 END IF;
 denied:=false;
 BEGIN PERFORM euresia_v496_lab.finish_proved_run_v4109(actor,run);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Incomplete proof chain finalized'; END IF;

 PERFORM euresia_v496_lab.issue_proved_presentation_v4109(actor,run,s2,p2);
 SELECT revision INTO rev FROM euresia_v496_lab.players WHERE user_id=actor;
 denied:=false;
 BEGIN PERFORM euresia_v496_lab.submit_proved_answer_v4109(actor,run,bad_a,s2,p2,bad);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN denied:=true; END;
 IF NOT denied OR
    (SELECT count(*) FROM euresia_v496_lab.events WHERE event_id=bad_a)<>0 OR
    (SELECT count(*) FROM euresia_v496_lab.canonical_attempts_v4102 WHERE attempt_id=bad_a)<>0 OR
    (SELECT count(*) FROM euresia_v496_lab.answer_evidence_links_v4106 WHERE attempt_id=bad_a)<>0 OR
    (SELECT revision FROM euresia_v496_lab.players WHERE user_id=actor)<>rev THEN
    RAISE EXCEPTION 'Canonical mutation survived failed evidence-link transaction';
 END IF;
 PERFORM euresia_v496_lab.submit_proved_answer_v4109(actor,run,a2,s2,p2,good);
 audit:=euresia_v496_lab.audit_proved_run_v4109(actor,run);
 IF audit->>'provedCaptureComplete'<>'true' OR
    audit->>'provedPresentationCount'<>'2' OR
    audit->>'provedLinkedAnswerCount'<>'2' THEN
   RAISE EXCEPTION 'Complete proof chain failed pre-completion audit: %',audit;
 END IF;

 rec:=euresia_v496_lab.finish_proved_run_v4109(actor,run);
 IF rec->>'provedCaptureComplete'<>'true' OR rec->>'scoreComputed'<>'false' THEN
   RAISE EXCEPTION 'Completed proof chain did not remain shadow-only: %',rec;
 END IF;
 audit:=euresia_v496_lab.audit_proved_run_v4109(actor,run);
 IF audit->>'provedCaptureComplete'<>'true' OR audit->>'browserDisplayAttested'<>'false' OR
    (SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id=run)<>2 OR
    (SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id=run AND score IS NOT NULL)<>0 THEN
    RAISE EXCEPTION 'Post-completion attestation, snapshot or score invariant violated';
 END IF;
 IF (euresia_v496_lab.submit_proved_answer_v4109(actor,run,a2,s2,p2,good)->>'duplicate')<>'true'
 THEN RAISE EXCEPTION 'Completion lost answer replay contract'; END IF;
 IF (euresia_v496_lab.issue_proved_presentation_v4109(actor,run,s1,p1)->>'duplicate')<>'true'
 THEN RAISE EXCEPTION 'Completion lost presentation replay contract'; END IF;
 -- Immutable rows cannot be repointed after the fact.
 denied:=false;
 BEGIN
   UPDATE euresia_v496_lab.proved_presentations_v4109
    SET public_content_digest=bad WHERE presentation_id=p1;
 EXCEPTION WHEN SQLSTATE 'P0001' THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Proof mutation permitted'; END IF;
 denied:=false;
 BEGIN
   PERFORM euresia_v496_lab.submit_proved_answer_v4109(intruder,run,a1,s1,p1,good);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Foreign player submitted another player answer'; END IF;

 -- Older V4106-only receipt is intentionally NOT upgraded after the event.
 PERFORM euresia_v496_lab.register_run(actor,legacy_run,ARRAY[legacy_step],
    'lab-v4109','v4109-legacy-shadow','sha256:'||repeat('2',64));
 INSERT INTO euresia_v496_lab.catalogue_versions_v4104(
   release_id,interaction_id,interaction_type,prompt,options)
 VALUES('lab-v4109',legacy_i,'true_false','Ancienne question sans preuve','[]'::jsonb);
 PERFORM euresia_v496_lab.map_question_v4104(actor,legacy_run,legacy_step,legacy_i);
 PERFORM euresia_v496_lab.issue_next_presentation_v4106(actor,legacy_run,legacy_step,legacy_p);
 denied:=false;
 BEGIN
   PERFORM euresia_v496_lab.issue_proved_presentation_v4109(actor,legacy_run,legacy_step,legacy_p);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN denied:=true; END;
 IF NOT denied OR
    (SELECT count(*) FROM euresia_v496_lab.proved_presentations_v4109
      WHERE run_id=legacy_run)<>0 THEN
   RAISE EXCEPTION 'Legacy presentation was incorrectly attested retroactively';
 END IF;
 RAISE NOTICE 'PASS V4.10.9: atomic issue+proof, atomic answer+link, rollback, ownership, replay, before/after audit, no scoring';
END $qa$;
ROLLBACK;
