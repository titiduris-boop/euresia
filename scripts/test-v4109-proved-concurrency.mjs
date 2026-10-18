/** V4.10.9 real PostgreSQL concurrency. LOCAL DISPOSABLE QA ONLY. */
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {existsSync} from "node:fs";

if (process.env.EURESIA_V410_LAB_CONFIRMED !== "LOCAL_DISPOSABLE_DB_ONLY" ||
    !existsSync("docker-compose.v410.yml") ||
    !existsSync("sql/v4109_local_proved_capture.sql")) {
  console.error("BLOCKED: use scripts/qa-v410-local-postgres.ps1 on a local Docker context");
  process.exit(2);
}

const args=["compose","--project-name","euresia-v410-local","-f","docker-compose.v410.yml",
  "exec","-T","postgres","psql","-X","-t","-A","-v","ON_ERROR_STOP=1",
  "-U","euresia_lab","-d","euresia_v496_sandbox"];
function query(sql) {
  return new Promise((resolve,reject)=>{
    const child=spawn("docker",[...args,"-c",sql],{windowsHide:true,shell:false});
    let out="",err="";
    child.stdout.setEncoding("utf8").on("data",s=>out+=s);
    child.stderr.setEncoding("utf8").on("data",s=>err+=s);
    child.on("error",reject);
    child.on("close",code=>resolve({code,out,err}));
  });
}
const ok=(result,label)=>{
  assert.equal(result.code,0,label+": "+result.err.slice(-1000));
  return result.out.trim();
};
const sqlQuote=value=>"'"+String(value).replaceAll("'","''")+"'";
const values=items=>items.map(sqlQuote).join(",");
const hash=c=>"sha256:"+c.repeat(64);

const actor="aa000000-0000-4000-8000-000000000001";
const run="ba000000-0000-4000-8000-000000000001";
const step="ca000000-0000-4000-8000-000000000001";
const interaction="da000000-0000-4000-8000-000000000001";
const presentation="ea000000-0000-4000-8000-000000000001";
const attempt="fa000000-0000-4000-8000-000000000001";
const release="lab-v4109-concurrent";
const issue="SELECT euresia_v496_lab.issue_proved_presentation_v4109("+
  values([actor,run,step,presentation])+");";
const submit="SELECT euresia_v496_lab.submit_proved_answer_v4109("+
  values([actor,run,attempt,step,presentation,hash("3")])+");";

async function race(sql,label) {
  const a=query("BEGIN; "+sql+" SELECT pg_sleep(1.2); COMMIT;");
  await new Promise(resolve=>setTimeout(resolve,350));
  const b=query(sql);
  const [ra,rb]=await Promise.all([a,b]);
  const output=ok(ra,label+" first")+" "+ok(rb,label+" second");
  assert.equal((output.match(/"duplicate"\s*:\s*false/g)??[]).length,1,
    label+": expected one newly committed receipt");
  assert.equal((output.match(/"duplicate"\s*:\s*true/g)??[]).length,1,
    label+": expected one idempotent replay");
  return output;
}

try {
  const options=JSON.stringify([{id:"b",label:"Deuxième"},{id:"a",label:"Première"}]);
  const setup=[
    "SELECT euresia_v496_lab.register_player("+sqlQuote(actor)+");",
    "SELECT euresia_v496_lab.register_run("+
      values([actor,run])+",ARRAY["+sqlQuote(step)+"::uuid],"+
      values([release,"v4109-local-shadow",hash("1")])+");",
    "INSERT INTO euresia_v496_lab.catalogue_versions_v4104"+
      "(release_id,interaction_id,interaction_type,prompt,options) VALUES ("+
      values([release,interaction,"qcm","Test V4.10.9 : identité des preuves"])+","+
      sqlQuote(options)+"::jsonb);",
    "INSERT INTO euresia_v496_lab.public_difficulties_v4107"+
      "(release_id,interaction_id,base_difficulty) VALUES ("+
      values([release,interaction])+",2);",
    "SELECT euresia_v496_lab.map_question_v4104("+values([actor,run,step,interaction])+");",
  ].join("\n");
  ok(await query(setup),"setup");

  const issued=await race(issue,"atomic presentation+canonical proof");
  assert.match(issued,/"proofPersisted"\s*:\s*true/);
  assert.match(issued,/"browserDisplayAttested"\s*:\s*false/);
  assert.match(issued,/"publicContentDigest"\s*:\s*"sha256:[0-9a-f]{64}"/);
  const answered=await race(submit,"atomic answer+evidence link");
  assert.match(answered,/"evidenceLinkPersisted"\s*:\s*true/);
  assert.match(answered,/"scoringEnabled"\s*:\s*false/);

  const badPresentation="ea000000-0000-4000-8000-000000000099";
  const alteredIssue="SELECT euresia_v496_lab.issue_proved_presentation_v4109("+
    values([actor,run,step,badPresentation])+");";
  assert.notEqual((await query(alteredIssue)).code,0,"contradictory presentation replay must fail");
  const alteredAnswer="SELECT euresia_v496_lab.submit_proved_answer_v4109("+
    values([actor,run,attempt,step,presentation,hash("f")])+");";
  assert.notEqual((await query(alteredAnswer)).code,0,"contradictory answer replay must fail");

  const counts="SELECT "+
    "(SELECT count(*) FROM euresia_v496_lab.presentations_v4104 WHERE run_id="+sqlQuote(run)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.proved_presentations_v4109 WHERE run_id="+sqlQuote(run)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.canonical_attempts_v4102 WHERE run_id="+sqlQuote(run)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.answer_evidence_links_v4106 WHERE run_id="+sqlQuote(run)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.events WHERE run_id="+sqlQuote(run)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id="+sqlQuote(run)+" AND boundary='before')||'|'||"+
    "(SELECT revision FROM euresia_v496_lab.players WHERE user_id="+sqlQuote(actor)+");";
  assert.equal(ok(await query(counts),"transaction postconditions"),"1|1|1|1|1|1|1");

  const audit="SELECT euresia_v496_lab.audit_proved_run_v4109("+values([actor,run])+");";
  assert.match(ok(await query(audit),"audit before completion"),/"provedCaptureComplete"\s*:\s*true/);
  const finish="SELECT euresia_v496_lab.finish_proved_run_v4109("+values([actor,run])+");";
  assert.match(ok(await query(finish),"finish"),/"provedCaptureComplete"\s*:\s*true/);
  assert.match(ok(await query(audit),"audit after completion"),/"historicalDeltaAttested"\s*:\s*false/);
  const snapshots="SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id="+sqlQuote(run)+";";
  assert.equal(ok(await query(snapshots),"snapshots"),"2");
  assert.match(ok(await query(issue),"presentation replay post-completion"),/"duplicate"\s*:\s*true/);
  assert.match(ok(await query(submit),"answer replay post-completion"),/"duplicate"\s*:\s*true/);
  console.log("PASS V4.10.9 disposable PostgreSQL: 1 proof, 1 answer, 1 link, two boundaries, concurrent replay, no score");
} catch(error) {
  console.error("FAIL V4.10.9:",error instanceof Error?error.message:String(error));
  process.exitCode=1;
}
