// Private Eurésia backup restoration test: Windows + Docker + Supabase CLI.
// NEVER targets the linked remote Supabase database. No app data leaves this PC.
// The restore lab is created OUTSIDE the Git worktree, under LOCALAPPDATA.
// Run: node scripts/verify-v415-backup-local.mjs
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {existsSync,mkdirSync,readFileSync,writeFileSync,statSync} from "node:fs";
import {join,resolve,isAbsolute} from "node:path";
const local=process.env.LOCALAPPDATA;
if(process.platform!=="win32" || !local)throw Error("Windows PowerShell is required.");
const backupsRoot=join(local,"Euresia","Backups");
const name="V415-20261018-180741";
const backup=resolve(backupsRoot,name);
if(!isAbsolute(backup)||!backup.startsWith(resolve(backupsRoot)+"\\"))
 throw Error("Refusing backup outside LOCALAPPDATA/Euresia/Backups.");
const files=["roles.sql","schema.sql","data.sql","auth-data.dump"];
for(const f of files) {
 const file=join(backup,f);
 if(!existsSync(file)||statSync(file).size<100)throw Error("Required backup missing or empty: "+f);
}
const tag=new Date().toISOString().replace(/[:.]/g,"-");
const lab=join(local,"Euresia","RestoreLabs","v415-"+tag);
if(existsSync(lab))throw Error("Isolated restore lab already exists. Refusing to reuse it.");
mkdirSync(lab,{recursive:true});
const env={...process.env};
for(const k of Object.keys(env))
 if(/^(PGHOST|PGPORT|PGUSER|PGPASSWORD|PGDATABASE|DATABASE_URL|DIRECT_URL|SUPABASE_DB_PASSWORD|SUPABASE_DB_URL)$/i.test(k))delete env[k];
function exec(program,args,{cwd=lab,timeout=15*60*1000}={}){
 const r=spawnSync(program,args,{cwd,env,encoding:"utf8",maxBuffer:16*1024*1024,timeout,windowsHide:true});
 if(r.error)throw Error(program+" unavailable or timed out: "+r.error.message);
 if(r.status!==0){
  const detail=(r.stderr||r.stdout||"").trim().slice(-2200);
  throw Error(program+" exited "+r.status+": "+detail);
 }
 return (r.stdout||"").trim();
}
function supabase(command){
 // Command strings below are fixed constants, never derived from backup contents.
 return exec("cmd.exe",["/d","/s","/c","npx --yes supabase "+command]);
}
const localDb={
 PGHOST:"host.docker.internal",
 PGPORT:"54322",
 PGUSER:"postgres",
 PGPASSWORD:"postgres",
 PGDATABASE:"postgres",
 PGSSLMODE:"disable"
};
const dockerPrefix=[
 "run","--rm",
 "--mount","type=bind,source="+backup+",target=/backup,readonly",
 ...Object.entries(localDb).flatMap(([k,v])=>["-e",k+"="+v]),
 "postgres:17"
];
function postgres(program,args){
 return exec("docker",[...dockerPrefix,program,...args]);
}
const report={kind:"euresia-v415-restore-check",utc:new Date().toISOString(),
 mode:"isolated-local-only",backupFolder:name,status:"RUNNING",scope:"critical Auth accounts + application schema/data",
 files:Object.fromEntries(files.map(f=>{
  const src=readFileSync(join(backup,f));
  return [f,{bytes:src.length,sha256:createHash("sha256").update(src).digest("hex")}];
 }))};
function save(){writeFileSync(join(backup,"restore-verification.json"),JSON.stringify(report,null,2)+"\n");}
save();
let initialized=false;
try{
 console.log("1/6 Checking Docker and archive integrity...");
 exec("docker",["info","--format","{{.ServerVersion}}"],{cwd:lab,timeout:30000});
 const toc=postgres("pg_restore",["--list","/backup/auth-data.dump"]);
 for(const table of ["users","identities"])
  if(!new RegExp("TABLE DATA\\s+auth\\s+"+table+"(?:\\s|$)","im").test(toc))
   throw Error("Missing essential Auth backup object: auth."+table);
 console.log("2/6 Starting a BRAND NEW local Supabase instance...");
 console.log("     First startup can download Docker images and take a few minutes.");
 supabase("init"); initialized=true;
 if(existsSync(join(lab,"supabase",".temp","project-ref")))
  throw Error("Restore lab unexpectedly linked to a remote project.");
 supabase("start");
 // Only host.docker.internal:54322 is used for the restore. No remote host is ever passed.
 const identity=postgres("psql",["-X","-A","-t","-w","-v","ON_ERROR_STOP=1",
  "-c","select current_database()||':'||current_user"]);
 if(!identity.includes("postgres:postgres"))throw Error("Refusing unexpected local DB identity.");
 console.log("3/6 Checking built-in local roles and restoring critical Auth accounts...");
 // The CLI-generated roles.sql contains session-level pg_dump settings such as
 // SET log_min_messages, which require superuser privileges on local Supabase.
 // Local Supabase ALREADY provides its managed roles. Do not replay privileged
 // session settings into a managed database; verify the roles exist instead.
 const rolesDump=readFileSync(join(backup,"roles.sql"),"utf8");
 // The role-only CLI dump can include built-in role statements (including
 // a transient cli_login_postgres role) in addition to SET log_min_messages.
 // These must NOT be replayed onto a fresh Supabase-managed local stack.
 // Only recognize a narrow allowlist; any site-specific role is a hard stop.
 const sourceSql=rolesDump.replace(/^\s*--[^\r\n]*/gm,"");
 const managedRoleNames=new Set([
  "postgres","anon","authenticated","service_role","supabase_admin",
  "supabase_auth_admin","cli_login_postgres","cli_login_postgres_readonly"
 ]);
 const statements=sourceSql.split(";").map(x=>x.trim()).filter(Boolean);
 const mentionedRoleNames=[];
 for(const stmt of statements) {
  const roleOperation=stmt.match(/^(?:CREATE|ALTER|DROP)\s+(?:ROLE|USER)\s+"?([a-z0-9_]+)"?/i);
  if(roleOperation){
   const name=roleOperation[1].toLowerCase();
   if(!managedRoleNames.has(name))
    throw Error("roles.sql names a nonstandard role; cannot verify its restore automatically: "+name);
   mentionedRoleNames.push(name);
  }else if(/^GRANT\s+/i.test(stmt)){
   if(!/^GRANT\s+"?postgres"?\s+TO\s+"?cli_login_postgres"?\b/i.test(stmt))
    throw Error("roles.sql includes a nonstandard GRANT; manual review required.");
  }else if(/^(?:REVOKE|DROP)\s+/i.test(stmt)){
   throw Error("roles.sql includes a privilege/drop statement needing manual review.");
  }
 }
 console.log("Role preflight: "+mentionedRoleNames.length+
  " Supabase-managed role statements identified; they will NOT be replayed.");

 const builtIns=postgres("psql",["-X","-A","-t","-w","-v","ON_ERROR_STOP=1",
  "-c","select count(*) from pg_roles where rolname in ('anon','authenticated','service_role','supabase_auth_admin','supabase_admin','postgres')"]);
 if(Number(builtIns.trim())!==6)throw Error("Fresh local Supabase is missing a required built-in role.");
 report.roles={sourceRoleCommands:false,localBuiltInsVerified:true,sourceFilePreserved:true,
  managedRoleStatementCount:mentionedRoleNames.length,managedRolesReplayed:false,
  customRoleParityVerified:false,
  note:"Fresh local Supabase provides managed roles; CLI role settings are retained in backup but not replayed. This is a critical-data recovery check, not complete role/privilege disaster recovery."};
 save();
 // Restore the parent Auth users BEFORE dependent identities. Neither table
 // needs --disable-triggers in a fresh empty Supabase local stack, avoiding
 // superuser-only ALTER TABLE DISABLE TRIGGER ALL.
 for(const table of ["users","identities"]) {
  const targetCount=postgres("psql",["-X","-A","-t","-w","-v","ON_ERROR_STOP=1",
   "-c","select count(*) from auth."+table]);
  if(targetCount.trim()!=="0")throw Error("Local auth."+table+" not empty; refusing to overwrite any accounts.");
  postgres("pg_restore",["--exit-on-error","--single-transaction","--data-only",
   "--no-owner","--no-acl","--schema=auth","--table="+table,
   "--dbname=postgres","/backup/auth-data.dump"]);
 }
 console.log("4/6 Restoring the original application schema and data...");
 postgres("psql",["-X","-q","-w","-v","ON_ERROR_STOP=1","--single-transaction",
  "-f","/backup/schema.sql"]);
 // Disable FK triggers ONLY in this disposable LOCAL restore transaction.
 // The source DB is never connected to by the restore tools.
 postgres("psql",["-X","-q","-w","-v","ON_ERROR_STOP=1","--single-transaction",
  "-c","SET session_replication_role = replica;",
  "-f","/backup/data.sql",
  "-c","SET session_replication_role = origin;"]);
 console.log("5/6 Verifying real player counts, V3 catalogue and ownership integrity...");
 const query=[
  "select json_build_object(",
  "'auth_users',(select count(*) from auth.users),",
  "'auth_identities',(select count(*) from auth.identities),",
  "'profiles',(select count(*) from public.profiles),",
  "'attempts',(select count(*) from public.attempts),",
  "'versioned_questions',(select count(*) from public.interaction_versions_v2),",
  "'v3_questions',(select count(*) from public.selection_interactions_v3),",
  "'global_ratings',(select count(*) from public.user_global_ratings),",
  "'orphan_profiles',(select count(*) from public.profiles p left join auth.users u on u.id=p.id where u.id is null)",
  ")::text;"
 ].join(" ");
 const output=postgres("psql",["-X","-A","-t","-w","-v","ON_ERROR_STOP=1","-c",query]);
 const counts=JSON.parse(output.trim().split(/\r?\n/).at(-1));
 report.counts=counts;
 if(counts.auth_users<24||counts.auth_identities<12||counts.profiles<24||counts.attempts<500||
    counts.v3_questions!==900||counts.versioned_questions<1800||
    counts.global_ratings<20||counts.orphan_profiles!==0)
  throw Error("Restored count/integrity check failed. Inspect restore-verification.json (not the data dumps).");
 report.status="PASS_CRITICAL_RESTORE";
 report.verifiedUtc=new Date().toISOString();
 save();
 console.log("PASS: "+JSON.stringify(counts));
 console.log("Critical app data and accounts restored on an isolated LOCAL Supabase stack.");
 console.log("Other Auth service-managed tables still require a full disaster-recovery rehearsal.");
}catch(e){
 report.status="FAILED";
 report.error=String(e?.message||e).slice(-2200);
 save();
 console.error("RESTORE CHECK FAILED: "+report.error);
 process.exitCode=1;
}finally{
 console.log("6/6 Stopping and erasing only the newly created restore-lab containers...");
 if(initialized){
  try{supabase("stop --no-backup");console.log("Restore-lab Docker volumes removed.");}
  catch(e){console.error("Restore-lab cleanup needs manual review: "+String(e.message).slice(-600));process.exitCode=1;}
 }
 save();
 console.log("SAFE REPORT ONLY: "+join(backup,"restore-verification.json"));
 console.log("Never upload the SQL/dump backups or copy account records into chat.");
}
