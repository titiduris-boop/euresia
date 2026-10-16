/**
 * PostgreSQL staging harness — only LOCAL DISPOSABLE databases.
 * Never runs against the active Supabase project or non-loopback hosts.
 * Requires psql in PATH, EURESIA_V496_LOCAL_URL, an exact confirmation token,
 * and explicit --execute. Does not print credentials.
 */
import {spawnSync} from "node:child_process";
import {existsSync} from "node:fs";
const urlText=process.env.EURESIA_V496_LOCAL_URL;
const confirm=process.env.EURESIA_V496_CONFIRM;
if (!process.argv.includes("--execute") || confirm!=="LOCAL_DISPOSABLE_DB_ONLY" || !urlText){
 console.error("BLOCKED: set EURESIA_V496_LOCAL_URL and EURESIA_V496_CONFIRM=LOCAL_DISPOSABLE_DB_ONLY then pass --execute; otherwise SQL is never applied.");
 process.exit(2);
}
let url;
try{url=new URL(urlText);}catch{console.error("Invalid PostgreSQL URL");process.exit(2);}
const hostname=url.hostname.replace(/^\[|\]$/g,"");
const dbname=decodeURIComponent(url.pathname.slice(1));
if(!["localhost","127.0.0.1","::1"].includes(hostname)||!dbname.startsWith("euresia_v496_")||
 !["postgres:","postgresql:"].includes(url.protocol) || urlText.includes("ishxjyxupdjooiundlfq")){
 console.error("BLOCKED: only loopback PostgreSQL databases named euresia_v496_* are eligible. No hosted Supabase URL allowed.");
 process.exit(2);
}
const files=["sql/v496_isolated_lab.sql","sql/v496_isolated_qa.sql"];
const env={...process.env,PGHOST:hostname,PGPORT:url.port||"5432",PGUSER:decodeURIComponent(url.username||"postgres"),
 PGPASSWORD:decodeURIComponent(url.password),PGDATABASE:dbname};
for(const file of files){
 if(!existsSync(file)){console.error(`Missing ${file}; run from the Eurésia repo root.`);process.exit(2);}
 console.log(`LOCAL ISOLATED QA: ${file} on database ${dbname}`);
 const result=spawnSync("psql",["-X","-w","-v","ON_ERROR_STOP=1","-f",file],{env,encoding:"utf8",maxBuffer:4*1024*1024});
 if(result.error||result.status!==0){console.error(`FAILED: ${file}`,result.error?.message||`code ${result.status}`);
  console.error((result.stderr||"").replaceAll(urlText,"[REDACTED]").slice(-4000));process.exit(1);}
 if(file.endsWith("_qa.sql")&&!(result.stderr+result.stdout).includes("PASS V4.9.6")){
  console.error("QA completed but PASS witness missing");process.exit(1);
 }
}
console.log("PASS: isolated PostgreSQL schema + rollback QA; NO application scoring or production database touched.");
