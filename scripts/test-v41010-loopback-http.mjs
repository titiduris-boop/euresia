/**
 * Eurésia V4.10.10 - disposable loopback HTTP integration.
 * NOT an Eurésia Next.js route, NOT Supabase authentication, NOT browser attestation.
 * Uses the V4.10.9 isolated PostgreSQL lab through local docker compose.
 */
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync } from "node:fs";

if (process.env.EURESIA_V410_LAB_CONFIRMED !== "LOCAL_DISPOSABLE_DB_ONLY" ||
    !existsSync("docker-compose.v410.yml") ||
    !existsSync("sql/v4109_local_proved_capture.sql")) {
  console.error("BLOCKED V4.10.10: use the isolated local PostgreSQL QA runner");
  process.exit(2);
}

const uuid = s => typeof s === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(s);
const quote = s => "'" + String(s).replaceAll("'", "''") + "'";
const list = values => values.map(quote).join(",");
const digest = value => "sha256:" + createHash("sha256").update(value,"utf8").digest("hex");
const stableId = (kind,run,step) => {
  const hex=createHash("sha256").update("euresia-v41010-local-"+kind+"|"+run+"|"+step).digest("hex");
  return hex.slice(0,8)+"-"+hex.slice(8,12)+"-4"+hex.slice(13,16)+"-8"+hex.slice(17,20)+"-"+hex.slice(20,32);
};
class HttpRejection extends Error {
  constructor(status,reason) { super(reason); this.status=status; }
}
const pgArgs=[
  "compose","--project-name","euresia-v410-local","-f","docker-compose.v410.yml",
  "exec","-T","postgres","psql","-X","-q","-t","-A","-v","ON_ERROR_STOP=1",
  "-U","euresia_lab","-d","euresia_v496_sandbox"
];
function pg(sql) {
  return new Promise((resolve,reject)=>{
    const child=spawn("docker",[...pgArgs,"-c",sql],{shell:false,windowsHide:true});
    let output="",errors="";
    child.stdout.setEncoding("utf8").on("data",chunk=>output+=chunk);
    child.stderr.setEncoding("utf8").on("data",chunk=>errors+=chunk);
    child.on("error",reject);
    child.on("close",code=>resolve({code,output:output.trim(),errors}));
  });
}
async function trustedSql(sql) {
  const result=await pg(sql);
  if(result.code!==0) throw new Error("Local test fixture failed: "+result.errors.slice(-1200));
  return result.output;
}
async function protectedSql(sql) {
  const result=await pg(sql);
  if(result.code!==0 || !result.output) throw new HttpRejection(409,"Transaction refused");
  try {
    const receipt=JSON.parse(result.output);
    if(receipt===null) throw new HttpRejection(409,"Transaction refused");
    return receipt;
  } catch(error) {
    if(error instanceof HttpRejection) throw error;
    throw new HttpRejection(503,"Database receipt unavailable");
  }
}
const actor="ab100000-0000-4000-8000-000000000001";
const intruder="ab100000-0000-4000-8000-000000000002";
const mission="bb100000-0000-4000-8000-000000000001";
const stepOne="cb100000-0000-4000-8000-000000000001";
const stepTwo="cb100000-0000-4000-8000-000000000002";
const interactionOne="db100000-0000-4000-8000-000000000001";
const interactionTwo="db100000-0000-4000-8000-000000000002";
const release="lab-v41010-local-transport";
const actorToken=randomBytes(32).toString("hex");
const intruderToken=randomBytes(32).toString("hex");
const tokens=new Map([[actorToken,actor],[intruderToken,intruder]]);

async function fixtures() {
  const options1=JSON.stringify([{id:"b",label:"Deuxième réponse"},{id:"a",label:"Première réponse"}]);
  const options2=JSON.stringify([{id:"x",label:"Atlantique"},{id:"y",label:"Pacifique"}]);
  await trustedSql([
    "SELECT euresia_v496_lab.register_player("+quote(actor)+");",
    "SELECT euresia_v496_lab.register_player("+quote(intruder)+");",
    "SELECT euresia_v496_lab.register_run("+list([actor,mission])+
       ",ARRAY["+quote(stepOne)+"::uuid,"+quote(stepTwo)+"::uuid],"+
       list([release,"v41010-local-only",digest("local-harness")])+");",
    "INSERT INTO euresia_v496_lab.catalogue_versions_v4104"+
       "(release_id,interaction_id,interaction_type,prompt,options) VALUES ("+
       list([release,interactionOne,"qcm","Quelle réponse doit être conservée ?"])+","+quote(options1)+"::jsonb),("+
       list([release,interactionTwo,"qcm","Quel océan est représenté ?"])+","+quote(options2)+"::jsonb);",
    "INSERT INTO euresia_v496_lab.public_difficulties_v4107"+
       "(release_id,interaction_id,base_difficulty) VALUES ("+
       list([release,interactionOne])+",1),("+list([release,interactionTwo])+",2);",
    "SELECT euresia_v496_lab.map_question_v4104("+list([actor,mission,stepOne,interactionOne])+");",
    "SELECT euresia_v496_lab.map_question_v4104("+list([actor,mission,stepTwo,interactionTwo])+");",
  ].join("\n"));
}
async function parseBody(req) {
  let size=0,source="";
  for await (const fragment of req) {
    size+=fragment.length;
    if(size>8192) throw new HttpRejection(413,"Payload too large");
    source+=fragment.toString("utf8");
  }
  let body;
  try { body=JSON.parse(source); } catch { throw new HttpRejection(400,"Malformed JSON"); }
  if(!body || typeof body!=="object" || Array.isArray(body)) throw new HttpRejection(400,"Invalid body");
  return body;
}
const exact=(body,keys)=>Object.keys(body).length===keys.length&&keys.every(key=>Object.hasOwn(body,key));
function render(res,status,body) {
  const json=JSON.stringify(body);
  res.writeHead(status,{"content-type":"application/json; charset=utf-8","cache-control":"no-store",
    "x-content-type-options":"nosniff","content-length":Buffer.byteLength(json)});
  res.end(json);
}
async function handle(req,res) {
  try {
    if(req.method!=="POST" || !["/presentation","/answer","/finish"].includes(req.url)) {
      throw new HttpRejection(404,"Route unavailable");
    }
    const header=req.headers.authorization;
    const match=typeof header==="string"?/^Bearer ([a-f0-9]{64})$/.exec(header):null;
    const currentActor=match?tokens.get(match[1]):null;
    if(!currentActor) throw new HttpRejection(401,"Unauthenticated test session");
    const body=await parseBody(req);
    if(!uuid(body.runId)) throw new HttpRejection(400,"Invalid run");
    if(req.url==="/presentation") {
      if(!exact(body,["runId","stepId"]) || !uuid(body.stepId)) {
        throw new HttpRejection(400,"Invalid presentation request");
      }
      const presentationId=stableId("presentation",body.runId,body.stepId);
      const receipt=await protectedSql("SELECT euresia_v496_lab.issue_proved_presentation_v4109("+
        list([currentActor,body.runId,body.stepId,presentationId])+");");
      return render(res,200,{phase:"presentation",receipt});
    }
    if(req.url==="/answer") {
      if(!exact(body,["runId","stepId","presentationId","answer"]) ||
         !uuid(body.stepId) || !uuid(body.presentationId) ||
         !body.answer || typeof body.answer!=="object" || Array.isArray(body.answer) ||
         !exact(body.answer,["optionId"]) || typeof body.answer.optionId!=="string" ||
         Buffer.byteLength(body.answer.optionId,"utf8")>100) {
        throw new HttpRejection(400,"Invalid answer request");
      }
      // Server-owned presentation is read from the isolated DB, not client metadata.
      const presentation=await protectedSql(
        "SELECT jsonb_build_object('render',public_render) FROM "+
        "euresia_v496_lab.presentations_v4104 WHERE run_id="+quote(body.runId)+
        " AND step_id="+quote(body.stepId)+" AND presentation_id="+quote(body.presentationId)+
        " AND user_id="+quote(currentActor)+";");
      const shown=presentation.render;
      if(!shown || shown.type!=="qcm" || !Array.isArray(shown.options) ||
          !shown.options.some(opt=>opt.id===body.answer.optionId)) {
        throw new HttpRejection(400,"Answer is not among the shown choices");
      }
      const hash=digest("EURESIA-V41010-LOCAL-QCM-V1\n"+JSON.stringify(body.answer));
      const attemptId=stableId("attempt",body.runId,body.stepId);
      const receipt=await protectedSql("SELECT euresia_v496_lab.submit_proved_answer_v4109("+
         list([currentActor,body.runId,attemptId,body.stepId,body.presentationId,hash])+");");
      return render(res,200,{phase:"answer",receipt});
    }
    if(!exact(body,["runId"])) throw new HttpRejection(400,"Invalid finish request");
    const receipt=await protectedSql("SELECT euresia_v496_lab.finish_proved_run_v4109("+
      list([currentActor,body.runId])+");");
    return render(res,200,{phase:"finish",receipt});
  } catch(error) {
    if(error instanceof HttpRejection) return render(res,error.status,{error:error.message});
    // Never expose PostgreSQL stack traces, credentials or query fragments.
    return render(res,503,{error:"Local transport unavailable"});
  }
}
let server;
let checks=0;
async function request(base,route,body,token=actorToken) {
  const response=await fetch(base+route,{method:"POST",headers:{
    "content-type":"application/json",
    ...(token?{"authorization":"Bearer "+token}:{})
  },body:JSON.stringify(body),redirect:"error"});
  const data=await response.json();
  return {status:response.status,data};
}
function status(actual,expected,label) {
  assert.equal(actual.status,expected,label+" "+JSON.stringify(actual.data));
  checks++;
}
try {
  await fixtures();
  server=createServer((req,res)=>{void handle(req,res);});
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
  const address=server.address();
  assert.equal(address.address,"127.0.0.1");
  const base="http://127.0.0.1:"+address.port;
  const present1={runId:mission,stepId:stepOne},present2={runId:mission,stepId:stepTwo};
  const id1=stableId("presentation",mission,stepOne),id2=stableId("presentation",mission,stepTwo);
  const answer1={runId:mission,stepId:stepOne,presentationId:id1,answer:{optionId:"a"}};
  const answer2={runId:mission,stepId:stepTwo,presentationId:id2,answer:{optionId:"x"}};

  status(await request(base,"/presentation",present1,null),401,"missing session rejected");
  status(await request(base,"/presentation",{...present1,userId:actor}),400,"forged identity rejected");
  status(await request(base,"/presentation",present1,intruderToken),409,"foreign owner rejected");
  status(await request(base,"/presentation",present2),409,"future question rejected");
  status(await request(base,"/answer",answer1),409,"answer without presentation rejected");

  const opened=await Promise.all([request(base,"/presentation",present1),request(base,"/presentation",present1)]);
  opened.forEach(r=>status(r,200,"concurrent presentation"));
  assert.deepEqual(opened.map(x=>x.data.receipt.duplicate).sort(),[false,true]);
  assert.ok(opened.every(x=>x.data.receipt.proofPersisted===true &&
    x.data.receipt.browserDisplayAttested===false && x.data.receipt.scoringEnabled===false));
  checks++;
  status(await request(base,"/finish",{runId:mission}),409,"premature completion rejected");
  status(await request(base,"/answer",{...answer1,answer:{optionId:"z"}}),400,"unshown option rejected");
  status(await request(base,"/answer",{...answer1,extra:"actor"}),400,"extra client metadata rejected");
  status(await request(base,"/answer",answer1,intruderToken),409,"foreign actor answer rejected");

  const answered=await Promise.all([request(base,"/answer",answer1),request(base,"/answer",answer1)]);
  answered.forEach(r=>status(r,200,"concurrent answer"));
  assert.deepEqual(answered.map(x=>x.data.receipt.duplicate).sort(),[false,true]);
  assert.ok(answered.every(x=>x.data.receipt.proofPersisted===true &&
    x.data.receipt.evidenceLinkPersisted===true && x.data.receipt.scoringEnabled===false));
  checks++;
  status(await request(base,"/answer",{...answer1,answer:{optionId:"b"}}),409,"conflicting answer replay rejected");
  status(await request(base,"/answer",answer2),409,"second answer without receipt rejected");
  status(await request(base,"/presentation",present2),200,"next question prepared");
  status(await request(base,"/answer",answer2),200,"next answer persisted");
  const completed=await request(base,"/finish",{runId:mission});
  status(completed,200,"fully evidenced mission completed");
  assert.equal(completed.data.receipt.provedCaptureComplete,true);
  assert.equal(completed.data.receipt.scoringEnabled,false); checks++;
  status(await request(base,"/finish",{runId:mission}),200,"finish replay idempotent");
  status(await request(base,"/answer",answer2),200,"answer replay after finish");

  const audit=JSON.parse(await trustedSql("SELECT euresia_v496_lab.audit_proved_run_v4109("+
    list([actor,mission])+");"));
  assert.equal(audit.provedCaptureComplete,true);
  assert.equal(audit.provedLinkedAnswerCount,2);
  assert.equal(audit.browserDisplayAttested,false);
  assert.equal(audit.scoringEnabled,false);
  checks+=4;

  const facts=await trustedSql(
    "SELECT (SELECT count(*) FROM euresia_v496_lab.proved_presentations_v4109 WHERE run_id="+quote(mission)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.canonical_attempts_v4102 WHERE run_id="+quote(mission)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.answer_evidence_links_v4106 WHERE run_id="+quote(mission)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id="+quote(mission)+")||'|'||"+
    "(SELECT count(*) FROM euresia_v496_lab.snapshots WHERE run_id="+quote(mission)+" AND score IS NOT NULL);");
  assert.equal(facts,"2|2|2|2|0"); checks++;
  console.log("PASS V4.10.10: "+checks+" loopback HTTP assertions; synthetic sessions, two proven questions, retries, isolation, no score");
} catch(error) {
  console.error("FAIL V4.10.10:",error instanceof Error?error.message:String(error));
  process.exitCode=1;
} finally {
  if(server) await new Promise(resolve=>server.close(resolve));
}
