// Contract tests only, run by the existing isolated PostgreSQL V2 harness.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {buildStaging,loadInputs,sha} from '../build-culture-g-v3-staging.mts';
import {testApplicationV3Postgres} from './culture-g-v3-application-postgres.mts';

export function assertIsolatedV3Environment(env=process.env) {
  // Never inherit connection credentials, even if the runner would ignore them.
  const forbidden=Object.keys(env).filter(k=>/SUPABASE|DATABASE_URL|POSTGRES_URL|PGHOST|PGPORT|PGDATABASE|PGUSER|PGPASSWORD|PGSERVICE|PGOPTIONS/i.test(k));
  assert.equal(forbidden.length,0,'Remove database/Supabase environment variables before isolated V3 testing: '+forbidden.join(', '));
  assert.ok(!process.argv.includes('--snapshot'),'No production backup fixtures in V3 tests');
}
type Harness={sql:(q:string,db?:string)=>Promise<string>;docker:(args:string[])=>Promise<unknown>;name:string;native:boolean;nativeData:string};
export async function testV3Postgres(h:Harness) {
  assertIsolatedV3Environment();
  assert.throws(()=>assertIsolatedV3Environment({SUPABASE_SERVICE_ROLE_KEY:'synthetic-test-value'}),/Remove database/);
  assert.throws(()=>assertIsolatedV3Environment({DATABASE_URL:'synthetic-test-value'}),/Remove database/);
  assert.throws(()=>assertIsolatedV3Environment({PGHOST:'127.0.0.1'}),/Remove database/);
  const db=`euresia_v3_isolated_${process.pid}`;
  await h.docker(['exec',h.name,'createdb','-U','postgres','-T','restored_versioned',db]);
  const sql=(q:string)=>h.sql(`set euresia.isolated_test='on'; ${q}`,db);
  const role=(q:string)=>sql('set role service_role; '+q);
  const executeFile=async(file:string)=>h.docker(['exec',h.name,'psql','-U','postgres','-d',db,'-X','-v','ON_ERROR_STOP=1','-f',file]);
  const {inventory}=loadInputs(),artifacts=buildStaging();
  const pub=artifacts['public-interactions.json'].entries,priv=artifacts['private-solutions.json'].entries;
  const knowledge=artifacts['knowledge.json'].entries;
  const sourceNodes=[...new Map(inventory.entries.map(e=>[e.knowledge_node_id,{id:e.knowledge_node_id,slug:e.node_slug,domain:e.domain}])).values()];
  const quote=(v:unknown)=>{const s=JSON.stringify(v);assert.ok(!s.includes('$v3data$'));return `$v3data$${s}$v3data$::jsonb`;};
  const runFile=async(name:string,q:string)=>{
    const file=h.native?path.join(h.nativeData,name):path.resolve('artifacts/culture-g-v3',name);
    fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,`set euresia.isolated_test='on';\n${q}`);
    return executeFile(h.native?file:'/workspace/artifacts/culture-g-v3/'+name);
  };
  // Only synthetic editorial rows. No real users, backups or historical player data.
  await runFile('seed-v3.sql',`
    insert into public.themes(domain_id,slug,name) select id,'v3-canonical-fixture','V3 canonical fixture' from public.domains where is_active;
    insert into public.chapters(theme_id,slug,name) select id,'v3-canonical-fixture','V3 canonical fixture' from public.themes where slug='v3-canonical-fixture';
    insert into public.knowledge_nodes(id,chapter_id,slug,title,knowledge_type,base_difficulty,importance,validation_status)
      select r.id,(select ch.id from public.chapters ch join public.themes t on t.id=ch.theme_id
        join public.domains d on d.id=t.domain_id where d.name=r.domain and ch.slug='v3-canonical-fixture' order by ch.id limit 1),r.slug,r.slug,'CONCEPT',3,3,'validated'
      from jsonb_to_recordset(${quote(sourceNodes)}) as r(id uuid,slug text,domain text);
    insert into public.interactions(id,knowledge_node_id,slug,interaction_type,prompt,public_payload,base_difficulty,validation_status)
      select r.interaction_id,r.knowledge_node_id,r.interaction_slug,r.original_type,r.base->>'prompt',r.base->'public_payload',r.original_difficulty,'validated'
      from jsonb_to_recordset(${quote(inventory.entries)}) as r(interaction_id uuid,knowledge_node_id uuid,interaction_slug text,original_type text,base jsonb,original_difficulty integer);
    insert into public.interaction_solutions(interaction_id,solution_payload,explanation)
      select r.interaction_id,r.base->'solution_payload',r.base->>'explanation'
      from jsonb_to_recordset(${quote(inventory.entries)}) as r(interaction_id uuid,base jsonb);`);
  // Exercise the exact production-candidate DDL against a separate PostgreSQL clone
  // populated with the 900 canonical V2 fixture interactions. No hosted credentials.
  const productionClone = `euresia_v3_prod_clone_${process.pid}`;
  await h.docker(['exec',h.name,'createdb','-U','postgres','-T',db,productionClone]);
  const originalRelease='culture-g-v2-f67f6a8af8591ee4';
  const seedClone = `
    insert into public.content_releases_v2(id,manifest_sha256)
      values ('${originalRelease}',repeat('a',64)),('v3-production-clone-history',repeat('b',64));
    insert into public.interaction_versions_v2
      (release_id,interaction_id,knowledge_node_id,interaction_type,base_difficulty,prompt,public_payload,solution_payload,explanation)
      select rel.id,i.id,i.knowledge_node_id,i.interaction_type,i.base_difficulty,i.prompt,i.public_payload,s.solution_payload,s.explanation
      from public.interactions i join public.interaction_solutions s on s.interaction_id=i.id
        join public.knowledge_nodes n on n.id=i.knowledge_node_id
        join public.chapters c on c.id=n.chapter_id
        cross join (values ('${originalRelease}'),('v3-production-clone-history')) rel(id)
      where c.slug='v3-canonical-fixture';
    update public.content_activation_v2 set release_id='${originalRelease}',requires_versioned_writes=true where singleton;
  `;
  await h.sql(seedClone,productionClone);
  const cloneCount=await h.sql('select count(*) from public.interaction_versions_v2',productionClone);
  assert.ok(Number(cloneCount)>=1800,'Production-candidate fixture must contain at least 1800 immutable versions');
  const cloneHistory=await h.sql(`select md5(jsonb_agg(to_jsonb(x) order by release_id,interaction_id)::text)
    from public.interaction_versions_v2 x`,productionClone);
  const cloneAttempts=await h.sql(`select coalesce(md5(jsonb_agg(to_jsonb(x) order by id)::text),'empty')
    from public.attempts x`,productionClone);
  await h.docker(['exec',h.name,'psql','-U','postgres','-d',productionClone,'-X','-v','ON_ERROR_STOP=1',
    '-f','/workspace/scripts/sql/culture-g-v3-production-candidate.sql']);
  assert.equal(await h.sql("select to_regnamespace('culture_g_v3_staging') is not null",productionClone),'t');
  assert.equal(await h.sql('select count(*) from culture_g_v3_staging.releases',productionClone),'0',
    'Production DDL must not import or activate content');
  assert.equal(await h.sql("select release_id from public.content_activation_v2 where singleton",productionClone),
    originalRelease,'Production DDL must leave V2 active');
  assert.equal(await h.sql(`select md5(jsonb_agg(to_jsonb(x) order by release_id,interaction_id)::text)
    from public.interaction_versions_v2 x`,productionClone),cloneHistory,'All historical versions remain unchanged');
  assert.equal(await h.sql(`select coalesce(md5(jsonb_agg(to_jsonb(x) order by id)::text),'empty')
    from public.attempts x`,productionClone),cloneAttempts,'All historical attempts remain unchanged');
  assert.equal(await h.sql("select count(*) from public.selection_interactions_v3",productionClone),'900');
  for(const browser of ['anon','authenticated'])
    await assert.rejects(h.sql(`set role ${browser}; select * from public.selection_solutions_v3`,productionClone),/permission denied/);
  console.log('PASS V3 production-candidate DDL on isolated PostgreSQL clone: 1800+ versions, V2 active, private solutions denied, histories unchanged.');
  // Every public table, including scoring/history/session/social tables, must remain byte-equivalent.
  const snapshot=()=>sql(`select jsonb_object_agg(table_name,digest) from (
    select tablename table_name,(xpath('/row/d/text()',query_to_xml(format(
     'select md5(coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text)::text,''[]'')) d from public.%I t',tablename),false,true,'')))[1]::text digest
    from pg_tables where schemaname='public') s`);
  const before=await snapshot();
  const migration='scripts/sql/culture-g-v3-staging-001.sql';
  await assert.rejects(h.sql(fs.readFileSync(migration,'utf8'),db),/Isolated V3 test database required/);
  await runFile('migration-v3.sql',fs.readFileSync(migration,'utf8'));
  const baseline={knowledge:knowledge.map(n=>({...n,id:n.historical_id,slug:n.historical_slug})),
    interactions:inventory.entries.map(e=>({interaction_id:e.interaction_id,knowledge_node_id:e.knowledge_node_id,
      historical:{interaction_id:e.interaction_id},interaction_type:e.original_type,base_difficulty:e.original_difficulty,
      prompt:e.base.prompt,public_payload:e.base.public_payload})),
    solutions:inventory.entries.map(e=>({interaction_id:e.interaction_id,solution_payload:e.base.solution_payload,explanation:e.base.explanation}))};
  const payload={knowledge,interactions:pub,solutions:priv},release=artifacts['manifest.json'].release_id;
  const stage=async(id:string,p:unknown)=>runFile('stage-v3.sql',`set role service_role;select culture_g_v3_staging.stage('${id}',${quote(p)});`);
  await stage('fixture-v2',baseline);await stage(release,payload);await stage(release,payload);
  assert.equal(await sql('select count(*) from culture_g_v3_staging.interaction_versions'),'1800');
  assert.equal(await sql(`select count(*) from culture_g_v3_staging.knowledge_versions where release_id='${release}' and id<>historical_id`),'5');
  assert.equal(await sql(`select count(*) from culture_g_v3_staging.interaction_versions where release_id='${release}' and id<>historical_id`),'15');
  const immutable=await sql(`select md5(jsonb_agg(to_jsonb(v) order by release_id,id)::text) from culture_g_v3_staging.interaction_versions v`);
  const broken=structuredClone(payload);broken.solutions[0].explanation='retry mutation';
  await assert.rejects(stage(release,broken),/Release retry mismatch/);
  await assert.rejects(stage('missing',{...payload,solutions:priv.slice(1)}),/Incomplete/);
  const invalid=structuredClone(payload);invalid.solutions[0].interaction_id=invalid.solutions[1].interaction_id;
  await assert.rejects(stage('bad-join',invalid),/duplicate key|Incomplete/);
  const wrong=structuredClone(payload);wrong.interactions.find(r=>r.interaction_type==='qcm')!.public_payload.options![0].id='mutated';
  // Force an impossible key independently of option order.
  const wrongPriv=wrong.solutions.find(s=>s.interaction_id===wrong.interactions.find(r=>r.interaction_type==='qcm')!.interaction_id)!;
  wrongPriv.solution_payload.correct_option_id='absent';
  await assert.rejects(stage('bad-key',wrong),/Invalid question format/);
  const leaked=structuredClone(payload);
  Object.assign(leaked.interactions[0].public_payload,{solution_payload:priv[0].solution_payload});
  await assert.rejects(stage('private-leak',leaked),/Invalid question format/);
  assert.equal(await sql('select count(*) from culture_g_v3_staging.releases'),'2','Failed staging is atomic');
  await role("insert into culture_g_v3_staging.activation values(true,'fixture-v2')");
  const old=pub[0].historical.interaction_id,newId=pub[0].interaction_id;
  const present=(id:string,r:string)=>role(`insert into culture_g_v3_staging.presentations(release_id,interaction_id) values('${r}','${id}') returning id`);
  const oldPresentation=await present(old,'fixture-v2');
  await role(`select culture_g_v3_staging.activate('fixture-v2','${release}')`);
  await role(`select culture_g_v3_staging.activate('fixture-v2','${release}')`);
  const newPresentation=await present(newId,release);
  await role(`insert into culture_g_v3_staging.answers values('${newPresentation}','{"contract_test":true}')`);
  await role(`select culture_g_v3_staging.activate('${release}','fixture-v2')`);
  assert.equal(await sql(`select release_id from culture_g_v3_staging.presentations where id='${newPresentation}'`),release);
  assert.equal(await sql('select count(*) from culture_g_v3_staging.answers'),'1','Rollback preserves new traces');
  assert.equal(await sql(`select v.solution_payload from culture_g_v3_staging.presentations p join culture_g_v3_staging.interaction_versions v
    on (v.release_id,v.id)=(p.release_id,p.interaction_id) where p.id='${oldPresentation}'`),
    await sql(`select solution_payload from culture_g_v3_staging.interaction_versions where release_id='fixture-v2' and id='${old}'`));
  await assert.rejects(role(`select culture_g_v3_staging.activate('stale','${release}')`),/Concurrent staging activation/);
  for(const browser of ['anon','authenticated']) await assert.rejects(sql(`set role ${browser};select * from culture_g_v3_staging.interaction_versions`),/permission denied/);
  await assert.rejects(sql("update culture_g_v3_staging.interaction_versions set prompt='mutation'"),/Immutable/);
  await assert.rejects(sql('delete from culture_g_v3_staging.knowledge_versions'),/Immutable/);
  await assert.rejects(sql(`update culture_g_v3_staging.presentations set release_id='fixture-v2'`),/Immutable/);
  assert.equal(await sql(`select md5(jsonb_agg(to_jsonb(v) order by release_id,id)::text) from culture_g_v3_staging.interaction_versions v`),immutable);
  assert.equal(await snapshot(),before,'All public history, catalogue and player fixture tables unchanged');
  if(process.argv.includes('--v3-application'))await testApplicationV3Postgres({sql,role,runFile,release});
  console.log('PASS V3 PostgreSQL contract: 900 V2 + 900 V3; five identities; immutable versions; private ACL; strict retry; atomic rejection; pinned presentations; isolated rollback; all public tables unchanged.');
  fs.mkdirSync('artifacts/culture-g-v3',{recursive:true});
  fs.writeFileSync('artifacts/culture-g-v3/postgres-proof.json',JSON.stringify({status:'PASS_ISOLATED_CONTRACT_ONLY',
    release,engine:await h.docker(['info']),migration_sha256:sha(fs.readFileSync(migration,'utf8').replaceAll('\r\n','\n')),
    versions:1800,all_public_tables_unchanged:true,application_v3_end_to_end:false,production_access:false},null,2)+'\n');
}
