import "server-only";
import catalog from "../../content/trainable-knowledge-catalog-v1.json" with { type: "json" };
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildPlayerKnowledgeV1, type PlayerKnowledgeFactsV1 } from "./player-knowledge-model-v1";

export const getPlayerKnowledgeV1 = cache(async (asOf?: string) => {
  const client = await createClient();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Authentication required for player knowledge");
  const { data, error } = await createAdminClient().rpc("get_player_knowledge_facts_v1", {
    p_user_id: user.id,
    p_catalog: catalog,
    ...(asOf ? { p_as_of: asOf } : {}),
  });
  if (error) throw error;
  if (!data) throw new Error("Unable to load player knowledge");
  return buildPlayerKnowledgeV1(user.id, data as PlayerKnowledgeFactsV1);
});
