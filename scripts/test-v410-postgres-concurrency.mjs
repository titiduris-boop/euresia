/** Real concurrency QA for the isolated Docker project. Never connects to Supabase. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
if (process.env.EURESIA_V410_LAB_CONFIRMED !== "LOCAL_DISPOSABLE_DB_ONLY" ||
  !existsSync("docker-compose.v410.yml") || !existsSync("sql/v496_isolated_qa.sql")) {
  console.error("BLOCKED: run via qa-v410-local-postgres.ps1");
  process.exit(2);
}
const args = ["compose","--project-name","euresia-v410-local","-f","docker-compose.v410.yml",
  "exec","-T","postgres","psql","-X","-t","-A","-v","ON_ERROR_STOP=1",
  "-U","euresia_lab","-d","euresia_v496_sandbox"];
function sql(query) {
  return new Promise((resolve,reject) => {
    const child=spawn("docker",[...args,"-c",query],{shell:false,windowsHide:true});
    let stdout="",stderr="";
    child.stdout.setEncoding("utf8").on("data", x=>{stdout+=x});
    child.stderr.setEncoding("utf8").on("data", x=>{stderr+=x});
    child.on("error",reject);
    child.on("close",code=>resolve({code,stdout,stderr}));
  });
}
function ok(r,label){assert.equal(r.code,0,label+" failed: "+r.stderr.slice(-900));return r.stdout}
const player="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const run="77777777-7777-4777-8777-777777777777";
const event="88888888-8888-4888-8888-888888888888";
const step="99999999-9999-4999-8999-999999999999";
const release="v410-synthetic-local";
const hash=n=>"sha256:"+n.repeat(64);
const quote=v=>"'"+v+"'";
const call=(payload=hash("3"))=>"SELECT euresia_v496_lab.append_answer("+
  [player,run,event,step,release,hash("2"),payload].map(quote).join(",")+");";
try {
  ok(await sql("SELECT euresia_v496_lab.register_player("+quote(player)+"); "+
    "SELECT euresia_v496_lab.register_run("+[player,run].map(quote).join(",")+
    ",ARRAY["+quote(step)+"::uuid],"+[release,"v4.9.1-shadow",hash("1")].map(quote).join(",")+");"),"setup");
  const first=sql("BEGIN; "+call()+" SELECT pg_sleep(2); COMMIT;");
  await new Promise(resolve=>setTimeout(resolve,400));
  const second=sql(call());
  const [a,b]=await Promise.all([first,second]);
  const text=ok(a,"writer A")+ok(b,"writer B");
  assert.equal((text.match(/"duplicate"\s*:\s*false/g)??[]).length,1,"expected one insertion");
  assert.equal((text.match(/"duplicate"\s*:\s*true/g)??[]).length,1,"expected one retry");
  const row=ok(await sql(
    "SELECT (SELECT count(*) FROM euresia_v496_lab.events WHERE run_id="+quote(run)+") || '|' || "+
    "(SELECT revision FROM euresia_v496_lab.players WHERE user_id="+quote(player)+") || '|' || "+
    "(SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id="+quote(run)+
    " AND boundary='before');"),"state").trim();
  assert.equal(row,"1|1|1","double counting: "+row);
  const bad=await sql(call(hash("4")));
  assert.notEqual(bad.code,0,"contradictory retry accepted");
  assert.match(bad.stderr,/Contradictory retry/i);
  const completed=ok(await sql("SELECT euresia_v496_lab.finish_run("+
    [player,run].map(quote).join(",")+");"),"completion");
  assert.match(completed,/"outcome"\s*:\s*"envelope_consistent"/);
  assert.match(completed,/"historicallyAttested"\s*:\s*false/);
  assert.equal(ok(await sql("SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id="+
    quote(run)+";"),"snapshots").trim(),"2");
  console.log("PASS V4.10: concurrent retry idempotent, no double count, both boundaries, no attestation");
} catch(error) {
  console.error("FAIL V4.10 real PostgreSQL QA:",error.message);
  process.exitCode=1;
}
