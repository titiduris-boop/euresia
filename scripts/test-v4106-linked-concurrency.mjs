/** V4.10.6 concurrency. Disposable local PostgreSQL only. */
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {existsSync} from "node:fs";
if (process.env.EURESIA_V410_LAB_CONFIRMED !== "LOCAL_DISPOSABLE_DB_ONLY" ||
  !existsSync("docker-compose.v410.yml") || !existsSync("sql/v4106_local_evidence_links.sql")) {
  console.error("BLOCKED: invoke from local QA PowerShell runner"); process.exit(2);
}
const args=["compose","--project-name","euresia-v410-local","-f","docker-compose.v410.yml",
  "exec","-T","postgres","psql","-X","-t","-A","-v","ON_ERROR_STOP=1",
  "-U","euresia_lab","-d","euresia_v496_sandbox"];
const query=sql=>new Promise((resolve,reject)=>{
  const child=spawn("docker",[...args,"-c",sql],{windowsHide:true,shell:false});
  let out="",err="";
  child.stdout.setEncoding("utf8").on("data",s=>out+=s);
  child.stderr.setEncoding("utf8").on("data",s=>err+=s);
  child.on("error",reject);
  child.on("close",code=>resolve({code,out,err}));
});
const ok=(r,label)=>{assert.equal(r.code,0,label+": "+r.err.slice(-1000));return r.out.trim()};
const quote=s=>"'"+String(s).replaceAll("'","''")+"'";
const vals=a=>a.map(quote).join(",");
const hash=c=>"sha256:"+c.repeat(64);
const actor="a7000000-0000-4000-8000-000000000001";
const run="b7000000-0000-4000-8000-000000000001";
const step="c7000000-0000-4000-8000-000000000001";
const interaction="d7000000-0000-4000-8000-000000000001";
const presentation="e7000000-0000-4000-8000-000000000001";
const attempt="f7000000-0000-4000-8000-000000000001";
const release="lab-v4106-concurrent";
const issue="SELECT euresia_v496_lab.issue_next_presentation_v4106("+vals([actor,run,step,presentation])+");";
const submit="SELECT euresia_v496_lab.submit_linked_answer_v4106("+vals([actor,run,attempt,step,presentation,hash("3")])+");";
async function race(sql,label){
  const first=query("BEGIN; "+sql+" SELECT pg_sleep(1.2); COMMIT;");
  await new Promise(resolve=>setTimeout(resolve,350));
  const second=query(sql);
  const [a,b]=await Promise.all([first,second]);
  const combined=ok(a,label+" first")+" "+ok(b,label+" second");
  assert.equal((combined.match(/"duplicate"\s*:\s*false/g)??[]).length,1,label+": exactly one new receipt");
  assert.equal((combined.match(/"duplicate"\s*:\s*true/g)??[]).length,1,label+": exactly one idempotent receipt");
  return combined;
}
try{
  const options=JSON.stringify([{id:"a",label:"Première"},{id:"b",label:"Deuxième"}]);
  const init=[
    "SELECT euresia_v496_lab.register_player("+quote(actor)+");",
    "SELECT euresia_v496_lab.register_run("+vals([actor,run])+",ARRAY["+quote(step)+"::uuid],"+vals([release,"v4106-local",hash("1")])+");",
    "INSERT INTO euresia_v496_lab.catalogue_versions_v4104(release_id,interaction_id,interaction_type,prompt,options) VALUES ("+vals([release,interaction,"qcm","Test d'ordre immuable"])+","+quote(options)+"::jsonb);",
    "SELECT euresia_v496_lab.map_question_v4104("+vals([actor,run,step,interaction])+");",
  ].join("\n");
  ok(await query(init),"init");
  const issued=await race(issue,"server-prepared question");
  assert.match(issued,/"browserDisplayAttested"\s*:\s*false/);
  assert.match(issued,/"protocol"\s*:\s*"v4106-linked"/);
  const answer=await race(submit,"canonical answer and evidence link");
  assert.match(answer,/"evidenceLinkPersisted"\s*:\s*true/);
  assert.match(answer,/"scoreComputed"\s*:\s*false/);
  const badId="e7000000-0000-4000-8000-000000000002";
  assert.notEqual((await query("SELECT euresia_v496_lab.submit_linked_answer_v4106("+
    vals([actor,run,attempt,step,badId,hash("3")])+");")).code,0,"mismatched presentation cannot reuse answer");
  const counts="SELECT "+
    "(SELECT count(*) FROM euresia_v496_lab.presentations_v4104 WHERE run_id="+quote(run)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.canonical_attempts_v4102 WHERE run_id="+quote(run)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.events WHERE run_id="+quote(run)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.answer_evidence_links_v4106 WHERE run_id="+quote(run)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id="+quote(run)+" AND boundary='before')||'|'||"+
    "(SELECT revision FROM euresia_v496_lab.players WHERE user_id="+quote(actor)+");";
  assert.equal(ok(await query(counts),"counts"),"1|1|1|1|1|1");
  const audit=ok(await query("SELECT euresia_v496_lab.audit_linked_run_v4106("+vals([actor,run])+");"),"audit");
  assert.match(audit,/"evidenceLinksComplete"\s*:\s*true/);
  assert.match(audit,/"browserDisplayAttested"\s*:\s*false/);
  const completion=ok(await query("SELECT euresia_v496_lab.finish_linked_run_v4106("+vals([actor,run])+");"),"finish");
  assert.match(completion,/"outcome"\s*:\s*"envelope_consistent"/);
  assert.match(completion,/"historicalDeltaAttested"\s*:\s*false/);
  assert.equal(ok(await query("SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id="+quote(run)+";"),"boundaries"),"2");
  assert.match(ok(await query(issue),"issue replay after completion"),/"duplicate"\s*:\s*true/);
  assert.match(ok(await query(submit),"answer replay after completion"),/"duplicate"\s*:\s*true/);
  console.log("PASS V4.10.6 concurrency: exactly one presentation, answer and evidence link; snapshots stable; no calibrated score");
} catch(e){console.error("FAIL V4.10.6:",e instanceof Error?e.message:String(e));process.exitCode=1}
