import "server-only";
import {requireAdminV1} from "@/lib/admin/admin-access-v1";
import {createAdminClient} from "@/lib/supabase/admin";
import {summarizeScoringEvidenceV410, type ScoringEvidenceCountsV410} from "@/lib/admin/scoring-v410-evidence-audit";

/**
 * Admin-only count queries. No user IDs, answers or XP are read.
 * Authorization happens BEFORE creating the privileged client.
 * Any query failure blocks the view rather than silently returning 0.
 */
export async function loadScoringEvidenceReadinessV410() {
  await requireAdminV1();
  const admin = createAdminClient();
  const results = await Promise.all([
    admin.from("attempts").select("id", {count: "exact", head: true}),
    admin.from("attempts").select("id", {count: "exact", head: true}).not("mission_run_id", "is", null),
    admin.from("attempts").select("id", {count: "exact", head: true}).not("content_release_id", "is", null),
    admin.from("attempts").select("id", {count: "exact", head: true}).not("mission_run_id", "is", null).not("content_release_id", "is", null),
    admin.from("attempts").select("id", {count: "exact", head: true}).not("presentation_id", "is", null),
    admin.from("attempts").select("id", {count: "exact", head: true}).eq("interaction_type", "qcm"),
    admin.from("attempts").select("id", {count: "exact", head: true}).eq("interaction_type", "true_false"),
    admin.from("attempts").select("id", {count: "exact", head: true}).eq("interaction_type", "short_answer"),
    admin.from("mission_runs").select("id", {count: "exact", head: true}).eq("status", "completed"),
  ]);
  const values = results.map(result => {
    if (result.error || result.count === null || !Number.isSafeInteger(result.count)) {
      throw new Error("Impossible de vérifier les preuves du scoring. Aucune conclusion de maturité n'est publiée.");
    }
    return result.count;
  });
  const counts: ScoringEvidenceCountsV410 = {
    totalAttempts: values[0],
    missionAttempts: values[1],
    versionedAttempts: values[2],
    versionedMissionAttempts: values[3],
    persistedPresentations: values[4],
    qcmAttempts: values[5],
    trueFalseAttempts: values[6],
    shortAnswerAttempts: values[7],
    completedMissions: values[8],
  };
  return summarizeScoringEvidenceV410(counts);
}
