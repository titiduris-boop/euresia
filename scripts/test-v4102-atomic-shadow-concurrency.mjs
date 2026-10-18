/** Real Docker PostgreSQL test for the synthetic dual-write wrapper; no live Supabase. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
if (process.env.EURESIA_V410_LAB_CONFIRMED !== "LOCAL_DISPOSABLE_DB_ONLY" ||
  !existsSync("docker-compose.v410.yml") || !existsSync("sql/v4102_local_atomic_shadow.sql")) {
  console.error("BLOCKED: launch only via qa-v410-local-postgres.ps1");
  process.exit(2);
}
const args=["compose","--project-name","euresia-v410-local","-f","docker-compose.v410.yml",
  "exec","-T","postgres","psql","-X","-t","-A","-v","ON_ERROR_STOP=1",
  "-U","euresia_lab","-d","euresia_v496_sandbox"];
const query=q=>new Promise((resolve,reject)=>{
  const child=spawn("docker",[...args,"-c",q],{windowsHide:true,shell:false});
  let stdout="",stderr="";
  child.stdout.setEncoding("utf8").on("data",s=>{stdout+=s});
  child.stderr.setEncoding("utf8").on("data",s=>{stderr+=s});
  child.on("error",reject);child.on("close",code=>resolve({code,stdout,stderr}));
});
const check=(r,label)=>{assert.equal(r.code,0,label+": "+r.stderr.slice(-800));return r.stdout};
const p="a2000000-0000-4000-8000-000000000001";
const run="b2000000-0000-4000-8000-000000000001";
const event="c2000000-0000-4000-8000-000000000001";
const step="d2000000-0000-4000-8000-000000000001";
const h=n=>"sha256:"+n.repeat(64);
const q=s=>"'"+s+"'";
const submit=(payload=h("3"))=>"SELECT euresia_v496_lab.submit_canonical_with_shadow_v4102("+
  [p,run,event,step,"sandbox-v4102",h("2"),payload].map(q).join(",")+");";
try{
  check(await query("SELECT euresia_v496_lab.register_player("+q(p)+");"+
    "SELECT euresia_v496_lab.register_run("+[p,run].map(q).join(",")+",ARRAY["+
    q(step)+"::uuid],"+["sandbox-v4102","v4.9.1-shadow-only",h("1")].map(q).join(",")+");"),"fixture setup");
  const a=query("BEGIN; "+submit()+" SELECT pg_sleep(2); COMMIT;");
  await new Promise(resolve=>setTimeout(resolve,400));
  const b=query(submit());
  const [ra,rb]=await Promise.all([a,b]);const text=check(ra,"concurrent A")+check(rb,"concurrent B");
  assert.equal((text.match(/"duplicate"\s*:\s*false/g)??[]).length,1,"only one canonical insert expected");
  assert.equal((text.match(/"duplicate"\s*:\s*true/g)??[]).length,1,"one identical retry expected");
  const row=check(await query("SELECT "+
    "(SELECT count(*) FROM euresia_v496_lab.canonical_attempts_v4102 WHERE run_id="+q(run)+") || '|' || "+
    "(SELECT count(*) FROM euresia_v496_lab.events WHERE run_id="+q(run)+") || '|' || "+
    "(SELECT revision FROM euresia_v496_lab.players WHERE user_id="+q(p)+") || '|' || "+
    "(SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id="+q(run)+" AND boundary='before');"),"postcondition").trim();
  assert.equal(row,"1|1|1|1","partial, duplicated or missing canonical/shadow record: "+row);
  const contradictory=await query(submit(h("4")));
  assert.notEqual(contradictory.code,0,"conflicting retry accepted");
  assert.match(contradictory.stderr,/Contradictory retry/i);
  const completed=check(await query("SELECT euresia_v496_lab.finish_run("+[p,run].map(q).join(",")+");"),"completion");
  assert.match(completed,/"outcome"\s*:\s*"envelope_consistent"/);
  assert.match(completed,/"historicallyAttested"\s*:\s*false/);
  assert.equal(check(await query("SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id="+q(run)+";"),"boundaries").trim(),"2");
  console.log("PASS V4.10.2: two concurrent canonical+shadow submits, one event, two boundaries, no real attestation");
}catch(e){console.error("FAIL V4.10.2:",e.message);process.exitCode=1}
