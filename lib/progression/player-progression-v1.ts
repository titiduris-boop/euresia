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

  // These independent, read-only facts both belong to the authenticated actor.
  // Run V4 evidence verification in parallel with the legacy progression RPC,
  // instead of serializing two potentially multi-query server workflows.
  const verifiedV4 = v415IsOfficialScoring()
    ? readVerifiedV415(user.id).then(
        value => ({ value, error: null as unknown }),
        error => ({ value: null, error: error as unknown }),
      )
    : null;
  const { data, error } = await createAdminClient().rpc("get_player_progression_facts_v1", {
    p_user_id: user.id,
    p_history_limit: 100,
  });
  if (error) throw error;
  if (!data) throw new Error("Unable to load player progression");
  const legacy = buildPlayerProgressionV1(user.id, data as PlayerProgressionFactsV1);
  if (!verifiedV4) return legacy;
  const result = await verifiedV4;
  if (!result.error) return presentOfficialV415(legacy, result.value);
  // Fail closed: a failed V4 verification must never be labeled as a V4 score.
  console.error("V4.15 official rating unavailable", result.error instanceof Error ? result.error.message : "Unknown");
  return presentOfficialV415(legacy, null, "unavailable");
});
