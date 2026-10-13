import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { contentVersioningEnabledV2, publicQuestionVersionV2, resolveQuestionVersionV2 } from "@/lib/learning/content-version-v2";

export async function POST(request: Request) {
  if (!contentVersioningEnabledV2()) return NextResponse.json({ versioned: false });
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { missionRunId } = await request.json();
    if (typeof missionRunId !== "string") return NextResponse.json({ error: "Invalid run" }, { status: 400 });
    const admin = createAdminClient();
    const { data: run, error } = await admin.from("mission_runs").select("mission_id")
      .eq("id", missionRunId).eq("user_id", user.id).eq("status", "in_progress").single();
    if (error || !run) return NextResponse.json({ error: "Run unavailable" }, { status: 404 });
    const { data: steps, error: stepsError } = await admin.from("mission_steps").select("id,interaction_id")
      .eq("mission_id", run.mission_id).order("position");
    if (stepsError || !steps) throw new Error("Steps unavailable");
    const questions = await Promise.all(steps.filter(s => s.interaction_id).map(async s => ({
      stepId: s.id,
      interaction: publicQuestionVersionV2(await resolveQuestionVersionV2(admin, user.id, s.interaction_id, { missionRunId })),
    })));
    return NextResponse.json({ versioned: true, questions });
  } catch {
    return NextResponse.json({ error: "Questions temporairement indisponibles. Ta progression reste enregistrée." }, { status: 503 });
  }
}
