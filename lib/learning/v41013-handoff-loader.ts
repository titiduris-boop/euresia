import "server-only";

import {createAdminClient} from "@/lib/supabase/admin";
import {createClient} from "@/lib/supabase/server";
import {enabledCompletionReadOnlyV41012} from "@/lib/learning/v41012-completion-preview-guard";
import {assessSourceHandoffV41013} from "@/lib/learning/v41013-handoff-readiness";

const ID = /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

/** Only authenticated admin, own in-progress run, bounded metadata, no writes. */
export async function loadAuthenticatedHandoffAuditV41013(missionRunId: string) {
  if (!enabledCompletionReadOnlyV41012({
    flag: process.env.V41011_COMPLETION_READONLY_PREVIEW,
    vercelEnvironment: process.env.VERCEL_ENV,
    nodeEnvironment: process.env.NODE_ENV,
  }) || !ID.test(missionRunId)) throw new Error("V41013_AUDIT_UNAVAILABLE");

  const supabase = await createClient();
  const {data:{user},error:authError} = await supabase.auth.getUser();
  if (authError || !user) throw new Error("V41013_AUDIT_UNAVAILABLE");
  const admin = createAdminClient();

  const [membership, runResult] = await Promise.all([
    admin.from("admin_members_v1").select("role")
      .eq("user_id",user.id).maybeSingle(),
    admin.from("mission_runs").select("id,user_id,mission_id,content_release_id,status")
      .eq("id",missionRunId).eq("user_id",user.id).eq("status","in_progress").maybeSingle(),
  ]);
  const role = membership.data?.role;
  if (membership.error || (role !== "owner" && role !== "admin") ||
      runResult.error || !runResult.data) throw new Error("V41013_AUDIT_UNAVAILABLE");
  const run = runResult.data;
  if (typeof run.content_release_id !== "string" ||
      !run.content_release_id || run.content_release_id.length > 120) throw new Error("V41013_AUDIT_UNAVAILABLE");

  const [stepsResult, attemptsResult] = await Promise.all([
    admin.from("mission_steps").select("id,mission_id,interaction_id,role")
      .eq("mission_id",run.mission_id).order("position",{ascending:true}).limit(151),
    admin.from("attempts").select(
      "id,user_id,mission_run_id,mission_step_id,interaction_id,content_release_id,presentation_id"
    ).eq("user_id",user.id).eq("mission_run_id",run.id).limit(1001),
  ]);
  if (stepsResult.error || !stepsResult.data || attemptsResult.error || !attemptsResult.data ||
      stepsResult.data.length > 150 || attemptsResult.data.length > 1000) throw new Error("V41013_AUDIT_UNAVAILABLE");
  const distinctInteractions = [...new Set(stepsResult.data
    .filter(step => step.role !== "discovery" && typeof step.interaction_id === "string")
    .map(step => step.interaction_id as string))];
  if (distinctInteractions.length < 1 || distinctInteractions.length > 100) throw new Error("V41013_AUDIT_UNAVAILABLE");
  const {data:versions,error:versionError} = await admin.from("interaction_versions_v2")
    .select("interaction_id").eq("release_id",run.content_release_id)
    .in("interaction_id",distinctInteractions).limit(101);
  if (versionError || !versions || versions.length > 100) throw new Error("V41013_AUDIT_UNAVAILABLE");

  return assessSourceHandoffV41013({
    verifiedUserId:user.id,
    memberRole:role,
    run,
    orderedSteps:stepsResult.data,
    canonicalAttempts:attemptsResult.data,
    versionedInteractionIds:versions.map(v => v.interaction_id),
  });
}
