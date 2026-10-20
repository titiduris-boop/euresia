import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";

type Admin = ReturnType<typeof createAdminClient>;
export type QuestionVersionV2 = {
  release_id: string;
  interaction_id: string;
  knowledge_node_id: string;
  interaction_type: string;
  base_difficulty: number;
  prompt: string;
  public_payload: Record<string, unknown>;
  solution_payload: Record<string, unknown>;
  explanation: string | null;
};
export const contentVersioningEnabledV2 = () => process.env.CONTENT_VERSIONING_V2 === "1";

// An old browser without a presentation token stays on the immutable baseline.
// Never infer its version from the currently active catalogue.
export async function resolveQuestionVersionV2(admin: Admin, userId: string, interactionId: string, context: {
  missionRunId?: string | null;
  diagnosticRunId?: string | null;
  presentationId?: string | null;
}): Promise<QuestionVersionV2> {
  let releaseId = "legacy-v1";
  if (context.missionRunId || context.diagnosticRunId) {
    const table = context.missionRunId ? "mission_runs" : "diagnostic_runs";
    const { data, error } = await admin.from(table).select("content_release_id")
      .eq("id", context.missionRunId ?? context.diagnosticRunId!).eq("user_id", userId).single();
    if (error || !data?.content_release_id) throw new Error("Question version unavailable");
    releaseId = data.content_release_id;
  } else if (context.presentationId) {
    const { data, error } = await admin.from("question_presentations_v2").select("release_id")
      .eq("id", context.presentationId).eq("user_id", userId).eq("interaction_id", interactionId).single();
    if (error || !data) throw new Error("Question presentation unavailable");
    releaseId = data.release_id;
  }
  const { data, error } = await admin.from("interaction_versions_v2").select("*")
    .eq("release_id", releaseId).eq("interaction_id", interactionId).single();
  if (error || !data) throw new Error("Immutable question unavailable");
  return data as QuestionVersionV2;
}

// Accept only fields needed for public presentation; callers can avoid fetching
// any private solution payload or explanation when building the question UI.
export function publicQuestionVersionV2(q: Pick<QuestionVersionV2,
  "interaction_id" | "interaction_type" | "prompt" | "public_payload" | "base_difficulty">) {
  let payload:Record<string,unknown>={};
  if(q.interaction_type==='qcm'){
    const options=q.public_payload.options;
    if(!Array.isArray(options))throw new Error('Public options unavailable');
    payload={options:options.map(o=>{
      if(!o||typeof o.id!=='string'||typeof o.label!=='string')throw new Error('Invalid public option');
      return {id:o.id,label:o.label};
    })};
  }
  return { id: q.interaction_id, interactionType: q.interaction_type, prompt: q.prompt,
    publicPayload: payload, baseDifficulty: Number(q.base_difficulty) };
}
