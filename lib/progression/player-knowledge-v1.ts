import "server-only";
import catalog from "../../content/trainable-knowledge-catalog-v1.json" with { type: "json" };
import { cache } from "react";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildPlayerKnowledgeV1, type PlayerKnowledgeFactsV1 } from "./player-knowledge-model-v1";
import {loadActiveReleaseIdV3} from '@/lib/learning/selection-catalog-v3';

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
    const {data,error}=await admin.rpc('selection_trainable_catalog_v3');
    if(error||!Array.isArray(data)||data.length!==300)throw new Error('Knowledge catalogue unavailable');
    selectedCatalog=data;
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
