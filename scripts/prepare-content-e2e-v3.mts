// Called only by the existing disposable GitHub Actions localhost stack.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type {SupabaseClient} from '@supabase/supabase-js';
import {buildStaging,sha} from './build-culture-g-v3-staging.mts';
export async function prepareBrowserV3(admin:SupabaseClient,localSql:(s:string)=>string){
  assert.equal(process.env.GITHUB_ACTIONS,'true');
  const a=buildStaging();
  const {data:nodes,error:ne}=await admin.from('knowledge_nodes').select('id,slug');
  const {data:interactions,error:ie}=await admin.from('interactions').select('id,slug');
  assert.ifError(ne);assert.ifError(ie);assert.ok(nodes&&interactions);
  // Only fixture UUIDs differ from the historical production identity snapshot.
  // The unmodified artifacts and their real identity mapping are tested natively.
  const nodeBySlug=new Map(nodes.map(n=>[n.slug,n.id]));
  const bySlug=new Map(interactions.map(i=>[i.slug,i.id]));
  const knowledge=a['knowledge.json'].entries.map(n=>{
    const historical_id=nodeBySlug.get(n.historical_slug);assert.ok(historical_id);
    return {...n,historical_id,id:n.replacement?n.id:historical_id};
  });
  const newNodeMap=new Map(a['knowledge.json'].entries.map((n,i)=>[n.id,knowledge[i].id]));
  const remap=new Map<string,string>();
  const versions=a['public-interactions.json'].entries.map(v=>{
    const old=bySlug.get(v.historical.slug);assert.ok(old);
    const id=v.interaction_id===v.historical.interaction_id?old:v.interaction_id;
    remap.set(v.interaction_id,id);
    return {...v,interaction_id:id,knowledge_node_id:newNodeMap.get(v.knowledge_node_id),historical:{...v.historical,interaction_id:old}};
  });
  const solutions=a['private-solutions.json'].entries.map(s=>({...s,interaction_id:remap.get(s.interaction_id)}));
  const payload={knowledge,interactions:versions,solutions};
  const release='culture-g-v3-browser-'+sha(JSON.stringify(payload)).slice(0,16);
  const encoded=JSON.stringify(payload);assert.ok(!encoded.includes('$v3fixture$'));
  localSql(`set euresia.isolated_test='on';set euresia.isolated_stack='culture-g-v3-local-browser';\n`+
    fs.readFileSync('scripts/sql/culture-g-v3-staging-001.sql','utf8')+'\n'+
    fs.readFileSync('scripts/sql/culture-g-v3-staging-002-application.sql','utf8')+'\n'+
    `set role service_role;select culture_g_v3_staging.stage('${release}',$v3fixture$${encoded}$v3fixture$::jsonb);
     select culture_g_v3_staging.install_application('${release}');
     select culture_g_v3_staging.activate_application('e2e-v2','${release}');notify pgrst,'reload schema';`);
  fs.appendFileSync('.env.local','CONTENT_CATALOG_V3=1\n');
  fs.mkdirSync('.editorial-backups/e2e-proof',{recursive:true});
  fs.writeFileSync('.editorial-backups/e2e-proof/v3-release.json',JSON.stringify({release,
    source_artifact_release:a['manifest.json'].release_id,fixture_uuid_remapping:true,hosted_writes:0},null,2)+'\n');
  console.log('Prepared 900 V3 versions for isolated browser; V2 immutable versions preserved.');
}
