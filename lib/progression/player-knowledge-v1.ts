import "server-only";
import catalog from "../../content/trainable-knowledge-catalog-v1.json" with { type: "json" };
import { cache } from "react";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildPlayerKnowledgeV1, type PlayerKnowledgeFactsV1 } from "./player-knowledge-model-v1";
import {loadActiveReleaseIdV3} from '@/lib/learning/selection-catalog-v3';
import { getSharedTrainableCatalogV3 } from '@/lib/learning/shared-trainable-catalog-v3';

export const getPlayerKnowledgeV1 = cache(async (asOf?: string) => {
  const { data: { user }, error: authError } = await getRequestUserV1();
  if (authError) throw authError;
  if (!user) throw new Error("Authentication required for player knowledge");
  const admin=createAdminClient();
  // Public training overview needs only the 300-node projection, not a full
  // paginated read of the 900 versioned questions on every navigation.
  const releaseId=await loadActiveReleaseIdV3(admin);
  let selectedCatalog:unknown=catalog;
  if(releaseId?.startsWith('culture-g-v3-')){
    // Immutable public taxonomy can be shared safely across requests.
    // The active release is checked on every request; no player facts are cached.
    selectedCatalog=await getSharedTrainableCatalogV3(admin,releaseId);
  }
  const { data, error } = await admin.rpc("get_player_knowledge_facts_v1", {
    p_user_id: user.id,
    p_catalog: selectedCatalog,
    ...(asOf ? { p_as_of: asOf } : {}),
  });
  if (error) throw error;
  if (!data) throw new Error("Unable to load player knowledge");
  return buildPlayerKnowledgeV1(user.id, data as PlayerKnowledgeFactsV1);
});
