import 'server-only';
import type {createAdminClient} from '@/lib/supabase/admin';
import {publicQuestionVersionV2,type QuestionVersionV2} from './content-version-v2';
type Admin=ReturnType<typeof createAdminClient>;
export type SelectionVersionV3={release_id:string;interaction_id:string;knowledge_node_id:string;
  interaction_type:string;base_difficulty:number;prompt:string;public_payload:Record<string,unknown>};
export async function loadActiveReleaseIdV3(admin:Admin){
  if(process.env.CONTENT_CATALOG_V3!=='1')return undefined;
  if(process.env.CONTENT_VERSIONING_V2!=='1')throw new Error('V3 requires version-aware writes');
  const {data,error}=await admin.from('content_activation_v2').select('release_id').eq('singleton',true).single();
  if(error||typeof data?.release_id!=='string')throw new Error('Active release unavailable');
  return data.release_id as string;
}
// Public fields only: private solutions never travel through the selection layer.
export async function loadSelectionCatalogV3(admin:Admin,context:{diagnosticRunId?:string;releaseId?:string}={}) {
  if(process.env.CONTENT_CATALOG_V3!=='1')return null;
  if(process.env.CONTENT_VERSIONING_V2!=='1')throw new Error('V3 requires version-aware writes');
  let releaseId=context.releaseId;
  if(!releaseId){
    const query=context.diagnosticRunId?admin.from('diagnostic_runs').select('content_release_id').eq('id',context.diagnosticRunId):
      admin.from('content_activation_v2').select('release_id').eq('singleton',true);
    const {data,error}=await query.single();
    if(error||!data)throw new Error('Selection release unavailable');
    const record=data as Record<string,string>;
    releaseId=context.diagnosticRunId?record.content_release_id:record.release_id;
  }
  if(typeof releaseId!=='string')throw new Error('Selection release missing');
  const entries:SelectionVersionV3[]=[];
  for(let from=0;;from+=500){
    const {data,error}=await admin.from('interaction_versions_v2')
      .select('release_id,interaction_id,knowledge_node_id,interaction_type,base_difficulty,prompt,public_payload')
      .eq('release_id',releaseId).order('interaction_id').range(from,from+499);
    if(error||!data)throw new Error('Immutable selection catalogue unavailable');
    // Allowlist even when a transport returns more columns than requested.
    entries.push(...data.map(r=>({release_id:r.release_id,interaction_id:r.interaction_id,knowledge_node_id:r.knowledge_node_id,
      interaction_type:r.interaction_type,base_difficulty:Number(r.base_difficulty),prompt:r.prompt,
      public_payload:publicQuestionVersionV2(r as QuestionVersionV2).publicPayload})));
    if(data.length<500)break;
  }
  const isV3=releaseId.startsWith('culture-g-v3-');
  if(!entries.length || (isV3&&entries.length!==900))throw new Error('Incomplete selection catalogue');
  // Fail closed: pagination and DB fixtures must never return duplicated or foreign
  // interaction versions, malformed difficulties, or payloads from another release.
  const ids=new Set<string>();
  const knowledgeIds=new Set<string>();
  for(const entry of entries){
    if(entry.release_id!==releaseId || typeof entry.interaction_id!=='string' || !entry.interaction_id ||
      ids.has(entry.interaction_id) || typeof entry.knowledge_node_id!=='string' || !entry.knowledge_node_id ||
      !['qcm','true_false','short_answer'].includes(entry.interaction_type) ||
      !Number.isInteger(entry.base_difficulty) || entry.base_difficulty<1 || entry.base_difficulty>5 ||
      typeof entry.prompt!=='string' || !entry.prompt.trim() ||
      !entry.public_payload || typeof entry.public_payload!=='object' || Array.isArray(entry.public_payload)){
      throw new Error('Invalid immutable selection catalogue');
    }
    ids.add(entry.interaction_id);
    knowledgeIds.add(entry.knowledge_node_id);
  }
  if(isV3 && knowledgeIds.size!==300)throw new Error('Incomplete V3 knowledge coverage');
  return {releaseId,isV3,interactions:new Map(entries.map(e=>[e.interaction_id,e]))};
}
