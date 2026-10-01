import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildPlayerProgressionV1, type PlayerProgressionFactsV1 } from "./player-progression-model-v1";

/** Request-scoped reuse in server components; no persistent player cache. */
export const getPlayerProgressionV1 = cache(async () => {
  const client = await createClient();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Authentication required for player progression");

  const { data, error } = await createAdminClient().rpc("get_player_progression_facts_v1", {
    p_user_id: user.id,
    p_history_limit: 100,
  });
  if (error) throw error;
  if (!data) throw new Error("Unable to load player progression");
  return buildPlayerProgressionV1(user.id, data as PlayerProgressionFactsV1);
});
