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
  if(!entries.length || (releaseId.startsWith('culture-g-v3-')&&entries.length!==900))throw new Error('Incomplete selection catalogue');
  return {releaseId,isV3:releaseId.startsWith('culture-g-v3-'),interactions:new Map(entries.map(e=>[e.interaction_id,e]))};
}
