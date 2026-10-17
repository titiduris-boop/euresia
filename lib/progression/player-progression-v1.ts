import "server-only";

import { cache } from "react";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildPlayerProgressionV1, type PlayerProgressionFactsV1 } from "./player-progression-model-v1";
import {v415IsOfficialScoring} from "@/lib/learning/v415-official-scoring";
import {readVerifiedV415} from "@/lib/learning/v415-official-rating-loader";
import {presentOfficialV415} from "@/lib/learning/v415-official-presentation";

/** Request-scoped reuse in server components; no persistent player cache. */
export const getPlayerProgressionV1 = cache(async () => {
  const { data: { user }, error: authError } = await getRequestUserV1();
  if (authError) throw authError;
  if (!user) throw new Error("Authentication required for player progression");

  const { data, error } = await createAdminClient().rpc("get_player_progression_facts_v1", {
    p_user_id: user.id,
    p_history_limit: 100,
  });
  if (error) throw error;
  if (!data) throw new Error("Unable to load player progression");
  const legacy=buildPlayerProgressionV1(user.id, data as PlayerProgressionFactsV1);
  if(!v415IsOfficialScoring())return legacy;
  try {
    const v4=await readVerifiedV415(user.id);
    return presentOfficialV415(legacy,v4);
  } catch(error) {
    // Never call the V0 historical score "V4" after a validation failure.
    console.error("V4.15 official rating unavailable",error instanceof Error?error.message:"Unknown");
    return presentOfficialV415(legacy,null,"unavailable");
  }
});
