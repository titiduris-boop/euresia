import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { checkDiagnosticFixtureUuidsV1_6 } from './test-diagnostic-fixture-uuids-v1-6.mjs';
checkDiagnosticFixtureUuidsV1_6(); // Fail before Docker, even when PostgreSQL is unavailable locally.
const exec=promisify(execFile),name=`euresia-diagnostic-pg-${process.pid}`;
async function docker(args,options={}){return (await exec('docker',args,{maxBuffer:8*1024*1024,...options})).stdout.trim();}
async function waitPostgres(){
  const timeoutMs=60_000,deadline=Date.now()+timeoutMs;
  let attempts=0,lastFailure='Aucune connexion réussie';
  while(Date.now()<deadline){
    attempts++;
    try {
      // The image's temporary initialization server only listens on Unix
      // sockets. TCP waits for the final server, using the same connection
      // parameters as the SQL suite and concurrency assertions below.
      const value=await docker(['exec',name,'psql','-h','127.0.0.1','-U','postgres','-X','-Atq','-v','ON_ERROR_STOP=1','-c','SELECT 1'],{timeout:Math.min(5000,deadline-Date.now())});
      if(value==='1')return;
      lastFailure=`SELECT 1 a retourné ${JSON.stringify(value)} au lieu de 1`;
    } catch(error){lastFailure=error.stderr?.trim()||error.message;}
    console.warn(`PostgreSQL pas encore disponible (tentative ${attempts}) : ${lastFailure}`);
    const remaining=deadline-Date.now();
    if(remaining>0)await new Promise(resolve=>setTimeout(resolve,Math.min(1000,remaining)));
  }
  throw new Error(`PostgreSQL indisponible après ${timeoutMs/1000}s (${attempts} tentatives). Dernière erreur : ${lastFailure}`);
}
try {await docker(['info']);} catch(error) {
  if(process.env.CI)throw error;
  console.log('SKIP PostgreSQL V1.6 : Docker absent ou moteur indisponible. Aucun test SQL exécuté.');
  process.exit(0);
}
let started=false,failed=false;
try {
  started=true;
  // Keep an exited container available for logs; finally always removes it.
  await docker(['run','--detach','--name',name,'--network','none','-e','POSTGRES_HOST_AUTH_METHOD=trust','-v',`${process.cwd()}:/workspace:ro`,'postgres:17']);
  await waitPostgres();
  await docker(['exec',name,'psql','-h','127.0.0.1','-U','postgres','-X','-v','ON_ERROR_STOP=1','-f','/workspace/scripts/test-diagnostic-postgres-v1-6.sql']);
  const sql=q=>docker(['exec',name,'psql','-h','127.0.0.1','-U','postgres','-X','-Atq','-v','ON_ERROR_STOP=1','-c',q]);
  const call="set role service_role; select public.ensure_diagnostic_run_v1_6('76000000-0000-0000-0000-000000000004','initial')->>'id'";
  const ids=await Promise.all([sql(call),sql(call),sql(call)]);assert.equal(new Set(ids).size,1,'Concurrent starts share one run');
  assert.equal(await sql("select count(*) from diagnostic_runs where user_id='76000000-0000-0000-0000-000000000004'"),'1');
  console.log('PASS PostgreSQL V1.6 : migration replay, legacy preservation, 10/30, atomic plans, semantic exclusions, completion snapshots, ownership, RLS/ACL and concurrent starts');
} catch(error){
  failed=true;
  if(started){
    try {
      const logs=await exec('docker',['logs',name],{maxBuffer:8*1024*1024,timeout:10_000});
      console.error('Logs du conteneur PostgreSQL :\n'+logs.stdout+logs.stderr);
    } catch(logError){console.error('Impossible de lire les logs PostgreSQL :',logError.stderr?.trim()||logError.message);}
  }
  throw error;
} finally {
  if(started){
    try {await docker(['rm','-f',name],{timeout:10_000});}
    catch(cleanupError){
      if(!failed)throw cleanupError;
      console.error('Échec du nettoyage PostgreSQL :',cleanupError.stderr?.trim()||cleanupError.message);
    }
  }
}
