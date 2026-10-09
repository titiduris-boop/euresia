import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const exec=promisify(execFile),name=`euresia-diagnostic-pg-${process.pid}`;
async function docker(args){return (await exec('docker',args,{maxBuffer:8*1024*1024})).stdout.trim();}
try {await docker(['info']);} catch(error) {
  if(process.env.CI)throw error;
  console.log('SKIP PostgreSQL V1.6 : Docker absent ou moteur indisponible. Aucun test SQL exécuté.');
  process.exit(0);
}
let started=false;
try {
  await docker(['run','--detach','--rm','--name',name,'--network','none','-e','POSTGRES_HOST_AUTH_METHOD=trust','-v',`${process.cwd()}:/workspace:ro`,'postgres:17']);started=true;
  let ready=false;
  for(let i=0;i<100;i++){try{await docker(['exec',name,'pg_isready','-U','postgres']);ready=true;break;}catch{await new Promise(r=>setTimeout(r,100));}}
  assert.ok(ready,'Disposable PostgreSQL ready');
  await docker(['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/scripts/test-diagnostic-postgres-v1-6.sql']);
  const sql=q=>docker(['exec',name,'psql','-U','postgres','-X','-Atq','-v','ON_ERROR_STOP=1','-c',q]);
  const call="set role service_role; select public.ensure_diagnostic_run_v1_6('76000000-0000-0000-0000-000000000004','initial')->>'id'";
  const ids=await Promise.all([sql(call),sql(call),sql(call)]);assert.equal(new Set(ids).size,1,'Concurrent starts share one run');
  assert.equal(await sql("select count(*) from diagnostic_runs where user_id='76000000-0000-0000-0000-000000000004'"),'1');
  console.log('PASS PostgreSQL V1.6 : migration replay, legacy preservation, 10/30, atomic plans, semantic exclusions, completion snapshots, ownership, RLS/ACL and concurrent starts');
} finally {if(started)await docker(['rm','-f',name]);}
