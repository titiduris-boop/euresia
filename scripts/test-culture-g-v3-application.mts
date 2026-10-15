import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fixture,tables,admin,request} from './test-support/session-memory.mts';
import {buildStaging,loadInputs} from './build-culture-g-v3-staging.mts';
import {targetDifficultyV3,adaptiveMissionCeilingV3} from '../lib/learning/progression-policy-v3.ts';
const {POST:submit}=await import('../app/api/attempts/route.ts');
const {publicQuestionVersionV2}=await import('../lib/learning/content-version-v2.ts');
const {loadSelectionCatalogV3}=await import('../lib/learning/selection-catalog-v3.ts');
const {loadEditorialMissionCandidates}=await import('../lib/learning/session-candidates-v1.ts');
const catalog=buildStaging(),release=catalog['manifest.json'].release_id;
const pub=catalog['public-interactions.json'].entries,priv=catalog['private-solutions.json'].entries;
const originals=new Map(loadInputs().inventory.entries.map(e=>[e.interaction_id,e]));
const oldFlags={version:process.env.CONTENT_VERSIONING_V2,catalog:process.env.CONTENT_CATALOG_V3};
process.env.CONTENT_VERSIONING_V2='1';
const answer=(type:string,s:typeof priv[number]['solution_payload'])=>type==='qcm'?{selected_option:s.correct_option_id}:type==='true_false'?{value:s.value}:{value:s.accepted_answers![0]};
try{
  for(let i=0;i<900;i++){
    fixture();const q=pub[i],s=priv[i],old=originals.get(q.historical.interaction_id)!;
    const v={...q,...s,release_id:release};
    const base=tables.interactions[0];
    tables.interactions=[{...base,id:q.interaction_id,knowledge_node_id:q.knowledge_node_id,
      interaction_type:old.original_type,base_difficulty:old.original_difficulty}];
    tables.interaction_solutions=[{...s}];tables.interaction_versions_v2=[v];
    tables.question_presentations_v2=[{id:'presentation',user_id:'player',interaction_id:q.interaction_id,release_id:release}];
    const response=await submit(request({interactionId:q.interaction_id,presentationId:'presentation',answerPayload:answer(q.interaction_type,s.solution_payload)}));
    assert.equal(response.status,200,`${q.slug}: ${await response.clone().text()}`);
    const result=await response.json();assert.equal(result.isCorrect,true,q.slug);assert.equal(result.explanation,s.explanation);
    assert.equal(tables.attempts[0].interaction_type,q.interaction_type);
    assert.equal(tables.attempts[0].interaction_difficulty,q.base_difficulty);
    assert.equal(tables.attempts[0].content_release_id,release);
    assert.doesNotMatch(JSON.stringify(publicQuestionVersionV2(v)),/solution_payload|accepted_answers|correct_option_id|explanation/);
    if(q.interaction_type==='qcm'){
      const malicious=structuredClone(v);
      Object.assign(malicious.public_payload,{solution_payload:s.solution_payload});
      Object.assign(malicious.public_payload.options![0],{accepted_answers:['private-canary']});
      assert.doesNotMatch(JSON.stringify(publicQuestionVersionV2(malicious)),/solution_payload|accepted_answers|private-canary/);
    }
    if(old.original_type!==q.interaction_type){
      tables.interactions[0].interaction_type=q.interaction_type;
      tables.interaction_versions_v2.push({release_id:'fixture-v2',interaction_id:q.interaction_id,knowledge_node_id:old.knowledge_node_id,
        interaction_type:old.original_type,base_difficulty:old.original_difficulty,...old.base});
      tables.question_presentations_v2.push({id:'old-presentation',user_id:'player',interaction_id:q.interaction_id,release_id:'fixture-v2'});
      const response=await submit(request({interactionId:q.interaction_id,presentationId:'old-presentation',answerPayload:answer(old.original_type,old.base.solution_payload)}));
      assert.equal(response.status,200);assert.equal((await response.json()).isCorrect,true,'Old short answer must not be interpreted as QCM');
      assert.equal(tables.attempts.at(-1)!.interaction_type,'short_answer');
      tables.mission_runs=[{id:'old-run',mission_id:'mission-1',user_id:'player',status:'in_progress',content_release_id:'fixture-v2'}];
      tables.mission_steps[1].interaction_id=q.interaction_id;
      const body={interactionId:q.interaction_id,missionRunId:'old-run',missionStepId:tables.mission_steps[1].id,answerPayload:answer(old.original_type,old.base.solution_payload)};
      const firstResponse=await submit(request(body));assert.equal(firstResponse.status,200);
      const first=await firstResponse.json();assert.equal(first.isCorrect,true);
      const retried=await (await submit(request({...body,answerPayload:{value:'wrong retry'}}))).json();
      assert.equal(retried.attemptId,first.attemptId);assert.equal(retried.isCorrect,true);
    }
  }
  fixture();process.env.CONTENT_CATALOG_V3='1';
  tables.content_activation_v2=[{singleton:true,release_id:release}];
  tables.interaction_versions_v2=pub.map((q,i)=>({...q,...priv[i],release_id:release}));
  const selection=await loadSelectionCatalogV3(admin as never);assert.equal(selection!.interactions.size,900);
  assert.doesNotMatch(JSON.stringify([...selection!.interactions.values()]),/solution_payload|accepted_answers|correct_option_id|explanation/);
  const nodes=catalog['knowledge.json'].entries;
  const domains=[...new Set(nodes.map(n=>n.domain))];
  tables.chapters=domains.map((d,i)=>({id:'chapter-'+i,theme_id:'theme-'+i}));
  tables.themes=domains.map((d,i)=>({id:'theme-'+i,domain_id:d}));
  tables.knowledge_nodes=nodes.map(n=>({...n,chapter_id:'chapter-'+domains.indexOf(n.domain),base_difficulty:5,importance:3,validation_status:'validated'}));
  tables.interactions=pub.map(q=>({...q,id:q.interaction_id,validation_status:'validated'}));
  tables.missions=nodes.map(n=>({id:'mission-'+n.id,slug:n.slug,chapter_id:'chapter-'+domains.indexOf(n.domain),validation_status:'validated'}));
  tables.mission_steps=pub.map((q,i)=>({mission_id:'mission-'+q.knowledge_node_id,position:i%3+2,role:'challenge',interaction_id:q.interaction_id}));
  tables.attempts=[];tables.mission_runs=[];tables.user_domain_ratings=[];
  const beginner=await loadEditorialMissionCandidates({admin:admin as never,userId:'player',now:new Date()});
  assert.ok(beginner.length>=3);assert.ok(beginner.every(c=>c.baseDifficulty<=2),'No expert difficulty borrowed from global KR');
  tables.user_domain_ratings=[{user_id:'player',domain_id:'Histoire',rating:900,confidence:.9,evidence_count:30,estimate_status:'established'}];
  const h=pub.find(q=>q.domain==='Histoire')!;
  tables.attempts=Array.from({length:6},(_,i)=>({id:String(i),user_id:'player',knowledge_node_id:h.knowledge_node_id,interaction_difficulty:4,is_correct:true,created_at:`2026-10-14T12:00:0${i}Z`}));
  const mixed=await loadEditorialMissionCandidates({admin:admin as never,userId:'player',now:new Date()});
  assert.ok(mixed.filter(c=>c.domainId==='Sciences').every(c=>c.baseDifficulty<=2));
  assert.ok(mixed.some(c=>c.domainId==='Histoire'&&c.baseDifficulty>=4));
  // Level-2 acceptance: sparse beginner domains unlock the adjacent band only
  // after repeated domain exposure; global expertise cannot elevate an unknown domain.
  assert.equal(adaptiveMissionCeilingV3({target:2,eligibleCount:2,completedInDomain:0,trustedDomainRating:null}),2);
  assert.equal(adaptiveMissionCeilingV3({target:2,eligibleCount:2,completedInDomain:1,trustedDomainRating:null}),2);
  assert.equal(adaptiveMissionCeilingV3({target:2,eligibleCount:2,completedInDomain:2,trustedDomainRating:null}),3);
  assert.equal(adaptiveMissionCeilingV3({target:2,eligibleCount:3,completedInDomain:4,trustedDomainRating:null}),2);
  assert.equal(adaptiveMissionCeilingV3({target:3,eligibleCount:1,completedInDomain:3,trustedDomainRating:null}),3);
  assert.equal(adaptiveMissionCeilingV3({target:4,eligibleCount:1,completedInDomain:3,trustedDomainRating:900}),5);
  assert.equal(adaptiveMissionCeilingV3({target:5,eligibleCount:0,completedInDomain:10,trustedDomainRating:900}),5);
  const snapshot=JSON.stringify(tables.user_domain_ratings);
  assert.equal(targetDifficultyV3({trustedDomainRating:900,previousDifficulty:4,recentCorrect:[false,false,true],offset:2}),4);
  assert.equal(targetDifficultyV3({trustedDomainRating:900,previousDifficulty:1,recentCorrect:[],offset:2}),2);
  assert.equal(targetDifficultyV3({trustedDomainRating:null,previousDifficulty:5,recentCorrect:[],offset:2}),2);
  assert.equal(JSON.stringify(tables.user_domain_ratings),snapshot,'Policy must not write ratings');
  const design=JSON.parse(fs.readFileSync('docs/editorial/v3/POLITIQUE_ADAPTATIVE_PROPOSEE.json','utf8'));
  for(const [level,cycle] of Object.entries(design.cycles_by_nearest_anchor))for(let offset=0;offset<(cycle as number[]).length;offset++)
    assert.equal(targetDifficultyV3({trustedDomainRating:design.anchors[Number(level)-1],previousDifficulty:5,recentCorrect:[],offset}),(cycle as number[])[offset]);
  // Reject corrupt, incomplete or mixed-release catalogues before any selection.
  const cleanVersions=[...tables.interaction_versions_v2];
  const assertRejected=async (versions:typeof cleanVersions,label:string)=>{
    tables.interaction_versions_v2=versions;
    await assert.rejects(()=>loadSelectionCatalogV3(admin as never,{releaseId:release}),undefined,label);
  };
  await assertRejected(cleanVersions.slice(0,899),'899/900 versions must fail closed');
  await assertRejected([...cleanVersions,cleanVersions[0]],'Duplicate interaction version must fail closed');
  await assertRejected(cleanVersions.map((v,i)=>i===0?{...v,release_id:'foreign-release'}:v),'Foreign release must fail closed');
  await assertRejected(cleanVersions.map((v,i)=>i===0?{...v,base_difficulty:6}:v),'Out-of-range difficulty must fail closed');
  await assertRejected(cleanVersions.map(v=>v.knowledge_node_id===cleanVersions[0].knowledge_node_id?{...v,knowledge_node_id:cleanVersions.find(other=>other.knowledge_node_id!==cleanVersions[0].knowledge_node_id)!.knowledge_node_id}:v),
    '299 distinct knowledge identities must fail closed');
  tables.interaction_versions_v2=cleanVersions;
  assert.equal((await loadSelectionCatalogV3(admin as never,{releaseId:release}))!.interactions.size,900);
  console.log('PASS V3 application HTTP: 900 real grader calls, four V2/V3 format transitions, private allowlists; actual candidate loader with mixed-domain expertise; gradual policy and no rating writes. Memory transport; PostgreSQL tested separately.');
}finally{
  for(const [key,value] of [['CONTENT_VERSIONING_V2',oldFlags.version],['CONTENT_CATALOG_V3',oldFlags.catalog]]){
    if(value===undefined)delete process.env[key!];else process.env[key!]=value;
  }
}
