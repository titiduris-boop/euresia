// Eurésia V4.15: isolated PostgreSQL release verification on Windows + Docker Desktop.
// Never connects to production; only synthetic data in disposable local containers.
// Execute from a clean release worktree: node scripts/qa-v415-release-local.mjs
import {spawnSync} from "node:child_process";
import {existsSync,mkdirSync,writeFileSync} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {fileURLToPath} from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const branch="origin/release/v415-ux-v14-rc-20261018";
function command(program,args,{capture=false,env=process.env,timeout=1800000}={}){
 const r=spawnSync(program,args,{cwd:root,env,encoding:capture?"utf8":undefined,stdio:capture?"pipe":"inherit",windowsHide:true,timeout});
 if(r.error)throw Error(program+": "+r.error.message);
 if(r.status!==0)throw Error(program+" exit "+r.status+(capture?": "+(r.stderr||r.stdout||"").trim():""));
 return capture?(r.stdout||"").trim():undefined;
}
function stop(reason){console.error("\nBLOCKED LOCAL QA: "+reason);process.exit(1);}
try {
 if(process.platform!=="win32")stop("Windows PowerShell + local Docker Desktop are required.");
 if(!existsSync(join(root,"docker-compose.v410.yml")))stop("Launch from the Eurésia release checkout.");
 if(Number(process.versions.node.split(".")[0])<22)stop("Node.js 22+ is required.");
 if(!existsSync(join(root,"node_modules")))stop("Run npm ci first.");
 const sha=command("git",["rev-parse","HEAD"],{capture:true});
 const expected=command("git",["rev-parse",branch],{capture:true});
 if(sha!==expected)stop("The checkout is not the exact release branch head. Current "+sha.slice(0,8)+", expected "+expected.slice(0,8));
 if(command("git",["status","--porcelain","--untracked-files=no"],{capture:true}))stop("Tracked files have local edits; use a clean worktree.");
 const host=process.env.DOCKER_HOST||"";
 if(host&&!/^(npipe|unix):\/\//i.test(host))stop("Remote DOCKER_HOST refused.");
 const context=command("docker",["context","show"],{capture:true});
 const meta=JSON.parse(command("docker",["context","inspect",context],{capture:true}));
 const endpoint=String(meta?.[0]?.Endpoints?.docker?.Host||"");
 if(!/^(npipe|unix):\/\//i.test(endpoint))stop("Docker context must be local (npipe/unix), got "+context);
 command("docker",["info","--format","{{.ServerVersion}}"],{capture:true});
 command("docker",["compose","version"],{capture:true});
 const env={...process.env,CI:"true"};
 for(const key of Object.keys(env))if(/SUPABASE|DATABASE_URL|POSTGRES_URL|^PG(HOST|PORT|DATABASE|USER|PASSWORD|SERVICE|OPTIONS)$|^DIRECT_URL$|^EURESIA_DB_URL$/i.test(key))delete env[key];
 const suites=[
  ["V4.10 atomic proofs and concurrence","powershell.exe",["-NoProfile","-ExecutionPolicy","Bypass","-File","scripts/qa-v410-local-postgres.ps1"]],
  ["V2/V3 release, 900 questions, versioned answers","node",["scripts/test-content-versions-postgres-v2.mjs","--v3-staging","--v3-application"]],
  ["Diagnostic multi-run and RLS","node",["scripts/test-diagnostic-postgres-v1-6.mjs"]],
  ["Daily Challenge V1.4 and historical leaderboard","node",["scripts/test-daily-challenge-postgres-v1.mjs"]],
  ["Duels 20-second timeouts and concurrency","node",["scripts/test-duels-postgres-v1.mjs","--skip-replay-covered-by-suite2"]],
  ["Rewards and badge events","node",["scripts/test-reward-events-postgres-v1.mjs"]],
  ["Pseudo and auth SQL ownership","node",["scripts/test-auth-public-identity-postgres-v1.mjs"]],
  ["Friends/social constraints","node",["scripts/test-friends-postgres-v1.mjs"]],
  ["Weekly leagues and points","node",["scripts/test-weekly-leagues-postgres-v1.mjs"]],
  ["Mission retries and unique answers","node",["scripts/test-rc1-mission-postgres-v1.mjs"]]
 ];
 // Focused diagnostics re-run a single suite without declaring full release success.
 // Final production gate ALWAYS requires an unfiltered 10/10 run.
 const onlyArg=process.argv.indexOf("--only-suite");
 if(onlyArg!==-1&&(onlyArg+1>=process.argv.length||!/^\d+$/.test(process.argv[onlyArg+1])||
  Number(process.argv[onlyArg+1])<1||Number(process.argv[onlyArg+1])>suites.length))stop("Usage: --only-suite 1.."+suites.length);
 const onlySuite=onlyArg===-1?0:Number(process.argv[onlyArg+1]);
 const dir=join(root,".editorial-backups","v415-local-qa",new Date().toISOString().replaceAll(":","-"));
 mkdirSync(dir,{recursive:true});
 const report={kind:"euresia-v415-local-postgres",sha,utc:new Date().toISOString(),dockerContext:context,productionWrites:false,onlySuite:onlySuite||null,status:"RUNNING",tests:[]};
 function persist(){writeFileSync(join(dir,"summary.json"),JSON.stringify(report,null,2)+"\n");}
 persist();
 console.log("\nEurésia V4.15 local QA / release SHA "+sha+"\nReport: "+join(dir,"summary.json"));
 for(let i=0;i<suites.length;i++){
  if(onlySuite&&onlySuite!==i+1)continue;
  const [name,program,args]=suites[i],start=Date.now();
  console.log("\n===== "+(i+1)+"/"+suites.length+" "+name+" =====");
  let status="PASS",message=null;
  try{command(program,args,{env});}catch(err){status="FAIL";message=String(err);console.error(message);}
  report.tests.push({name,status,seconds:Math.round((Date.now()-start)/1000)});
  if(status==="FAIL"){report.status="FAILED";persist();stop("Suite "+(i+1)+" failed. Share the error and summary.json, NEVER a DB dump. "+message);}
  persist();
 }
 report.status=onlySuite?"PARTIAL_PASS":"PASS";report.finishedUtc=new Date().toISOString();persist();
 if(onlySuite)console.log("\nPARTIAL_PASS suite "+onlySuite+" only. This does NOT approve production. Run the complete QA suite next. Report: "+join(dir,"summary.json"));
 else console.log("\nPASS "+suites.length+"/"+suites.length+" isolated PostgreSQL suites. Report: "+join(dir,"summary.json"));
 console.log("A real Supabase backup/restore and authenticated UI acceptance remain mandatory.");
}catch(err){stop(err?.message||String(err));}
