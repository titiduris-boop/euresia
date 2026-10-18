import "server-only";
import { deepRetakeAvailabilityV17, weeklyDeepAnalysisEnabledV17 } from "./deep-analysis-retake-v17";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { loadUserDiagnosticReservationsV1_6 } from "./diagnostic-history-exclusions-v1-6";
import { planDistinctDiagnosticQuestionsV1_6, type DistinctDiagnosticCandidateV1_6 } from "./diagnostic-exclusions-v1-6";
import type { DiagnosticAnswerEvidence } from "./diagnostic-engine-v0";
import { rebuildKnowledgeRatingV0 } from './knowledge-rating-service-v0';
import { contentVersioningEnabledV2, resolveQuestionVersionV2 } from './content-version-v2';
import {loadSelectionCatalogV3} from './selection-catalog-v3';

export type AnalysisKindV1_6 = "initial" | "deep";
type Run = { id: string; analysis_kind: string; status: string; target_question_count: number; initial_run_id: string | null };
type Admin = ReturnType<typeof createAdminClient>;
type Item = { id: string; position: number; interaction_id: string; domain_id: string; target_difficulty: number; selection_reason: string; status: string };
type Interaction = { id: string; knowledge_node_id: string; interaction_type: string; base_difficulty: number; prompt: string };
export class DiagnosticUnavailableV1_6 extends Error {}
export async function repairDiagnosticCompletionV1_6(admin: Admin, userId: string, runId: string) {
  await rebuildKnowledgeRatingV0({ admin, userId, sourceDiagnosticRunId: runId });
  const { error } = await admin.rpc('complete_diagnostic_run_v1_6', { p_actor_id: userId, p_run_id: runId });
  if (error) throw new DiagnosticUnavailableV1_6('Enregistrement final indisponible');
}
async function rows<T>(admin: Admin, table: string, fields: string): Promise<T[]> {
  const result: T[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin.from(table).select(fields).order(table === 'interaction_solutions' ? 'interaction_id' : 'id').range(offset, offset + 999);
    if (error || !data) throw new DiagnosticUnavailableV1_6('Catalogue indisponible');
    result.push(...data as T[]);
    if (data.length < 1000) return result;
  }
}
export async function prepareAnalysisV1_6(admin: Admin, userId: string, run: Run) {
  const readItems = async () => {
    const { data, error } = await admin.from('diagnostic_items').select('id,position,interaction_id,domain_id,target_difficulty,selection_reason,status')
      .eq('diagnostic_run_id', run.id).order('position');
    if (error || !data) throw new DiagnosticUnavailableV1_6('Progression indisponible');
    return data as Item[];
  };
  let items = await readItems();
  if (!items.length) {
    const catalog=await loadSelectionCatalogV3(admin,{diagnosticRunId:run.id});
    const [nodes, interactions, chapters, themes, domains, solutions, used, preferences, ratings] = await Promise.all([
      rows<{id:string;slug:string;chapter_id:string;validation_status:string}>(admin,'knowledge_nodes','id,slug,chapter_id,validation_status'),
      rows<Interaction & {validation_status:string}>(admin,'interactions','id,knowledge_node_id,interaction_type,base_difficulty,prompt,validation_status'),
      rows<{id:string;theme_id:string}>(admin,'chapters','id,theme_id'), rows<{id:string;domain_id:string}>(admin,'themes','id,domain_id'),
      rows<{id:string;sort_order:number;is_active:boolean}>(admin,'domains','id,sort_order,is_active'),
      rows<{interaction_id:string;solution_payload:{accepted_answers?:unknown}}>(admin,'interaction_solutions','interaction_id,solution_payload'),
      loadUserDiagnosticReservationsV1_6(admin,userId),
      admin.from('user_domain_preferences').select('domain_id,position').eq('user_id',userId),
      admin.from('user_domain_ratings').select('domain_id,confidence').eq('user_id',userId),
    ]);
    if (preferences.error || ratings.error) throw new DiagnosticUnavailableV1_6('Profil indisponible');
    const nodeMap=new Map(nodes.map(n=>[n.id,n])), chapterMap=new Map(chapters.map(c=>[c.id,c.theme_id])), themeMap=new Map(themes.map(t=>[t.id,t.domain_id]));
    const domainMap=new Map(domains.filter(d=>d.is_active).map(d=>[d.id,d])), solutionMap=new Map(solutions.map(s=>[s.interaction_id,s.solution_payload]));
    const preferenceMap=new Map((preferences.data??[]).map(p=>[p.domain_id,p.position]));
    const uncertainty=new Map<string,number>((ratings.data??[]).map(r=>[r.domain_id,1-Math.max(0,Math.min(1,Number(r.confidence)))]));
    for(const id of domainMap.keys()) if(!uncertainty.has(id)) uncertainty.set(id,1);
    const candidates:DistinctDiagnosticCandidateV1_6[]=[];
    for(const physical of interactions){
      if(catalog&&!catalog.interactions.has(physical.id))continue;
      const version=catalog?.interactions.get(physical.id);
      const i=version?{...physical,...version}:physical;
      const n=nodeMap.get(i.knowledge_node_id); const d=n&&domainMap.get(themeMap.get(chapterMap.get(n.chapter_id)??'')??'');
      const accepted=solutionMap.get(i.id)?.accepted_answers;
      if(i.validation_status!=='validated'||i.interaction_type!=='short_answer'||n?.validation_status!=='validated'||!d
        ||!Array.isArray(accepted)||!accepted.length||accepted.some(a=>typeof a!=='string'||!a.trim())||!Number.isFinite(Number(i.base_difficulty)))continue;
      candidates.push({interactionId:i.id,knowledgeNodeId:n.id,knowledgeNodeSlug:n.slug,domainId:d.id,interactionDifficulty:Number(i.base_difficulty),domainSortOrder:d.sort_order,preferencePosition:preferenceMap.get(d.id)??null});
    }
    const answers:DiagnosticAnswerEvidence[]=[];
    if(run.initial_run_id){
      const {data,error}=await admin.from('attempts').select('interaction_id,is_correct').eq('user_id',userId).eq('diagnostic_run_id',run.initial_run_id).order('created_at');
      if(error||!data)throw new DiagnosticUnavailableV1_6('Analyse initiale indisponible');
      for(const a of data){const i=interactions.find(i=>i.id===a.interaction_id);const n=i&&nodeMap.get(i.knowledge_node_id);const domainId=n&&themeMap.get(chapterMap.get(n.chapter_id)??'');
        if(!i||!n||!domainId)throw new DiagnosticUnavailableV1_6('Historique incomplet');
        answers.push({interactionId:i.id,knowledgeNodeId:n.id,domainId,interactionDifficulty:Number(i.base_difficulty),isCorrect:a.is_correct});}
    }
    if(domainMap.size!==7)throw new DiagnosticUnavailableV1_6('Couverture des domaines indisponible');
    const plan=planDistinctDiagnosticQuestionsV1_6({candidates,used,answers,count:run.target_question_count,variedDifficulty:true,uncertainty:run.analysis_kind==='deep'?uncertainty:new Map(),onboardingSeed:run.analysis_kind==='initial'?userId:undefined});
    if(plan.status!=='ready'||new Set(plan.questions.map(q=>q.domainId)).size!==7)throw new DiagnosticUnavailableV1_6('Contenu insuffisant sans répétition');
    const {error}=await admin.rpc('persist_diagnostic_plan_v1_6',{p_actor_id:userId,p_run_id:run.id,p_plan:plan.questions.map((q,i)=>({position:i+1,interaction_id:q.interactionId,domain_id:q.domainId,target_difficulty:q.targetDifficulty,selection_reason:q.selectionReason}))});
    if(error)throw new DiagnosticUnavailableV1_6('Enregistrement du plan indisponible');
    items=await readItems();
  }
  const pending=items.find(i=>i.status==='pending');
  if(!pending){
    if(items.length===run.target_question_count&&items.every(i=>i.status==='answered')) {
      await repairDiagnosticCompletionV1_6(admin,userId,run.id);
      return {completed:true};
    }
    throw new DiagnosticUnavailableV1_6('Enregistrement final à réessayer');
  }
  const {data:interaction,error}=await admin.from('interactions').select('id,interaction_type,prompt,base_difficulty').eq('id',pending.interaction_id).single();
  if(error||!interaction)throw new DiagnosticUnavailableV1_6('Question indisponible');
  const version = contentVersioningEnabledV2() ? await resolveQuestionVersionV2(admin,userId,pending.interaction_id,{diagnosticRunId:run.id}) : null;
  if((version?.interaction_type ?? interaction.interaction_type)!=='short_answer')throw new DiagnosticUnavailableV1_6('Format de diagnostic indisponible');
  return {diagnosticRunId:run.id,targetQuestionCount:run.target_question_count,answeredCount:items.filter(i=>i.status==='answered').length,resumed:true,
    analysisKind:run.analysis_kind,item:{id:pending.id,position:pending.position,domainId:pending.domain_id,targetDifficulty:pending.target_difficulty,
      interaction:{id:interaction.id,interactionType:'short_answer',prompt:version?.prompt ?? interaction.prompt,publicPayload:{},baseDifficulty:version?.base_difficulty ?? interaction.base_difficulty}}};
}

export async function getDeepAnalysisStateV1_6() {
  try {
    const client = await createClient();
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError || !user) throw new Error("Unauthorized");

    // The historical single-run index becomes a single-initial index in V1.7.
    // Read the active run and latest immutable completion independently,
    // never .maybeSingle() across every deep run.
    const [active, latest] = await Promise.all([
      client.from("diagnostic_runs").select("id")
        .eq("user_id",user.id).eq("analysis_kind","deep").eq("status","in_progress").maybeSingle(),
      client.from("diagnostic_runs").select("completed_at")
        .eq("user_id",user.id).eq("analysis_kind","deep").eq("status","completed")
        .order("completed_at",{ascending:false}).limit(1).maybeSingle(),
    ]);
    if (active.error || latest.error) throw new Error("Diagnostic state read failed");
    if (active.data) return {status:"in_progress" as const,nextEligibleAt:null};
    if (!latest.data) return {status:"not_started" as const,nextEligibleAt:null};
    if (!latest.data.completed_at) throw new Error("Incomplete diagnostic history");
    if (!weeklyDeepAnalysisEnabledV17({flag:process.env.V417_WEEKLY_DEEP_ANALYSIS,vercelEnv:process.env.VERCEL_ENV}))
      return {status:"completed" as const,nextEligibleAt:null};
    return deepRetakeAvailabilityV17(latest.data.completed_at);
  } catch {
    // Fail closed instead of incorrectly offering a new evaluation.
    return {status:"unavailable" as const,nextEligibleAt:null};
  }
}

export async function getAnalysisResultV1_6(kind:AnalysisKindV1_6) {
  const client=await createClient();const {data:{user}}=await client.auth.getUser();if(!user)return null;
  const {data:run,error}=await client.from('diagnostic_runs').select('id,analysis_kind,target_question_count,initial_run_id,result_snapshot,completed_at')
    .eq('user_id',user.id).eq('status','completed').in('analysis_kind',kind==='initial'?['initial','legacy_initial']:['deep']).order('completed_at',{ascending:false}).limit(1).maybeSingle();
  if(error)throw new DiagnosticUnavailableV1_6('Résultat indisponible');if(!run)return null;
  const {data:domains,error:domainError}=await client.from('domains').select('id,name,sort_order').eq('is_active',true).order('sort_order');
  if(domainError)throw new DiagnosticUnavailableV1_6('Domaines indisponibles');
  type Snapshot={scope:string;domainId:string|null;rating:number;confidence:number;evidenceCount:number;estimateStatus:string};
  let snapshot=run.result_snapshot as Snapshot[]|null;
  if(!snapshot){
    const {data,error}=await client.from('user_rating_history').select('rating_scope,domain_id,rating,confidence,evidence_count,estimate_status').eq('user_id',user.id).eq('source_diagnostic_run_id',run.id);
    if(error)throw new DiagnosticUnavailableV1_6('Historique indisponible');
    snapshot=(data??[]).map(r=>({scope:r.rating_scope,domainId:r.domain_id,rating:Number(r.rating),confidence:Number(r.confidence),evidenceCount:r.evidence_count,estimateStatus:r.estimate_status}));
  }
  let initialCount=0;
  if(run.initial_run_id){const {data,error}=await client.from('diagnostic_runs').select('target_question_count').eq('id',run.initial_run_id).eq('user_id',user.id).single();if(error||!data)throw new DiagnosticUnavailableV1_6('Analyse initiale indisponible');initialCount=data.target_question_count;}
  return {questionCount:run.target_question_count,totalCount:run.target_question_count+initialCount,completedAt:run.completed_at,
    global:snapshot.find(r=>r.scope==='global')?.rating??null,domains:(domains??[]).map(d=>({name:d.name,rating:snapshot!.find(r=>r.domainId===d.id)?.rating??null}))};
}
