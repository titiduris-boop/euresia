// Disposable PostgreSQL only. Validate existing PKs arbitrate RC1 mutation IDs.
import assert from 'node:assert/strict';
import {execFile,spawnSync} from 'node:child_process';
import {promisify} from 'node:util';
import {registerHooks} from 'node:module';
import {fileURLToPath} from 'node:url';
registerHooks({resolve(specifier,context,next){if(specifier==='server-only')return {url:'data:text/javascript,export {};',shortCircuit:true};return next(specifier,context);}});
const {mutationIdV1}=await import('../lib/learning/mutation-id-v1.ts');
const exec=promisify(execFile),root=fileURLToPath(new URL('../',import.meta.url)),name=`euresia-rc1-${process.pid}`;
const uuid=n=>`00000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
async function sql(query){const {stdout}=await exec('docker',['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-At','-c',query]);return stdout.trim();}
assert.equal(spawnSync('docker',['info','--format','{{.ServerVersion}}']).status,0,'Local Docker required');
try{
 await exec('docker',['run','--detach','--rm','--name',name,'--network','none','-e','POSTGRES_HOST_AUTH_METHOD=trust','-v',`${root}:/workspace:ro`,'postgres:17']);
 for(let i=0;;i++){if(spawnSync('docker',['exec',name,'pg_isready','-h','127.0.0.1','-U','postgres']).status===0)break;if(i>=100)throw new Error('PostgreSQL not ready');await new Promise(r=>setTimeout(r,100));}
 try{await exec('docker',['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-f','/workspace/scripts/test-player-knowledge-v1.sql']);}catch(error){console.error(error.stdout,error.stderr);throw error;}
 const user=uuid(1),mission=uuid(4001),run=mutationIdV1('standalone-mission',user,mission,'initial');
 const insertRun=id=>sql(`insert into mission_runs(id,user_id,mission_id,status) values('${id}','${user}','${mission}','in_progress')`);
 async function oneWinner(promises,table){const outcomes=await Promise.allSettled(promises);assert.equal(outcomes.filter(r=>r.status==='fulfilled').length,1);const failure=outcomes.find(r=>r.status==='rejected');assert.match(failure.reason.stderr,new RegExp(`duplicate key.*${table}_pkey`));}
 await oneWinner([insertRun(run),insertRun(run)],'mission_runs');
 assert.equal(await sql(`select count(*) from mission_runs where id='${run}' and user_id='${user}'`),'1');
 const step=await sql(`select id from mission_steps where mission_id='${mission}' and position=2`);
 const answer=mutationIdV1('mission-answer',user,run,step);
 const insertAnswer=correct=>sql(`insert into attempts(id,user_id,knowledge_node_id,interaction_id,interaction_type,interaction_difficulty,answer_payload,is_correct,mission_run_id,mission_step_id) values('${answer}','${user}','${uuid(33)}','${uuid(4011)}','qcm',1,'{}',${correct},'${run}','${step}')`);
 await oneWinner([insertAnswer(true),insertAnswer(false)],'attempts');
 assert.equal(await sql(`select count(*) from attempts where mission_run_id='${run}' and mission_step_id='${step}'`),'1');
 await sql(`update mission_runs set status='completed',completed_at=now() where id='${run}'`);
 const replay=mutationIdV1('standalone-mission',user,mission,run);assert.notEqual(replay,run);await insertRun(replay);
 assert.notEqual(mutationIdV1('mission-answer',uuid(2),run,step),answer,'Owner is part of scope');
 assert.notEqual(mutationIdV1('mission-answer',user,replay,step),answer,'Replay has fresh answer scope');
 console.log('PASS RC1 real PostgreSQL: concurrent standalone run/answer PK collision, one winning row, replay scope and owner isolation; no migration/RPC changes');
}finally{await exec('docker',['stop',name]).catch(()=>{});}
