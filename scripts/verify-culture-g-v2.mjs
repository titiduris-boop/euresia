// Local tests only; production data is never used as a PostgreSQL test fixture.
import {spawnSync,execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadContentCatalog} from './content/catalog-v2.mjs';
const names=[
 'validate-all-content.mjs','test-content-model-v2.mts','test-content-quality-v2.mts','audit-content-quality-v2.mjs',
 'validate-import-plan-mathis-300.mjs','test-alpha-content-hardening-v1.mts','test-short-answer-grading-v1-6.mts',
 'test-diagnostic-seven-v1.mts','test-diagnostic-equivalence-v1-6.mts','test-diagnostic-two-stage-v1-6.mts','test-diagnostic-profile-v1-6.mts','test-diagnostic-catalog-editorial-v2.mts',
 'test-learning-cards-v1.mts','test-learning-cards-v2.mts','test-mission-gameplay-v2.mts','test-duels-v1.mts','test-daily-challenge-v1.mts',
 'test-daily-challenge-leaderboard-v1-3.mts','test-daily-challenge-result-model-v1.mts','test-friends-v1.mts','test-auth-public-identity-v1.mts',
 'test-auth-routes-v1.mts','test-player-progression-v1.mts','test-rating-history-v1.mts','test-reward-events-v1.mts','test-profile-badges-v1.mts','test-player-url-routing-v1.mts',
 'test-session-engine-v1.mjs','test-review-session-v1.mts','test-mission-targeted-sync-v1.mjs',
 'test-content-versions-v2.mts','test-rc1-mission-concurrency-v1.mts',
 'test-diagnostic-postgres-v1-6.mjs','test-duels-postgres-v1.mjs','test-content-versions-postgres-v2.mjs',
];
const results=[];
for(const name of names){
 const args=name==='test-mission-targeted-sync-v1.mjs'?['--experimental-vm-modules','--test','scripts/'+name]:['scripts/'+name,...(name==='audit-content-quality-v2.mjs'?['--check']:[])];
 const began=Date.now();const r=spawnSync(process.execPath,args,{encoding:'utf8',timeout:300000,maxBuffer:16*1024*1024});
 const output=(r.stdout||'')+(r.stderr||'');
 const postgres=name.includes('postgres');
 const unavailable=postgres&&/SKIP|BLOCKED_DOCKER|Local Docker required|ENOENT.*docker/.test(output);
 const status=unavailable?'BLOCKED_DOCKER':r.status===0?'PASS':'FAIL';
 results.push({command:['node',...args].join(' '),status,exitCode:r.status,durationMs:Date.now()-began,evidence:output.split('\n').filter(l=>/PASS|FAIL|SKIP|Error:|Quality V2:|Errors:|tests |pass |fail |Local Docker/.test(l)).slice(-12)});
 console.log(`${status}: ${name} (exit ${r.status})`);
 if(status==='FAIL')console.error(output);
}
writeFileSync('docs/editorial/CULTURE_G_V2_VALIDATION.json',JSON.stringify({testedAt:new Date().toISOString(),contentCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),catalogSha256:createHash('sha256').update(JSON.stringify(loadContentCatalog().map(e=>e.content))).digest('hex'),results},null,2)+'\n');
console.log(JSON.stringify(results.reduce((o,r)=>(o[r.status]=(o[r.status]||0)+1,o),{})));
if(results.some(r=>r.status==='FAIL'))process.exit(1);
