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

    const { missionRunId } = body;

    if (
      typeof missionRunId !== "string"
    ) {
      return NextResponse.json(
        { error: "Invalid mission run id" },
        { status: 400 },
      );
    }

    const admin = createAdminClient();

    // ------------------------------------------------------
    // 3. Retrieve mission run and verify ownership
    // ------------------------------------------------------

    const {
      data: missionRun,
      error: missionRunError,
    } = await admin
      .from("mission_runs")
      .select(`
        id,
        mission_id,
        status,
        correct_answers,
        total_answers,
        started_at,
        completed_at
      `)
      .eq("id", missionRunId)
      .eq("user_id", user.id)
      .single();

    if (
      missionRunError ||
      !missionRun
    ) {
      return NextResponse.json(
        { error: "Mission run not found" },
        { status: 404 },
      );
    }

    // ------------------------------------------------------
    // 4. Idempotency
    // ------------------------------------------------------
    //
    // If the frontend calls complete twice,
    // don't award / complete twice.
    // ------------------------------------------------------

    if (
      missionRun.status ===
      "completed"
    ) {
      return NextResponse.json({
        missionRunId:
          missionRun.id,

        status: "completed",

        correctAnswers:
          missionRun.correct_answers,

        totalAnswers:
          missionRun.total_answers,

        completedAt:
          missionRun.completed_at,

        alreadyCompleted: true,
      });
    }

    if (
      missionRun.status !==
      "in_progress"
    ) {
      return NextResponse.json(
        {
          error:
            "Mission run cannot be completed",
        },
        { status: 409 },
      );
    }

    // ------------------------------------------------------
    // 5. Retrieve expected interactive mission steps
    // ------------------------------------------------------

    const {
      data: missionSteps,
      error: missionStepsError,
    } = await admin
      .from("mission_steps")
      .select(`
        id,
        position,
        role
      `)
      .eq(
        "mission_id",
        missionRun.mission_id,
      )
      .neq("role", "discovery")
      .order("position", {
        ascending: true,
      });

    if (
      missionStepsError ||
      !missionSteps
    ) {
      console.error(
        "Unable to load mission steps",
        missionStepsError,
      );

      return NextResponse.json(
        {
          error:
            "Unable to validate mission",
        },
        { status: 500 },
      );
    }

    if (
      missionSteps.length === 0
    ) {
      return NextResponse.json(
        {
          error:
            "Mission has no interactive steps",
        },
        { status: 409 },
      );
    }

    // ------------------------------------------------------
    // 6. Retrieve attempts belonging to this run
    // ------------------------------------------------------

    const {
      data: attempts,
      error: attemptsError,
    } = await admin
      .from("attempts")
      .select(`
        id,
        mission_step_id,
        is_correct,
        created_at
      `)
      .eq(
        "mission_run_id",
        missionRun.id,
      )
      .eq("user_id", user.id)
      .not(
        "mission_step_id",
        "is",
        null,
      )
      .order("created_at", {
        ascending: true,
      });

    if (
      attemptsError ||
      !attempts
    ) {
      console.error(
        "Unable to load mission attempts",
        attemptsError,
      );

      return NextResponse.json(
        {
          error:
            "Unable to validate mission",
        },
        { status: 500 },
      );
    }

    // ------------------------------------------------------
    // 7. Keep latest attempt for each mission step
    // ------------------------------------------------------

    const expectedStepIds =
      new Set(
        missionSteps.map(
          (step) => step.id,
        ),
      );

    const latestAttemptByStep =
      new Map<
        string,
        {
          id: string;
          is_correct: boolean;
          created_at: string;
        }
      >();

    for (const attempt of attempts) {
      const missionStepId =
        attempt.mission_step_id;

      if (
        !missionStepId ||
        !expectedStepIds.has(
          missionStepId,
        )
      ) {
        continue;
      }

      latestAttemptByStep.set(
        missionStepId,
        {
          id: attempt.id,
          is_correct:
            attempt.is_correct,
          created_at:
            attempt.created_at,
        },
      );
    }

    // ------------------------------------------------------
    // 8. Mission must actually be complete
    // ------------------------------------------------------

    const completedSteps =
      latestAttemptByStep.size;

    const requiredSteps =
      missionSteps.length;

    if (
      completedSteps <
      requiredSteps
    ) {
      return NextResponse.json(
        {
          error:
            "Mission is not complete",

          completedSteps,
          requiredSteps,
        },
        { status: 409 },
      );
    }

    // ------------------------------------------------------
    // 9. Calculate authoritative result
    // ------------------------------------------------------

    const totalAnswers =
      requiredSteps;

    const correctAnswers =
      missionSteps.reduce(
        (total, step) => {
          const attempt =
            latestAttemptByStep.get(
              step.id,
            );

          return (
            total +
            (attempt?.is_correct
              ? 1
              : 0)
          );
        },
        0,
      );

    const completedAt =
      new Date().toISOString();

    // ------------------------------------------------------
    // 10. Persist completion
    // ------------------------------------------------------

    const {
      data: completedRun,
      error: completeError,
    } = await admin
      .from("mission_runs")
      .update({
        status: "completed",
        completed_at:
          completedAt,

        correct_answers:
          correctAnswers,

        total_answers:
          totalAnswers,
      })
      .eq("id", missionRun.id)
      .eq("user_id", user.id)
      .eq(
        "status",
        "in_progress",
      )
      .select(`
        id,
        status,
        correct_answers,
        total_answers,
        completed_at
      `)
      .single();

    if (
      completeError ||
      !completedRun
    ) {
      console.error(
        "Unable to complete mission",
        completeError,
      );

      return NextResponse.json(
        {
          error:
            "Unable to complete mission",
        },
        { status: 500 },
      );
    }

    // ------------------------------------------------------
    // 11. Authoritative response
    // ------------------------------------------------------

    return NextResponse.json({
      missionRunId:
        completedRun.id,

      status:
        completedRun.status,

      correctAnswers:
        completedRun.correct_answers,

      totalAnswers:
        completedRun.total_answers,

      completedAt:
        completedRun.completed_at,

      alreadyCompleted: false,
    });
  } catch (error) {
    console.error(
      "Mission complete API error",
      error,
    );

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}