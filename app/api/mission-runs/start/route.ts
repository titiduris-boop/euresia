import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    // ------------------------------------------------------
    // 1. Authenticate user
    // ------------------------------------------------------

    const supabase = await createClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    // ------------------------------------------------------
    // 2. Validate payload
    // ------------------------------------------------------

    const body = await request.json();

    const { missionId } = body;

    if (typeof missionId !== "string") {
      return NextResponse.json(
        { error: "Invalid mission id" },
        { status: 400 },
      );
    }

    const admin = createAdminClient();

    // ------------------------------------------------------
    // 3. Verify mission exists and is playable
    // ------------------------------------------------------

    const {
      data: mission,
      error: missionError,
    } = await admin
      .from("missions")
      .select("id")
      .eq("id", missionId)
      .eq("validation_status", "validated")
      .single();

    if (missionError || !mission) {
      return NextResponse.json(
        { error: "Mission not found" },
        { status: 404 },
      );
    }

    // ------------------------------------------------------
    // 4. Resume an existing in-progress run if possible
    // ------------------------------------------------------
    //
    // Important:
    // refreshing the Mission page should not create
    // 15 different mission_runs.
    // ------------------------------------------------------

    const {
      data: existingRun,
      error: existingRunError,
    } = await admin
      .from("mission_runs")
      .select(`
        id,
        status,
        started_at
      `)
      .eq("user_id", user.id)
      .eq("mission_id", mission.id)
      .eq("status", "in_progress")
      .order("started_at", {
        ascending: false,
      })
      .limit(1)
      .maybeSingle();

    if (existingRunError) {
      console.error(
        "Unable to look for existing mission run",
        existingRunError,
      );

      return NextResponse.json(
        { error: "Unable to start mission" },
        { status: 500 },
      );
    }

    if (existingRun) {
      return NextResponse.json({
        missionRunId: existingRun.id,
        status: existingRun.status,
        startedAt: existingRun.started_at,
        resumed: true,
      });
    }

    // ------------------------------------------------------
    // 5. Create new mission run
    // ------------------------------------------------------

    const {
      data: missionRun,
      error: missionRunError,
    } = await admin
      .from("mission_runs")
      .insert({
        user_id: user.id,
        mission_id: mission.id,
        status: "in_progress",
      })
      .select(`
        id,
        status,
        started_at
      `)
      .single();

    if (missionRunError || !missionRun) {
      console.error(
        "Unable to create mission run",
        missionRunError,
      );

      return NextResponse.json(
        { error: "Unable to start mission" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      missionRunId: missionRun.id,
      status: missionRun.status,
      startedAt: missionRun.started_at,
      resumed: false,
    });
  } catch (error) {
    console.error(
      "Mission start API error",
      error,
    );

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}