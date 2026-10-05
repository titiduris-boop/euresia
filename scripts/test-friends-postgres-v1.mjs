// Only disposable Docker PostgreSQL; no database URL or production credentials.
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
const exec = promisify(execFile);
const root = fileURLToPath(new URL("../", import.meta.url));
const name = `cpg-friends-v1-${process.pid}`;
if (spawnSync("docker", ["info", "--format", "{{.ServerVersion}}"], {encoding: "utf8"}).status !== 0) throw new Error("Local Docker PostgreSQL required; no PostgreSQL tests have passed.");
async function sql(query) {
  const {stdout} = await exec("docker", ["exec", name, "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-Atq", "-c", query]);
  return stdout.trim();
}
const u = n => `test_uuid(${n})`;
const rpc = (fn, args) => sql(`set role service_role; select public.${fn}_v1(${args})`);
// Encode test text as UTF-8 data: quotes/backslashes must reach the RPC literally.
const literal = value => `convert_from(decode('${Buffer.from(value, "utf8").toString("hex")}','hex'),'UTF8')`;
const send = (actor, target) => rpc("send_friend_request", `${u(actor)},${literal(target)}`);
const request = (a,b) => sql(`select id from friend_requests where requester_id=${u(a)} and addressee_id=${u(b)} and status='pending'`);
const respond = (action, actor, id) => rpc(`${action}_friend_request`, `${u(actor)},'${id}'`);
const overview = async actor => JSON.parse(await rpc("get_friends_overview", u(actor)));
const search = async (actor, query) => JSON.parse(await sql(`set role service_role; select coalesce(jsonb_agg(t),'[]') from search_friend_candidates_v1(${u(actor)},${literal(query)}) t`));
async function observe(query, label) {
  const deadline=Date.now()+8000;
  while (Date.now()<deadline) {
    if (Number(await sql(query))>0) return;
    await new Promise(resolve=>setTimeout(resolve,25));
  }
  throw new Error(`Real concurrent transaction not observed: ${label}`);
}
try {
  await exec("docker", ["run", "--detach", "--rm", "--name", name, "--network", "none", "-e", "POSTGRES_HOST_AUTH_METHOD=trust", "-v", `${root}:/workspace:ro`, "postgres:17"]);
  for (let i=0;;i++) {
    if (spawnSync("docker", ["exec",name,"pg_isready","-h","127.0.0.1","-U","postgres"]).status===0) break;
    if(i>100) throw new Error("PostgreSQL not ready");
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  try { await exec("docker", ["exec",name,"psql","-U","postgres","-v","ON_ERROR_STOP=1","-f","/workspace/scripts/test-friends-v1.sql"]); }
  catch(error) { console.error(error.stdout,error.stderr); throw error; }
  await sql(`update profiles set username='Ab_C' where id=${u(54)};
    update profiles set username='abc_X' where id=${u(55)};
    update profiles set username='abcx' where id=${u(56)};`);
  for (const query of ["abc", "ABC", "  abc  "]) {
    assert.deepEqual((await search(50,query)).map(r=>r.username),["abc","abc_X","abcx"]);
  }
  assert.deepEqual(await search(50,"Ab_C"),[{username:"Ab_C",relation_state:"none"}]);
  assert.deepEqual(await search(50,"abc_"),[{username:"abc_X",relation_state:"none"}]);
  for (const query of ["%%%", "abc%", "\\abc", "'", '\"', "'abc", '\"abc', "x".repeat(10000), "  ab  "]) {
    assert.deepEqual(await search(50,query),[],`literal/bounded query ${query.slice(0,30)}`);
  }
  assert.deepEqual(await search(50,"aLp"),[]); // current user excluded
  assert.deepEqual(await search(51,"aLp"),[{username:"Alpha",relation_state:"none"}]);
  assert.deepEqual(await search(50,"__"),[]);
  assert.deepEqual(await search(50,"___"),[{username:"Literal___Name",relation_state:"none"}]);
  assert.deepEqual(await search(50,"%_%"),[]);
  assert.equal((await search(50,"pLaYeR")).length,10);
  const candidates=await search(50,"Player");
  for(const c of candidates) assert.deepEqual(Object.keys(c).sort(),["relation_state","username"]);
  assert.doesNotMatch(JSON.stringify(candidates), /email|PRIVATE|metadata|00000000-0000/);
  assert.equal(await send(50,"ALPHA"),"self_add");
  assert.equal(await send(50,"NobodyExists"),"not_found");
  assert.equal(await send(100,"Alpha"),"identity_required");
  assert.equal(await send(50,"bRaVo"),"sent");
  assert.equal(await send(50,"Bravo"),"pending_outgoing");
  assert.equal(await send(51,"Alpha"),"incoming_pending");
  assert.equal(await sql("select count(*) from friend_requests"),"1");
  assert.equal((await search(50,"Bra"))[0].relation_state,"outgoing_pending");
  assert.equal((await search(51,"Alp"))[0].relation_state,"incoming_pending");
  const id=await request(50,51);
  assert.deepEqual((await overview(51)).received,[{requestId:id,username:"Alpha"}]);
  assert.deepEqual((await overview(50)).sent,[{requestId:id,username:"Bravo"}]);
  await assert.rejects(sql(`insert into friend_requests(requester_id,addressee_id,status) values(${u(51)},${u(50)},'pending')`), /duplicate key/);
  assert.equal(await respond("accept",52,id),"forbidden");
  assert.equal(await respond("accept",50,id),"forbidden");
  assert.equal(await respond("decline",50,id),"forbidden");
  assert.equal(await respond("cancel",51,id),"forbidden");
  assert.equal(await respond("accept",51,id),"accepted");
  assert.equal(await send(50,"Bravo"),"already_friends");
  assert.equal((await search(50,"Bra"))[0].relation_state,"friend");
  assert.deepEqual((await overview(50)).friends,[{username:"Bravo"}]);
  assert.deepEqual(await overview(52),{received:[],sent:[],friends:[]});
  assert.doesNotMatch(JSON.stringify(await overview(50)), /email|PRIVATE|metadata|00000000-0000/);
  assert.equal(await sql(`select count(*) from friendships where user_a_id=${u(50)} and user_b_id=${u(51)}`),"1");
  assert.equal(await sql(`select status='accepted' and responded_at is not null from friend_requests where id='${id}'`),"t");
  assert.equal(await rpc("remove_friend", `${u(52)},'Bravo'`),"removed");
  assert.equal(await sql("select count(*) from friendships"),"1"); // C cannot delete A/B
  assert.equal(await rpc("remove_friend", `${u(50)},'Bravo'`),"removed");
  assert.equal(await rpc("remove_friend", `${u(50)},'Bravo'`),"removed");
  assert.equal(await sql("select count(*) from friendships"),"0");
  assert.equal(await sql(`select status from friend_requests where id='${id}'`),"accepted");
  assert.equal(await respond("accept",51,id),"accepted"); // stale retry must not resurrect removed friendship
  assert.equal(await sql("select count(*) from friendships"),"0");
  assert.equal(await send(51,"Alpha"),"sent");
  const newId=await request(51,50); assert.notEqual(newId,id);
  assert.equal(await respond("decline",50,newId),"declined");
  assert.equal(await respond("decline",50,newId),"declined");
  assert.equal(await respond("accept",50,newId),"not_pending");
  assert.equal(await send(50,"Bravo"),"sent");
  const cancelled=await request(50,51);
  assert.equal(await respond("cancel",50,cancelled),"cancelled");
  assert.equal(await respond("cancel",50,cancelled),"cancelled");
  assert.equal(await respond("decline",51,cancelled),"not_pending");
  assert.equal(await sql("select count(*) from friendships"),"0");
  assert.equal(await sql("select count(*) from friend_requests where status<>'pending' and responded_at is null"),"0");
  assert.equal(await respond("accept",51,"ffffffff-ffff-ffff-ffff-ffffffffffff"),"not_found");
  // Knowing the request ID never authorizes any of the response RPCs.
  for (const action of ["accept","decline","cancel"]) assert.equal(await respond(action,52,id),"forbidden");
  // Complete state matrix: only retries of the actual terminal status succeed.
  for (const [terminal, requestId, requester, addressee] of [
    ["accepted",id,50,51], ["declined",newId,51,50], ["cancelled",cancelled,50,51],
  ]) {
    const before=await sql(`select row_to_json(r) from friend_requests r where id='${requestId}'`);
    for (const [action,outcome] of [["accept","accepted"],["decline","declined"],["cancel","cancelled"]]) {
      assert.equal(await respond(action,action==="cancel"?requester:addressee,requestId),outcome===terminal?terminal:"not_pending");
    }
    assert.equal(await sql(`select row_to_json(r) from friend_requests r where id='${requestId}'`),before);
  }
  // A -> B -> accept -> unfriend -> NEW A -> B -> accept, preserving history.
  assert.equal(await send(50,"Bravo"),"sent");
  const refriendId=await request(50,51); assert.notEqual(refriendId,id);
  assert.equal(await respond("accept",51,refriendId),"accepted");
  assert.equal(await respond("accept",51,id),"accepted");
  assert.equal(await sql(`select count(*) from friendships where user_a_id=${u(50)} and user_b_id=${u(51)}`),"1");
  assert.equal(await sql(`select count(*) from friend_requests where id in ('${id}','${refriendId}') and status='accepted'`),"2");

  // Force both lock orders for competing transitions; inspect a real blocked connection.
  async function serialRace(first, second) {
    const holder=sql(`begin; set local application_name='friends-hardening-holder'; set local statement_timeout='12s';
      set role service_role; select ${first}; select pg_sleep(1.5); commit;`);
    await observe("select count(*) from pg_stat_activity where application_name='friends-hardening-holder' and wait_event='PgSleep'","race holder");
    const waiter=sql(`set application_name='friends-hardening-waiter'; set statement_timeout='12s'; set role service_role; select ${second}`);
    await observe("select count(*) from pg_locks l join pg_stat_activity a on a.pid=l.pid where a.application_name='friends-hardening-waiter' and l.locktype='advisory' and not l.granted","race waiter");
    const firstResult=(await holder).trim();
    const secondResult=await waiter;
    return [firstResult,secondResult];
  }
  let nextUser=65;
  for (const [firstAction,secondAction,terminal] of [
    ["accept","decline","accepted"], ["decline","accept","declined"],
    ["accept","cancel","accepted"], ["cancel","accept","cancelled"],
    ["decline","cancel","declined"], ["cancel","decline","cancelled"],
  ]) {
    const a=nextUser++,b=nextUser++;
    await send(a,`Player_${String(b).padStart(3,"0")}`); const rid=await request(a,b);
    const expression=action=>`${action}_friend_request_v1(${u(action==="cancel"?a:b)},'${rid}')`;
    assert.deepEqual(await serialRace(expression(firstAction),expression(secondAction)),[terminal,"not_pending"]);
    assert.equal(await sql(`select status from friend_requests where id='${rid}'`),terminal);
    assert.equal(await sql(`select count(*) from friendships where user_a_id=${u(a)} and user_b_id=${u(b)}`),terminal==="accepted"?"1":"0");
  }
  for (const order of ["accept-first","remove-first"]) {
    const a=nextUser++,b=nextUser++;
    await send(a,`Player_${String(b).padStart(3,"0")}`); const rid=await request(a,b);
    const accept=`accept_friend_request_v1(${u(b)},'${rid}')`;
    const remove=`remove_friend_v1(${u(a)},'Player_${String(b).padStart(3,"0")}')`;
    assert.deepEqual(await serialRace(...(order==="accept-first"?[accept,remove]:[remove,accept])),order==="accept-first"?["accepted","removed"]:["removed","accepted"]);
    assert.equal(await sql(`select count(*) from friendships where user_a_id=${u(a)} and user_b_id=${u(b)}`),order==="accept-first"?"0":"1");
    assert.equal(await sql(`select status from friend_requests where id='${rid}'`),"accepted");
  }
  for (const order of ["send-first","remove-first"]) {
    const a=nextUser++,b=nextUser++; const target=`Player_${String(b).padStart(3,"0")}`;
    await send(a,target); await respond("accept",b,await request(a,b));
    const sendExpr=`send_friend_request_v1(${u(a)},'${target}')`;
    const remove=`remove_friend_v1(${u(b)},'Player_${String(a).padStart(3,"0")}')`;
    assert.deepEqual(await serialRace(...(order==="send-first"?[sendExpr,remove]:[remove,sendExpr])),order==="send-first"?["already_friends","removed"]:["removed","sent"]);
    assert.equal(await sql(`select count(*) from friendships where user_a_id=${u(a)} and user_b_id=${u(b)}`),"0");
    assert.equal(await sql(`select count(*) from friend_requests where least(requester_id,addressee_id)=${u(a)} and greatest(requester_id,addressee_id)=${u(b)} and status='pending'`),order==="send-first"?"0":"1");
  }
  // Four explicit FK deletion positions, plus surviving social reads.
  for (const position of ["requester","addressee","user_a","user_b"]) {
    const a=nextUser++,b=nextUser++; const target=`Player_${String(b).padStart(3,"0")}`;
    await send(a,target); const rid=await request(a,b);
    if(position.startsWith("user_")) await respond("accept",b,rid);
    const deleted=["requester","user_a"].includes(position)?a:b;
    const survivor=deleted===a?b:a;
    await sql(`delete from auth.users where id=${u(deleted)}`);
    assert.equal(await sql(`select count(*) from friend_requests where ${u(deleted)} in(requester_id,addressee_id)`),"0",position);
    assert.equal(await sql(`select count(*) from friendships where ${u(deleted)} in(user_a_id,user_b_id)`),"0",position);
    assert.deepEqual(await overview(survivor),{received:[],sent:[],friends:[]});
    assert.deepEqual(await search(survivor,`Player_${String(deleted).padStart(3,"0")}`),[]);
  }
  // Independent docker exec / psql processes = separate PostgreSQL connections.
  const results=await Promise.all(Array.from({length:12},(_,i)=> i%2 ? send(60,"Player_061") : send(61,"Player_060")));
  assert.equal(results.filter(v=>v==="sent").length,1);
  assert.ok(results.every(v=>["sent","pending_outgoing","incoming_pending"].includes(v)));
  assert.equal(await sql(`select count(*) from friend_requests where least(requester_id,addressee_id)=${u(60)} and greatest(requester_id,addressee_id)=${u(61)} and status='pending'`),"1");
  // Force overlapping uncommitted sends and prove the opposite direction actually waits.
  const hold=sql(`begin; set role service_role; select send_friend_request_v1(${u(62)},'Player_063'); select pg_sleep(3); commit;`);
  await observe("select count(*) from pg_stat_activity where query like 'begin; set role service_role;%Player_063%' and wait_event='PgSleep'","send holding");
  const wait=send(63,"Player_062");
  await observe("select count(*) from pg_locks where locktype='advisory' and not granted","send waiting");
  await hold; assert.equal(await wait,"incoming_pending");
  const concurrentId=await request(62,63);
  const holdAccept=sql(`begin; set role service_role; select accept_friend_request_v1(${u(63)},'${concurrentId}'); select pg_sleep(3); commit;`);
  await observe("select count(*) from pg_stat_activity where query like 'begin; set role service_role;%accept_friend_request_v1%' and wait_event='PgSleep'","accept holding");
  const retries=Array.from({length:8},()=>respond("accept",63,concurrentId));
  await observe("select count(*) from pg_locks where locktype='advisory' and not granted","accept waiting");
  await holdAccept; assert.ok((await Promise.all(retries)).every(v=>v==="accepted"));
  assert.equal(await sql(`select count(*) from friendships where user_a_id=${u(62)} and user_b_id=${u(63)}`),"1");
  await assert.rejects(sql(`insert into friendships(user_a_id,user_b_id) values(${u(62)},${u(63)})`), /duplicate key/);
  // User cascade must clear pending, accepted requests and friendships.
  await send(63,"Player_064");
  await sql(`delete from auth.users where id=${u(63)}`);
  assert.equal(await sql(`select count(*) from friend_requests where ${u(63)} in (requester_id,addressee_id)`),"0");
  assert.equal(await sql(`select count(*) from friendships where ${u(63)} in (user_a_id,user_b_id)`),"0");
  assert.equal((await search(50,"Player")).some(v=>v.username==="Player_063"),false);
  // Permissions still hold on populated tables.
  for(const table of ["friend_requests","friendships"]) await assert.rejects(sql(`set role authenticated; select * from ${table}`), /permission denied/);
  console.log("Friends PostgreSQL: real migrations, search/privacy, full lifecycle, constraints, RLS/grants, service-role RPC and user cascade passed");
  console.log("Friends hardening: literal hostile searches, complete terminal-state matrix, full refriend, 10 observed competing-mutation lock races and four deletion positions passed");
  console.log("Friends concurrency: 12 opposite sends; observed blocked opposite send across uncommitted transaction; 8 concurrent accept retries behind observed lock; unique pending/friendship passed");
} finally { await exec("docker",["stop",name]).catch(()=>{}); }
