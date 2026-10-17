import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { contentVersioningEnabledV2, publicQuestionVersionV2, resolveQuestionVersionV2 } from "@/lib/learning/content-version-v2";
import {publicContractV4105, publicContractPreviewEligibleV4105} from "@/lib/learning/v4105-public-contract";
import { publicQuestionProofV4107 } from "@/lib/learning/v4107-public-proof";
import { previewLiveMissionV4108 } from "@/lib/learning/v4108-live-preflight-loader";

export async function POST(request: Request) {
  if (!contentVersioningEnabledV2()) return NextResponse.json({ versioned: false });
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = (await request.json()) ?? {};
    const { missionRunId, v4105ReadOnlyPreview = false, v4108ReadOnlyPreview = false } = body;
    if (typeof v4105ReadOnlyPreview !== "boolean") {
      return NextResponse.json({ error: "Invalid preview request" }, { status: 400 });
    }
    if (typeof missionRunId !== "string") return NextResponse.json({ error: "Invalid run" }, { status: 400 });
    if (v4108ReadOnlyPreview !== false && v4108ReadOnlyPreview !== true) {
      return NextResponse.json({error:"Invalid preview request"},{status:400});
    }
    if (v4108ReadOnlyPreview &&
        (v4105ReadOnlyPreview || !body || typeof body !== "object" || Array.isArray(body) ||
         Object.keys(body).some(k=>!["missionRunId","v4105ReadOnlyPreview","v4108ReadOnlyPreview"].includes(k)))) {
      return NextResponse.json({error:"Invalid preview request"},{status:400});
    }
    const admin = createAdminClient();
    const { data: run, error } = await admin.from("mission_runs").select("mission_id,content_release_id")
      .eq("id", missionRunId).eq("user_id", user.id).eq("status", "in_progress").single();
    if (error || !run) return NextResponse.json({ error: "Run unavailable" }, { status: 404 });
    // V4.10.8.1: opt-in preflight returns BEFORE all gameplay effects.
    if (v4108ReadOnlyPreview) {
      try {
        const result = await previewLiveMissionV4108({admin,verifiedUserId:user.id,missionRunId});
        return NextResponse.json({v4108ReadOnlyPreview: result},{headers:{"Cache-Control":"no-store"}});
      } catch {
        return NextResponse.json({error:"Preview unavailable"},{status:404});
      }
    }
    // Optional, strictly admin-only, preproduction PUBLIC contract comparison.
    // Normal gameplay response and all persisted data are unchanged.
    let v4105Authorized = false;
    if (v4105ReadOnlyPreview) {
      const enabled = publicContractPreviewEligibleV4105({
        optIn: true, setting: process.env.V4105_READ_ONLY_PREVIEW,
        vercelEnvironment: process.env.VERCEL_ENV, nodeEnvironment: process.env.NODE_ENV, hasAdminMembership: true,
        hasMissionContext: true, versioningActive: contentVersioningEnabledV2(),
      });
      if (!enabled) return NextResponse.json({ error: "Preview unavailable" }, { status: 404 });
      const {data: member, error: memberError} = await admin.from("admin_members_v1")
        .select("role").eq("user_id", user.id).maybeSingle();
      v4105Authorized = publicContractPreviewEligibleV4105({
        optIn: true, setting: process.env.V4105_READ_ONLY_PREVIEW,
        vercelEnvironment: process.env.VERCEL_ENV, nodeEnvironment: process.env.NODE_ENV,
        hasAdminMembership: !memberError && (member?.role === "owner" || member?.role === "admin"),
        hasMissionContext: true, versioningActive: contentVersioningEnabledV2(),
      });
      if (!v4105Authorized) return NextResponse.json({ error: "Preview unavailable" }, { status: 404 });
    }
    const { data: steps, error: stepsError } = await admin.from("mission_steps").select("id,interaction_id")
      .eq("mission_id", run.mission_id).order("position");
    if (stepsError || !steps) throw new Error("Steps unavailable");
    const runReleaseId = run.content_release_id;
    const questions = await Promise.all(steps.filter(s => s.interaction_id).map(async s => {
      const version = await resolveQuestionVersionV2(admin, user.id, s.interaction_id, { missionRunId });
      const interaction = publicQuestionVersionV2(version);
      return {
        stepId: s.id,
        interaction,
        ...(v4105Authorized ? {
          v4105ReadOnlyPreview: publicContractV4105({
            missionRunId, missionStepId: s.id, releaseId: version.release_id, question: interaction,
          }),
          v4107CanonicalProof: publicQuestionProofV4107({
            missionRunId, missionStepId: s.id, releaseId: version.release_id, question: interaction,
          }),
        } : {}),
      };
    }));
    // Server-issued evidence only; never claim the browser displayed or read it.
    // V4.11 is opt-in until the additive schema is tested independently.
    // Fail closed: a capture environment flag alone is not a rollout.
    // "admin" is for controlled preview; "all" is a separate future decision.
    const captureScope = process.env.V411_CAPTURE_SCOPE;
    let v411Eligible = process.env.V411_CAPTURE_ENABLED === "1" && captureScope === "all";
    if (process.env.V411_CAPTURE_ENABLED === "1" && captureScope === "admin") {
      const {data:pilot,error:pilotError}=await admin.from("admin_members_v1")
        .select("role").eq("user_id",user.id).maybeSingle();
      v411Eligible = !pilotError && (pilot?.role==="owner" || pilot?.role==="admin");
    }
    if (v411Eligible) {
      // Previously started V0 sessions are grandfathered in: a late
      // presentation receipt cannot prove a question already answered.
      const [history, issued] = await Promise.all([
        admin.from("attempts").select("id").eq("mission_run_id",missionRunId).eq("user_id",user.id).limit(1),
        admin.from("v411_mission_presentations").select("id").eq("mission_run_id",missionRunId).eq("user_id",user.id).limit(1),
      ]);
      if (history.error || issued.error) throw new Error("V4.11 eligibility lookup failed");
      if ((history.data?.length ?? 0) > 0 && (issued.data?.length ?? 0) === 0) {
        return NextResponse.json({ versioned:true, questions },{headers:{"Cache-Control":"no-store"}});
      }
      const input = questions.map(q => ({
        stepId: q.stepId,
        interactionId: q.interaction.id,
        publicQuestion: q.interaction,
        publicContentDigest: publicQuestionProofV4107({
          missionRunId, missionStepId: q.stepId, releaseId: runReleaseId, question: q.interaction,
        }).publicContentDigest,
      }));
      const { data: receipts, error: receiptError } = await admin.rpc("v411_issue_presentations", {
        p_actor_id: user.id, p_run_id: missionRunId, p_items: input,
      });
      if (receiptError || !Array.isArray(receipts)) throw new Error("V4.11 evidence issuance failed");
      const byStep = new Map(receipts.map((r: {stepId:string;receiptId:string}) => [r.stepId,r.receiptId]));
      if (questions.some(q => !byStep.has(q.stepId))) throw new Error("V4.11 incomplete receipts");
      return NextResponse.json({versioned:true,questions:questions.map(q=>({...q,v411PresentationId:byStep.get(q.stepId)}))},
        {headers:{"Cache-Control":"no-store"}});
    }
    return NextResponse.json({ versioned: true, questions });
  } catch {
    return NextResponse.json({ error: "Questions temporairement indisponibles. Ta progression reste enregistrée." }, { status: 503 });
  }
}
