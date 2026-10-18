-- All fixture writes are inside one rollback-only transaction.
\set ON_ERROR_STOP on
BEGIN;
DO $qa$
DECLARE
 actor uuid := 'a8000000-0000-4000-8000-000000000001';
 intruder uuid := 'a8000000-0000-4000-8000-000000000002';
 run uuid := 'b8000000-0000-4000-8000-000000000001';
 step uuid := 'c8000000-0000-4000-8000-000000000001';
 interaction uuid := 'd8000000-0000-4000-8000-000000000001';
 presentation uuid := 'e8000000-0000-4000-8000-000000000001';
 rel text := U&'lab-v4107-canon-\00e9t\00e9';
 prompt_text text := U&'\00c9nergie & oc\00e9ans : o\00f9 ?';
 options jsonb := jsonb_build_array(
   jsonb_build_object('id','b','label',U&'Deuxi\00e8me \2600\fe0f'),
   jsonb_build_object('id','a','label',U&'Premi\00e8re'));
 result jsonb; rejected boolean;
 expected_hash text := 'sha256:6d70f414a8cf6bf173dcb72aeaaea4d79550e20f9fa729b5e7d0827710d41c0c';
BEGIN
 PERFORM euresia_v496_lab.register_player(actor);
 PERFORM euresia_v496_lab.register_player(intruder);
 PERFORM euresia_v496_lab.register_run(actor,run,ARRAY[step],rel,'v4107-local',
   'sha256:'||repeat('1',64));
 INSERT INTO euresia_v496_lab.catalogue_versions_v4104(
   release_id,interaction_id,interaction_type,prompt,options)
 VALUES (rel,interaction,'qcm',prompt_text,options);
 INSERT INTO euresia_v496_lab.public_difficulties_v4107(
   release_id,interaction_id,base_difficulty) VALUES(rel,interaction,2);
 PERFORM euresia_v496_lab.map_question_v4104(actor,run,step,interaction);
 rejected:=false;
 BEGIN
   PERFORM euresia_v496_lab.public_question_proof_v4107(actor,run,step);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN rejected:=true; END;
 IF NOT rejected THEN RAISE EXCEPTION 'Missing presentation unexpectedly yielded a digest'; END IF;
 PERFORM euresia_v496_lab.issue_next_presentation_v4106(actor,run,step,presentation);
 result:=euresia_v496_lab.public_question_proof_v4107(actor,run,step);
 IF result->>'publicContentDigest' IS DISTINCT FROM expected_hash OR
    result->>'version' <> 'v4107-utf8-length-v1' OR
    result->>'browserDisplayAttested' <> 'false' OR
    result->>'scoringEnabled' <> 'false' THEN
   RAISE EXCEPTION 'V4.10.7 golden Node/PostgreSQL digest mismatch: %',result;
 END IF;
 IF (euresia_v496_lab.public_question_proof_v4107(actor,run,step)->>'publicContentDigest')
    IS DISTINCT FROM expected_hash THEN
   RAISE EXCEPTION 'Non deterministic SQL canonical digest'; END IF;
 rejected:=false;
 BEGIN
   PERFORM euresia_v496_lab.public_question_proof_v4107(intruder,run,step);
 EXCEPTION WHEN SQLSTATE 'P0001' THEN rejected:=true; END;
 IF NOT rejected THEN RAISE EXCEPTION 'Foreign user read public proof'; END IF;
 rejected:=false;
 BEGIN
   UPDATE euresia_v496_lab.public_difficulties_v4107
     SET base_difficulty=4 WHERE release_id=rel AND interaction_id=interaction;
 EXCEPTION WHEN SQLSTATE 'P0001' THEN rejected:=true; END;
 IF NOT rejected THEN RAISE EXCEPTION 'Trusted difficulty was mutable'; END IF;
 RAISE NOTICE 'PASS V4.10.7 PostgreSQL / Node golden UTF8 digest, ordered QCM, owner, immutable difficulty, no browser attestation';
END $qa$;
ROLLBACK;
