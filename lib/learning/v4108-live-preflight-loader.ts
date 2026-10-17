import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { contentVersioningEnabledV2, resolveQuestionVersionV2, publicQuestionVersionV2 } from "@/lib/learning/content-version-v2";
import { V4108GateError } from "@/lib/learning/v4108-authenticated-shadow-gate";
import { prepareLiveReadOnlyPreflightV4108 } from "@/lib/learning/v4108-live-preflight";

const unavailable = (): never => { throw new V4108GateError("PREVIEW_UNAVAILABLE"); };

/** Reads only. Caller supplies userId from auth.getUser(), never from request body. */
export async function previewLiveMissionV4108(input: Readonly<{
  admin: ReturnType<typeof createAdminClient>;
  verifiedUserId: string;
  missionRunId: string;
  requestedStepId?: string;
  requestedInteractionId?: string;
}>) {
  const env = process.env;
  const permitted = env.VERCEL_ENV === "preview" || env.VERCEL_ENV === "development" ||
    (env.VERCEL_ENV === undefined && env.NODE_ENV === "development");
  if (env.V4108_AUTH_SHADOW_LAB !== "1" || !permitted || !contentVersioningEnabledV2()) unavailable();
  const {admin,verifiedUserId,missionRunId} = input;
  const [memberResult,runResult] = await Promise.all([
    admin.from("admin_members_v1").select("role").eq("user_id",verifiedUserId).maybeSingle(),
    admin.from("mission_runs")
      .select("id,user_id,mission_id,status,content_release_id")
      .eq("id",missionRunId).eq("user_id",verifiedUserId).maybeSingle(),
  ]);
  const role = memberResult.data?.role;
  if (memberResult.error || (role !== "owner" && role !== "admin") ||
      runResult.error || !runResult.data || runResult.data.status !== "in_progress") {
    throw new V4108GateError("PREVIEW_UNAVAILABLE");
  }
  const run = runResult.data;
  const [stepsResult,attemptsResult] = await Promise.all([
    admin.from("mission_steps")
      .select("id,mission_id,interaction_id,role")
      .eq("mission_id",run.mission_id).order("position",{ascending:true}),
    admin.from("attempts")
      .select("mission_step_id")
      .eq("mission_run_id",run.id).eq("user_id",verifiedUserId),
  ]);
  if (stepsResult.error || !stepsResult.data || attemptsResult.error || !attemptsResult.data) {
    throw new V4108GateError("PREVIEW_UNAVAILABLE");
  }
  const steps = stepsResult.data.filter(s => s.interaction_id && s.role !== "discovery");
  const seen = new Set(attemptsResult.data.map(a => a.mission_step_id));
  const current = steps[seen.size];
  if (!current?.interaction_id ||
      (input.requestedStepId && current.id !== input.requestedStepId) ||
      (input.requestedInteractionId && current.interaction_id !== input.requestedInteractionId)) {
    throw new V4108GateError("PREVIEW_UNAVAILABLE");
  }
  const version = await resolveQuestionVersionV2(admin,verifiedUserId,current.interaction_id,{missionRunId});
  const publicQuestion = publicQuestionVersionV2(version);
  return prepareLiveReadOnlyPreflightV4108({
    verifiedUserId,
    memberRole:role,
    serverFlag:env.V4108_AUTH_SHADOW_LAB,
    vercelEnvironment:env.VERCEL_ENV,
    nodeEnvironment:env.NODE_ENV,
    versionedContentEnabled:contentVersioningEnabledV2(),
    run,
    orderedSteps:stepsResult.data,
    recordedAttempts:attemptsResult.data,
    selectedQuestion:{
      stepId:current.id,interactionId:current.interaction_id,
      releaseId:version.release_id,publicQuestion,
    },
    requestedStepId:input.requestedStepId,
    requestedInteractionId:input.requestedInteractionId,
  });
}
