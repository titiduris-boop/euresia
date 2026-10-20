import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { contentVersioningEnabledV2, publicQuestionVersionV2 } from "@/lib/learning/content-version-v2";
import {publicContractV4105, publicContractPreviewEligibleV4105} from "@/lib/learning/v4105-public-contract";
import { publicQuestionProofV4107 } from "@/lib/learning/v4107-public-proof";
import { previewLiveMissionV4108 } from "@/lib/learning/v4108-live-preflight-loader";
import {v415CanCapture} from "@/lib/learning/v415-official-scoring";

function withQuestionTiming(response: NextResponse, startedAt: number) {
  const ms = (performance.now() - startedAt).toFixed(1);
  response.headers.set("Server-Timing", `questions;dur=${ms}`);
  if (process.env.EURESIA_PERF_DIAGNOSTICS === "1") {
    console.info("[EuresiaPerf] questions;dur=" + ms + ";status=" + response.status);
  }
  return response;
}

export async function POST(request: Request) {
  const startedAt = performance.now();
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
    // A Mission run pins its content release. Resolve ALL public question
    // versions in one indexed query. Previously a run and a question version
    // were read independently for every step (six DB requests).
    // Ownership was checked on the run above, before this privileged query.
    const runReleaseId = run.content_release_id;
    const playableSteps = steps.filter(s => s.interaction_id);
    if (typeof runReleaseId !== "string" || !runReleaseId || playableSteps.length === 0) {
      throw new Error("Pinned question release unavailable");
    }
    const interactionIds = [...new Set(playableSteps.map(s => s.interaction_id))];
    const { data: versionRows, error: versionsError } = await admin.from("interaction_versions_v2")
      .select("release_id,interaction_id,interaction_type,prompt,public_payload,base_difficulty")
      .eq("release_id", runReleaseId)
      .in("interaction_id", interactionIds);
    if (versionsError || !versionRows || versionRows.length !== interactionIds.length) {
      throw new Error("Incomplete immutable question batch");
    }
    const versionsById = new Map(versionRows.map(v => [v.interaction_id, v]));
    if (versionsById.size !== interactionIds.length) throw new Error("Duplicate question version");

    // Fail closed: no fallbacks to mutable questions or active editorial release,
    // and no private answer keys in the public presentation query or response.
    const questions = playableSteps.map(step => {
      const version = versionsById.get(step.interaction_id);
      if (!version || version.release_id !== runReleaseId) throw new Error("Question version mismatch");
      const interaction = publicQuestionVersionV2(version);
      return {
        stepId: step.id,
        interaction,
        ...(v4105Authorized ? {
          v4105ReadOnlyPreview: publicContractV4105({
            missionRunId, missionStepId: step.id, releaseId: version.release_id, question: interaction,
          }),
          v4107CanonicalProof: publicQuestionProofV4107({
            missionRunId, missionStepId: step.id, releaseId: version.release_id, question: interaction,
          }),
        } : {}),
      };
    });
    // V4.15 official production issues immutable receipts for all new mission runs.
    // Legacy V4.14 restricted preview pilot still works with the flag disabled.
    const v411Eligible = await v415CanCapture(admin,user.id);
    if (v411Eligible) {
      // Previously started V0 sessions are grandfathered in: a late
      // presentation receipt cannot prove a question already answered.
      const [history, issued] = await Promise.all([
        admin.from("attempts").select("id").eq("mission_run_id",missionRunId).eq("user_id",user.id).limit(1),
        admin.from("v411_mission_presentations").select("id").eq("mission_run_id",missionRunId).eq("user_id",user.id).limit(1),
      ]);
      if (history.error || issued.error) throw new Error("V4.11 eligibility lookup failed");
      if ((history.data?.length ?? 0) > 0 && (issued.data?.length ?? 0) === 0) {
        return withQuestionTiming(NextResponse.json({ versioned:true, questions },{headers:{"Cache-Control":"no-store"}}), startedAt);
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
      return withQuestionTiming(NextResponse.json({versioned:true,questions:questions.map(q=>({...q,v411PresentationId:byStep.get(q.stepId)}))},
        {headers:{"Cache-Control":"no-store"}}), startedAt);
    }
    return withQuestionTiming(NextResponse.json({ versioned: true, questions }), startedAt);
  } catch {
    return NextResponse.json({ error: "Questions temporairement indisponibles. Ta progression reste enregistrée." }, { status: 503 });
  }
}
