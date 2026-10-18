import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { enabledCompletionReadOnlyV41012 } from "@/lib/learning/v41012-completion-preview-guard";
import { V4108GateError } from "@/lib/learning/v4108-authenticated-shadow-gate";
import { observeAuthenticatedCompletionV41011 } from "@/lib/learning/v41011-completion-observation";

const unavailable = (): never => { throw new V4108GateError("PREVIEW_UNAVAILABLE"); };

/** Read-only observation. Caller supplies verified identity from auth.getUser(). */
export async function previewAuthenticatedCompletionV41011(input: Readonly<{
  admin: ReturnType<typeof createAdminClient>;
  verifiedUserId: string;
  missionRunId: string;
}>) {
  const env = process.env;
  if (!enabledCompletionReadOnlyV41012({
    flag: env.V41011_COMPLETION_READONLY_PREVIEW,
    vercelEnvironment: env.VERCEL_ENV,
    nodeEnvironment: env.NODE_ENV,
  })) unavailable();

  const { admin, verifiedUserId, missionRunId } = input;
  const [memberResult, runResult] = await Promise.all([
    admin.from("admin_members_v1").select("role")
      .eq("user_id", verifiedUserId).maybeSingle(),
    admin.from("mission_runs").select("id,user_id,mission_id,status,content_release_id")
      .eq("id", missionRunId).eq("user_id", verifiedUserId).maybeSingle(),
  ]);
  const role = memberResult.data?.role;
  if (memberResult.error || (role !== "owner" && role !== "admin") ||
      runResult.error || !runResult.data || runResult.data.status !== "in_progress") {
    throw new V4108GateError("PREVIEW_UNAVAILABLE");
  }
  const run = runResult.data;
  const [stepsResult, attemptsResult] = await Promise.all([
    admin.from("mission_steps").select("id,mission_id,interaction_id,role")
      .eq("mission_id",run.mission_id).order("position",{ascending:true}),
    admin.from("attempts").select("mission_step_id")
      .eq("mission_run_id",missionRunId).eq("user_id",verifiedUserId),
  ]);
  if (stepsResult.error || !stepsResult.data || attemptsResult.error || !attemptsResult.data) {
    throw new V4108GateError("PREVIEW_UNAVAILABLE");
  }

  // The preview's main CONTENT_VERSIONING_V2 switch must remain untouched.
  // Validate the versions attached to THIS run instead (read-only).
  if (typeof run.content_release_id !== "string" || !run.content_release_id ||
      run.content_release_id.length > 120) unavailable();
  const interactions = stepsResult.data.filter(
    (step) => step.role !== "discovery" && typeof step.interaction_id === "string",
  ).map(step => step.interaction_id as string);
  const distinct = [...new Set(interactions)];
  if (!distinct.length || distinct.length > 100) unavailable();
  const { data: versionRows, error: versionError } = await admin
    .from("interaction_versions_v2").select("interaction_id")
    .eq("release_id",run.content_release_id)
    .in("interaction_id",distinct)
    .limit(101);
  if (versionError || !versionRows) {
    throw new V4108GateError("PREVIEW_UNAVAILABLE");
  }
  const recordedVersionIds = new Set(versionRows.map(row => row.interaction_id));
  const allVersionsPresent = distinct.every(id => recordedVersionIds.has(id));

  return observeAuthenticatedCompletionV41011({
    verifiedUserId,
    memberRole: role,
    serverFlag: env.V41011_COMPLETION_READONLY_PREVIEW,
    vercelEnvironment: env.VERCEL_ENV,
    nodeEnvironment: env.NODE_ENV,
    versionedContentEnabled: allVersionsPresent,
    run,
    orderedSteps: stepsResult.data,
    recordedAttempts: attemptsResult.data,
  });
}
