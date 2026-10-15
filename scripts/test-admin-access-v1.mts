import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {fixture,state,tables} from './test-support/session-memory.mts';
let invalidated=0;
(globalThis as Record<string,unknown>).__adminTestRevalidate=()=>invalidated++;
registerHooks({resolve(specifier,context,next){
 const source=specifier==='next/navigation'?'export function redirect(path){throw new Error("redirect:"+path)}':specifier==='next/cache'?'export function revalidatePath(){globalThis.__adminTestRevalidate()}':null;
 return source?{url:'data:text/javascript,'+encodeURIComponent(source),shortCircuit:true}:next(specifier,context);
}});
const {getAdminActorV1,requireAdminV1}=await import('../lib/admin/admin-access-v1.ts');
const {setReportStatusV1}=await import('../app/admin/actions.ts');
const id='00000000-0000-4000-8000-000000000001';
fixture(); tables.admin_members_v1=[]; tables.question_reports_v1=[{id,status:'open'}]; tables.admin_audit_log_v1=[];
state.user=null;
assert.equal(await getAdminActorV1(),null);
assert.deepEqual(await setReportStatusV1(id,'resolved'),{ok:false,error:'Accès refusé'});
state.user={id:'player'};
assert.equal(await getAdminActorV1(),null);
await assert.rejects(requireAdminV1(),/redirect:\/jeu/);
assert.equal((await setReportStatusV1(id,'resolved')).ok,false);
assert.equal(tables.question_reports_v1[0].status,'open');
assert.equal(tables.admin_audit_log_v1.length,0);
for(const role of ['owner','admin']){
 tables.admin_members_v1=[{user_id:'player',role}];
 assert.deepEqual(await requireAdminV1(),{id:'player',role});
 assert.equal((await setReportStatusV1('invalid','resolved')).ok,false);
 assert.equal((await setReportStatusV1(id,'invalid')).ok,false);
 const target=role==='owner'?'reviewing':'resolved';
 assert.equal((await setReportStatusV1(id,target)).ok,true);
 assert.equal(tables.question_reports_v1[0].status,target);
 assert.equal(tables.admin_audit_log_v1.at(-1)?.actor_id,'player');
 assert.equal((tables.admin_audit_log_v1.at(-1)?.metadata as {to:string}).to,target);
}
assert.equal(invalidated,2);
assert.equal(tables.admin_audit_log_v1.length,2);
assert.equal((await setReportStatusV1(id,'resolved')).ok,true);
assert.equal(tables.admin_audit_log_v1.length,2,'unchanged status does not duplicate audit');
state.failTable='admin_members_v1';
assert.equal(await getAdminActorV1(),null);
assert.equal((await setReportStatusV1(id,'dismissed')).ok,false);
state.failTable='question_reports_v1';
assert.equal((await setReportStatusV1(id,'dismissed')).ok,false);
state.failTable='admin_audit_log_v1';
const oldError=console.error; console.error=()=>{};
try{assert.equal((await setReportStatusV1(id,'dismissed')).ok,false,'audit failure must surface');}finally{console.error=oldError;}
console.log('PASS Admin access: anonymous/player denied, owner/admin allowed, invalid inputs, status update, audit, revalidation and storage errors (in-memory transport only).');
