// Local disposable PostgreSQL only; no remote database URL accepted.
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
const exec = promisify(execFile);
const root = fileURLToPath(new URL("../", import.meta.url));
const name = `cpg-auth-v1-${process.pid}`;
if (spawnSync("docker", ["info", "--format", "{{.ServerVersion}}"], { encoding: "utf8" }).status !== 0) throw new Error("Local Docker required (sandbox approval may be necessary).");
async function sql(query) { const { stdout } = await exec("docker", ["exec", name, "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-At", "-c", query]); return stdout.trim(); }
const claim = (user, username) => sql(`set role service_role; select claim_username_v1(test_uuid(${user}),'${username}')`);
try {
 await exec("docker", ["run", "--detach", "--rm", "--name", name, "--network", "none", "-e", "POSTGRES_HOST_AUTH_METHOD=trust", "-v", `${root}:/workspace:ro`, "postgres:17"]);
 for (let i=0;;i++) {
  if (spawnSync("docker", ["exec", name, "pg_isready", "-h", "127.0.0.1", "-U", "postgres"]).status === 0) break;
  if (i>100) throw new Error("PostgreSQL not ready"); await new Promise(resolve => setTimeout(resolve,100));
 }
 try { await exec("docker", ["exec", name, "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-f", "/workspace/scripts/test-auth-public-identity-v1.sql"]); }
 catch(error) { console.error(error.stdout, error.stderr); throw error; }
 const results = await Promise.all([claim(10,"CultureKing"),claim(11,"cultureking")]);
 assert.equal(results.filter(r => r.endsWith("claimed")).length,1); assert.equal(results.filter(r => r.endsWith("taken")).length,1);
 assert.equal(await sql("select count(*) from profiles where lower(username)='cultureking'"),"1");
 const sameUser = await Promise.all([claim(12,"Concurrent_A"), claim(12,"Concurrent_B")]);
 assert.equal(sameUser.filter(r => r.endsWith("claimed")).length,1); assert.equal(sameUser.filter(r => r.endsWith("already_complete")).length,1);
 const retries = await Promise.all([claim(13,"RetryPlayer"),claim(13,"RetryPlayer")]); assert.ok(retries.every(r=>r.endsWith("claimed")));
 // Ensure the collision waits on an uncommitted unique entry; no TOCTOU.
 const holding = sql("begin; set role service_role; select claim_username_v1(test_uuid(14),'Uncommitted'); select pg_sleep(1); commit;");
 for (let i=0;;i++) {
  if (Number(await sql("select count(*) from pg_stat_activity where query like 'begin; set role service_role;%Uncommitted%' and wait_event='PgSleep'"))>0) break;
  if(i>100) throw new Error("Transaction lock not observed");
 }
 const waiting = claim(15,"uncommitted"); await holding; assert.ok((await waiting).endsWith("taken"));
 console.log("Step 23 PostgreSQL: constraints, RLS, existing data, League, concurrent case collision, same-user claims, retries and transaction visibility passed");
} finally { await exec("docker", ["stop", name]).catch(()=>{}); }
