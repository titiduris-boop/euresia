import "server-only";
import { cacheLife } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadActiveReleaseIdV3, loadSelectionCatalogV3 } from "./selection-catalog-v3";
import { selectInBatchesV1 } from "./supabase-batched-ids-v1";

type Admin = ReturnType<typeof createAdminClient>;
const unique = <T>(values: readonly T[]) => [...new Set(values)];

/**
 * Immutable, PUBLIC editorial metadata only. Never cache a player state,
 * authentication context, run, attempt, receipt or scoring evidence here.
 *
 * The cache key includes the active immutable content release. Each caller
 * checks content_activation_v2 before using that key, so a release activation
 * does not depend on waiting for a TTL to expire.
 */
async function fetchPublicEditorialBaseV1(admin: Admin) {
  const missions: Array<{
    id: string; slug: string; chapter_id: string; estimated_duration_seconds: number | null;
  }> = [];
  const pageSize = 500;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await admin.from("missions")
      .select("id,slug,chapter_id,estimated_duration_seconds")
      .eq("validation_status", "validated")
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error || !data) throw error ?? new Error("Unable to load validated missions");
    missions.push(...data);
    if (data.length < pageSize) break;
  }
  if (!missions.length) {
    return { missions, steps: [], interactions: [], nodes: [], chapters: [], themes: [] };
  }

  const steps = await selectInBatchesV1(missions.map(m => m.id), batch => admin
    .from("mission_steps")
    .select("mission_id,position,role,interaction_id")
    .in("mission_id", batch)
    .not("interaction_id", "is", null)
    .order("position", { ascending: true }));
  const interactionIds = unique(steps.map(s => s.interaction_id).filter((id): id is string => typeof id === "string"));
  const interactions = await selectInBatchesV1(interactionIds, batch => admin
    .from("interactions")
    .select("id,knowledge_node_id,validation_status")
    .in("id", batch)
    .eq("validation_status", "validated"));
  const nodeIds = unique(interactions.map(i => i.knowledge_node_id));
  const nodes = await selectInBatchesV1(nodeIds, batch => admin
    .from("knowledge_nodes")
    .select("id,slug,chapter_id,base_difficulty,importance,validation_status")
    .in("id", batch)
    .eq("validation_status", "validated"));
  const chapterIds = unique(nodes.map(n => n.chapter_id));
  const chapters = await selectInBatchesV1(chapterIds, batch => admin
    .from("chapters").select("id,theme_id").in("id", batch));
  const themeIds = unique(chapters.map(c => c.theme_id));
  const themes = await selectInBatchesV1(themeIds, batch => admin
    .from("themes").select("id,domain_id").in("id", batch));

  // A broken/incomplete DB read must never be cached as an editorial catalogue.
  if (steps.length < 3 || interactions.length < 3 || nodes.length < 1
    || chapters.length < 1 || themes.length < 1) {
    throw new Error("Incomplete validated editorial base");
  }
  return { missions, steps, interactions, nodes, chapters, themes };
}

async function getCachedPublicEditorialBaseV1(releaseId: string) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 900 });
  if (!releaseId.startsWith("culture-g-v3-")) throw new Error("Unknown active editorial release");
  return fetchPublicEditorialBaseV1(createAdminClient());
}

export async function loadPublicEditorialBaseV1(admin: Admin, releaseId?: string) {
  // Legacy fixtures and non-versioned catalogs continue to validate live.
  if (!releaseId || !releaseId.startsWith("culture-g-v3-")) {
    return fetchPublicEditorialBaseV1(admin);
  }
  return getCachedPublicEditorialBaseV1(releaseId);
}

async function getCachedValidatedSelectionV3(releaseId: string) {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 900 });
  if (!releaseId.startsWith("culture-g-v3-")) throw new Error("Unknown active selection release");
  const catalog = await loadSelectionCatalogV3(createAdminClient(), { releaseId });
  if (!catalog || catalog.releaseId !== releaseId || catalog.interactions.size !== 900) {
    throw new Error("Incomplete pinned V3 selection");
  }
  // SelectionVersionV3 contains PUBLIC fields only. Private solutions are not selected.
  return {
    releaseId: catalog.releaseId,
    isV3: catalog.isV3,
    entries: [...catalog.interactions.values()],
  };
}

export async function loadSessionSelectionCatalogV3(admin: Admin) {
  // Always check the authoritative activation before looking up the cache.
  const releaseId = await loadActiveReleaseIdV3(admin);
  if (!releaseId) return null;
  if (!releaseId.startsWith("culture-g-v3-")) {
    return loadSelectionCatalogV3(admin, { releaseId });
  }
  const catalog = await getCachedValidatedSelectionV3(releaseId);
  if (catalog.releaseId !== releaseId || catalog.entries.length !== 900) {
    throw new Error("Selection release changed during cache lookup");
  }
  return {
    releaseId: catalog.releaseId,
    isV3: catalog.isV3,
    interactions: new Map(catalog.entries.map(entry => [entry.interaction_id, entry])),
  };
}
