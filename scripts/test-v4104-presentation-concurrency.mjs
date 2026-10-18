/** Real PostgreSQL concurrency for V4.10.4. Never use production DB. */
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {existsSync} from "node:fs";

if (process.env.EURESIA_V410_LAB_CONFIRMED !== "LOCAL_DISPOSABLE_DB_ONLY" ||
    !existsSync("docker-compose.v410.yml") || !existsSync("sql/v4104_local_presentations.sql")) {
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
  child.on("error",reject);
  child.on("close",code=>resolve({code,stdout,stderr}));
});
const check=(r,label)=>{
  assert.equal(r.code,0,label+": "+r.stderr.slice(-1000));
  return r.stdout;
};
const quote=s=>"'"+String(s).replaceAll("'","''")+"'";
const h=s=>"sha256:"+s.repeat(64);
const p="a5000000-0000-4000-8000-000000000001";
const run="b5000000-0000-4000-8000-000000000001";
const step="c5000000-0000-4000-8000-000000000001";
const interaction="d5000000-0000-4000-8000-000000000001";
const presentation="e5000000-0000-4000-8000-000000000001";
const event="f5000000-0000-4000-8000-000000000001";
const release="lab-v4104-concurrent";
const values=items=>items.map(quote).join(",");
const issue="SELECT euresia_v496_lab.issue_presentation_v4104("+values([p,run,step,presentation])+");";
const submit="SELECT euresia_v496_lab.submit_presented_answer_v4104("+
  values([p,run,event,step,presentation,h("3")])+");";
const race=async (sql,label)=>{
  const a=query("BEGIN; "+sql+" SELECT pg_sleep(1.5); COMMIT;");
  await new Promise(resolve=>setTimeout(resolve,350));
  const b=query(sql);
  const [ra,rb]=await Promise.all([a,b]);
  const combined=check(ra,label+" A")+check(rb,label+" B");
  assert.equal((combined.match(/"duplicate"\s*:\s*false/g)??[]).length,1,label+": one new receipt");
  assert.equal((combined.match(/"duplicate"\s*:\s*true/g)??[]).length,1,label+": one idempotent retry");
  return combined;
};
try {
  const options=JSON.stringify([{id:"a",label:"Premier"},{id:"b",label:"Deuxième"},{id:"c",label:"Troisième"}]);
  const setup=[
    "SELECT euresia_v496_lab.register_player("+quote(p)+");",
    "SELECT euresia_v496_lab.register_run("+values([p,run])+",ARRAY["+
      quote(step)+"::uuid],"+values([release,"v4.9.1-local-shadow",h("1")])+");",
    "INSERT INTO euresia_v496_lab.catalogue_versions_v4104"+
      "(release_id,interaction_id,interaction_type,prompt,options) VALUES ("+
      values([release,interaction,"qcm","La question test possède trois choix."])+","+
      quote(options)+"::jsonb);",
    "SELECT euresia_v496_lab.map_question_v4104("+values([p,run,step,interaction])+");",
  ].join("\n");
  check(await query(setup),"setup");
  const issued=await race(issue,"presentation");
  assert.match(issued,/"browserDisplayAttested"\s*:\s*false/);
  assert.match(issued,/"options"\s*:\s*\[/);
  await race(submit,"canonical+shadow");
  const counts="SELECT "+
    "(SELECT count(*) FROM euresia_v496_lab.presentations_v4104 WHERE run_id="+quote(run)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.events WHERE run_id="+quote(run)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.canonical_attempts_v4102 WHERE run_id="+quote(run)+")||'|'||"+
    "(SELECT revision FROM euresia_v496_lab.players WHERE user_id="+quote(p)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id="+quote(run)+" AND boundary='before');";
  assert.equal(check(await query(counts),"concurrency ledger postconditions").trim(),"1|1|1|1|1");
  const unknown="SELECT euresia_v496_lab.submit_presented_answer_v4104("+
    values([p,run,event,step,"e5000000-0000-4000-8000-000000000099",h("3")])+");";
  assert.notEqual((await query(unknown)).code,0,"unknown presentation must not be accepted");
  const finished=check(await query(
    "SELECT euresia_v496_lab.finish_run("+values([p,run])+");"),"completion");
  assert.match(finished,/"outcome"\s*:\s*"envelope_consistent"/);
  assert.match(finished,/"historicallyAttested"\s*:\s*false/);
  assert.equal(check(await query(
    "SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id="+quote(run)+";"),"snapshots").trim(),"2");
  console.log("PASS V4.10.4: simultaneous presentation issue + answer submit, exactly-once receipts, 2 boundaries, no display attestation");
}catch(e){
  console.error("FAIL V4.10.4:",e instanceof Error?e.message:String(e));
  process.exitCode=1;
}
