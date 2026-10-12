import assert from 'node:assert/strict';
import {loadContentCatalog,DOMAINS} from './content/catalog-v2.mjs';
import {planDistinctDiagnosticQuestionsV1_6} from '../lib/learning/diagnostic-exclusions-v1-6.ts';
import {knowledgeEquivalenceKeyV1_6} from '../lib/learning/knowledge-equivalence-registry-v1-6.ts';
const nodes=loadContentCatalog().map(e=>e.content);
const candidates=nodes.flatMap(n=>n.interactions.filter((q:{type:string})=>q.type==='SHORT_ANSWER').map((q:{slug:string;difficulty:number})=>({interactionId:q.slug,knowledgeNodeId:n.slug,knowledgeNodeSlug:n.slug,domainId:n.domain,interactionDifficulty:q.difficulty,domainSortOrder:DOMAINS.indexOf(n.domain),preferencePosition:null})));
for(const seed of ['review-a','review-b','review-c']){
 const initial=planDistinctDiagnosticQuestionsV1_6({candidates,count:10,variedDifficulty:true,onboardingSeed:seed});
 assert.equal(initial.status,'ready');assert.equal(initial.questions.length,10);
 assert.equal(new Set(initial.questions.map(q=>q.domainId)).size,7);
 assert.ok(initial.questions.every(q=>q.targetDifficulty<=2));
 assert.ok(initial.questions.every(q=>candidates.find(c=>c.interactionId===q.interactionId)!.interactionDifficulty<=2));
 const used=initial.questions.map(q=>({...q,knowledgeNodeSlug:q.knowledgeNodeId}));
 const deep=planDistinctDiagnosticQuestionsV1_6({candidates,count:30,used,variedDifficulty:true,answers:initial.questions.map((q,i)=>({...q,interactionDifficulty:candidates.find(c=>c.interactionId===q.interactionId)!.interactionDifficulty,isCorrect:i%2===0}))});
 assert.equal(deep.status,'ready');assert.equal(deep.questions.length,30);
 assert.equal(new Set(deep.questions.map(q=>q.domainId)).size,7);
 const all=[...used,...deep.questions.map(q=>({...q,knowledgeNodeSlug:q.knowledgeNodeId}))];
 assert.equal(new Set(all.map(knowledgeEquivalenceKeyV1_6)).size,40,'No repeated knowledge or semantic equivalence across stages');
}
console.log('Diagnostic catalogue V2 PASS: three representative 10/30 plans; seven domains, initial levels <=2, forty distinct knowledge groups per profile. Slug-based fixtures, not live player plans.');
