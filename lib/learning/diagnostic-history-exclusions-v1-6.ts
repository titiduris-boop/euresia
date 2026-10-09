import "server-only";
import type { createAdminClient } from "../supabase/admin";
import type { DiagnosticKnowledgeReferenceV1_6 } from "./diagnostic-exclusions-v1-6";

type Admin = ReturnType<typeof createAdminClient>;
type ReadResult<T> = { data: T[] | null; error: unknown };
async function pages<T>(read: (offset: number) => PromiseLike<ReadResult<T>>): Promise<T[]> {
  const result: T[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await read(offset);
    if (error || !data) throw new Error("Unable to resolve diagnostic exclusions");
    result.push(...data);
    if (data.length < 1000) return result;
  }
}
function chunks<T>(values: T[]) {
  const result: T[][] = [];
  for (let i = 0; i < values.length; i += 200) result.push(values.slice(i, i + 200));
  return result;
}

/** Reconstruct exclusions from persisted items, not a client-supplied list.
 * Run IDs are first authorized by user_id, including completed and abandoned
 * runs. Every reserved item counts, even if an interruption preceded its answer.
 * Historical nodes/interactions must be resolved regardless of current validation.
 * Missing metadata fails closed; never silently reduce the exclusion set.
 */
export async function loadUserDiagnosticReservationsV1_6(admin: Admin, userId: string): Promise<DiagnosticKnowledgeReferenceV1_6[]> {
  if (!userId) throw new Error("Authenticated user required");
  const runs = await pages<{ id: string }>(offset => admin.from("diagnostic_runs").select("id")
    .eq("user_id", userId).order("id").range(offset, offset + 999));
  const items: { interaction_id: string }[] = [];
  for (const batch of chunks(runs.map(run => run.id))) {
    items.push(...await pages<{ interaction_id: string }>(offset => admin.from("diagnostic_items").select("id, interaction_id")
      .in("diagnostic_run_id", batch).order("id").range(offset, offset + 999)));
  }
  const interactionIds = [...new Set(items.map(item => item.interaction_id))];
  const interactions: { id: string; knowledge_node_id: string }[] = [];
  for (const batch of chunks(interactionIds)) {
    interactions.push(...await pages<{ id: string; knowledge_node_id: string }>(offset => admin.from("interactions")
      .select("id, knowledge_node_id").in("id", batch).order("id").range(offset, offset + 999)));
  }
  const nodes: { id: string; slug: string }[] = [];
  for (const batch of chunks([...new Set(interactions.map(item => item.knowledge_node_id))])) {
    nodes.push(...await pages<{ id: string; slug: string }>(offset => admin.from("knowledge_nodes")
      .select("id, slug").in("id", batch).order("id").range(offset, offset + 999)));
  }
  const interactionMap = new Map(interactions.map(item => [item.id, item]));
  const nodeMap = new Map(nodes.map(node => [node.id, node]));
  return interactionIds.map(id => {
    const interaction = interactionMap.get(id);
    const node = interaction && nodeMap.get(interaction.knowledge_node_id);
    if (!interaction || !node || !node.slug) throw new Error("Incomplete diagnostic exclusion history");
    return { interactionId: id, knowledgeNodeId: node.id, knowledgeNodeSlug: node.slug };
  });
}
