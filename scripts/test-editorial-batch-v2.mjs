import {spawnSync} from 'node:child_process';
for(const args of [['scripts/validate-all-content.mjs'],['scripts/test-content-model-v2.mts'],['scripts/test-content-quality-v2.mts'],['scripts/audit-content-quality-v2.mjs','--check']]){
 const result=spawnSync(process.execPath,args,{encoding:'utf8'});
 console.log(`${args.join(' ')}: exit ${result.status}`);
 const output=(result.stdout||'')+(result.stderr||'');
 if(result.status!==0){console.error(output);process.exit(result.status||1);}
 console.log(output.split('\n').filter(line=>/PASS|Quality V2:|Errors:/.test(line)).join('\n'));
}
const diff=spawnSync('git',['diff','--check'],{encoding:'utf8'});
console.log(`git diff --check: exit ${diff.status}`);
if(diff.status!==0){console.error(diff.stdout,diff.stderr);process.exit(diff.status||1);}
