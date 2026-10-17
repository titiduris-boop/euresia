import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { contentVersioningEnabledV2 } from "@/lib/learning/content-version-v2";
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
  const allowed = env.VERCEL_ENV === "preview" || env.VERCEL_ENV === "development" ||
    (env.VERCEL_ENV === undefined && env.NODE_ENV === "development");
  if (!allowed || env.V41011_COMPLETION_READONLY_PREVIEW !== "1" ||
      !contentVersioningEnabledV2()) unavailable();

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

  return observeAuthenticatedCompletionV41011({
    verifiedUserId,
    memberRole: role,
    serverFlag: env.V41011_COMPLETION_READONLY_PREVIEW,
    vercelEnvironment: env.VERCEL_ENV,
    nodeEnvironment: env.NODE_ENV,
    versionedContentEnabled: contentVersioningEnabledV2(),
    run,
    orderedSteps: stepsResult.data,
    recordedAttempts: attemptsResult.data,
  });
}
