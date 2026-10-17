import { NextResponse } from "next/server";

import {
  getPlayerLevelProgress,
} from "@/lib/gamification/player-level-v0";

import {
  ensureMissionCompletionStreak,
} from "@/lib/gamification/streak-v0";

import {
  MISSION_COMPLETED_XP,
  XP_MODEL_VERSION,
} from "@/lib/gamification/xp-v0";

import {
  rebuildKnowledgeRatingV0,
} from "@/lib/learning/knowledge-rating-service-v0";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { latestAuthoritativeAttemptByStepV1 } from "@/lib/gamification/mission-gameplay-v2";
import { previewAuthenticatedCompletionV41011 } from "@/lib/learning/v41011-completion-readiness-loader";

type AdminClient = ReturnType<
  typeof createAdminClient
>;

// ========================================================
// XP
// ========================================================

async function ensureMissionCompletionXp(
  admin: AdminClient,
  userId: string,
  missionRunId: string,
) {
  // The DB lock covers eligibility + insertion, including concurrent runs.
  // The stored completion time keeps retries from bypassing the cooldown.
  const { data, error } = await admin.rpc("ensure_mission_completion_xp_v1", {
    p_user_id: userId,
    p_mission_run_id: missionRunId,
    p_amount: MISSION_COMPLETED_XP,
    p_model_version: XP_MODEL_VERSION,
  }).single<{
    xp_awarded: number;
    xp_event_created: boolean;
    total_xp: number | string;
  }>();

  if (error || !data) {
    throw error ?? new Error("Unable to ensure mission completion XP");
  }

  return {
    xpAwarded: Number(data.xp_awarded),
    xpEventCreated: data.xp_event_created,
    totalXp: Number(data.total_xp),
  };
}

// ========================================================
// POST /api/mission-runs/complete
// ========================================================

export async function POST(
  request: Request,
) {
  try {
    // ------------------------------------------------------
    // 1. Authenticate user
    // ------------------------------------------------------

    const supabase =
      await createClient();

    const {
      data: { user },
      error: userError,
    } =
      await supabase.auth.getUser();

    if (
      userError ||
      !user
    ) {
      return NextResponse.json(
        {
          error:
            "Unauthorized",
        },
        {
          status: 401,
        },
      );
    }

    // ------------------------------------------------------
    // 2. Validate request
    // ------------------------------------------------------

    const body =
      await request.json();

    const {
      missionRunId,
    } = body;

    if (
      typeof missionRunId !==
      "string"
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid mission run id",
        },
        {
          status: 400,
        },
      );
    }

    const admin =
      createAdminClient();

    // V4.10.11 optional read-only completion observation.
    // Opt-in admin use only; return before ANY XP, streak, rating or run mutation.
    if (body && typeof body === "object" &&
        Object.prototype.hasOwnProperty.call(body, "v41011ReadOnlyPreview") &&
        typeof body.v41011ReadOnlyPreview !== "boolean") {
      return NextResponse.json({ error: "Invalid preview request" }, { status: 400 });
    }
    if (body?.v41011ReadOnlyPreview === true) {
      if (Array.isArray(body) || Object.keys(body).some(
        (key) => !["missionRunId","v41011ReadOnlyPreview"].includes(key)
      )) {
        return NextResponse.json({ error: "Invalid preview request" }, { status: 400 });
      }
      try {
        const observation = await previewAuthenticatedCompletionV41011({
          admin, verifiedUserId: user.id, missionRunId,
        });
        // No V4 transactional proof on Supabase: NEVER confirm a shadow completion.
        return NextResponse.json({
          code: "V41011_SHADOW_COMPLETION_NOT_ATTESTED",
          v41011ReadOnlyPreview: observation,
        }, { status: 409, headers: { "Cache-Control": "no-store" } });
      } catch {
        return NextResponse.json({ error: "Preview unavailable" },
          { status: 404, headers: { "Cache-Control": "no-store" } });
      }
    }

    // ------------------------------------------------------
    // 3. Retrieve Mission run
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
      .eq(
        "id",
        missionRunId,
      )
      .eq(
        "user_id",
        user.id,
      )
      .single();

    if (
      missionRunError ||
      !missionRun
    ) {
      return NextResponse.json(
        {
          error:
            "Mission run not found",
        },
        {
          status: 404,
        },
      );
    }

    // ======================================================
    // 4. Mission already completed
    // ======================================================
    //
    // We still ensure:
    //
    // - XP
    // - Streak
    // - Knowledge Rating
    //
    // exist.
    //
    // This makes the endpoint repairable and idempotent.
    // ======================================================

    if (
      missionRun.status ===
      "completed"
    ) {
      // ----------------------------------------------------
      // XP
      // ----------------------------------------------------

      let xp;

      try {
        xp =
          await ensureMissionCompletionXp(
            admin,
            user.id,
            missionRun.id,
          );
      } catch (xpError) {
        console.error(
          "Unable to ensure Mission XP",
          xpError,
        );

        return NextResponse.json(
          {
            error:
              "Unable to award XP",
          },
          {
            status: 500,
          },
        );
      }

      // ----------------------------------------------------
      // Completion date
      // ----------------------------------------------------

      if (
        !missionRun.completed_at
      ) {
        return NextResponse.json(
          {
            error:
              "Completed Mission has no completion date",
          },
          {
            status: 500,
          },
        );
      }

      // ----------------------------------------------------
      // Streak
      // ----------------------------------------------------

      let streak;

      try {
        streak =
          await ensureMissionCompletionStreak({
            admin,

            userId:
              user.id,

            missionRunId:
              missionRun.id,

            completedAt:
              missionRun.completed_at,
          });
      } catch (streakError) {
        console.error(
          "Unable to ensure Mission streak",
          streakError,
        );

        return NextResponse.json(
          {
            error:
              "Unable to update streak",
          },
          {
            status: 500,
          },
        );
      }

      // ----------------------------------------------------
      // Knowledge Rating
      // ----------------------------------------------------

      let knowledgeRating;

      try {
        knowledgeRating =
          await rebuildKnowledgeRatingV0({
            admin,

            userId:
              user.id,

            sourceMissionRunId:
              missionRun.id,
          });
      } catch (ratingError) {
        console.error(
          "Unable to ensure Knowledge Rating",
          ratingError,
        );

        return NextResponse.json(
          {
            error:
              "Unable to update Knowledge Rating",
          },
          {
            status: 500,
          },
        );
      }

      // ----------------------------------------------------
      // Response
      // ----------------------------------------------------

      return NextResponse.json({
        missionRunId:
          missionRun.id,

        status:
          "completed",

        correctAnswers:
          missionRun.correct_answers,

        totalAnswers:
          missionRun.total_answers,

        completedAt:
          missionRun.completed_at,

        alreadyCompleted:
          true,

        xpAwarded:
          xp.xpAwarded,

        xpEventCreated:
          xp.xpEventCreated,

        totalXp:
          xp.totalXp,

        playerProgress:
          getPlayerLevelProgress(
            xp.totalXp,
          ),

        streak,

        knowledgeRating,
      });
    }

    // ------------------------------------------------------
    // Mission must still be active
    // ------------------------------------------------------

    if (
      missionRun.status !==
      "in_progress"
    ) {
      return NextResponse.json(
        {
          error:
            "Mission run cannot be completed",
        },
        {
          status: 409,
        },
      );
    }

    // ======================================================
    // 5. Retrieve required interactive Mission steps
    // ======================================================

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
      .neq(
        "role",
        "discovery",
      )
      .order(
        "position",
        {
          ascending: true,
        },
      );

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
        {
          status: 500,
        },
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
        {
          status: 409,
        },
      );
    }

    // ======================================================
    // 6. Retrieve attempts for this Mission run
    // ======================================================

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
      .eq(
        "user_id",
        user.id,
      )
      .not(
        "mission_step_id",
        "is",
        null,
      )
      .order(
        "created_at",
        {
          ascending: true,
        },
      );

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
        {
          status: 500,
        },
      );
    }

    // ======================================================
    // 7. Keep latest attempt for each Mission step
    // ======================================================

    const expectedStepIds =
      new Set(
        missionSteps.map(
          (step) =>
            step.id,
        ),
      );

    const latestAttemptByStep = latestAuthoritativeAttemptByStepV1(attempts, expectedStepIds);

    // ======================================================
    // 8. Verify Mission is actually complete
    // ======================================================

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
        {
          status: 409,
        },
      );
    }

    // ======================================================
    // 9. Calculate authoritative Mission result
    // ======================================================

    const totalAnswers =
      requiredSteps;

    const correctAnswers =
      missionSteps.reduce(
        (
          total,
          step,
        ) => {
          const attempt =
            latestAttemptByStep.get(
              step.id,
            );

          return (
            total +
            (
              attempt?.is_correct
                ? 1
                : 0
            )
          );
        },
        0,
      );

    const completedAt =
      new Date().toISOString();

    // ======================================================
    // 10. Persist Mission completion
    // ======================================================

    const {
      data: completedRun,
      error: completeError,
    } = await admin
      .from("mission_runs")
      .update({
        status:
          "completed",

        completed_at:
          completedAt,

        correct_answers:
          correctAnswers,

        total_answers:
          totalAnswers,
      })
      .eq(
        "id",
        missionRun.id,
      )
      .eq(
        "user_id",
        user.id,
      )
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
        {
          status: 500,
        },
      );
    }

    // ======================================================
    // 11. Award XP
    // ======================================================

    let xp;

    try {
      xp =
        await ensureMissionCompletionXp(
          admin,
          user.id,
          completedRun.id,
        );
    } catch (xpError) {
      console.error(
        "Mission completed but XP award failed",
        xpError,
      );

      // Mission already completed.
      //
      // A retry will enter section 4 and repair XP.

      return NextResponse.json(
        {
          error:
            "Mission completed but XP could not be awarded",
        },
        {
          status: 500,
        },
      );
    }

    // ------------------------------------------------------
    // Completion date required
    // ------------------------------------------------------

    if (
      !completedRun.completed_at
    ) {
      return NextResponse.json(
        {
          error:
            "Completed Mission has no completion date",
        },
        {
          status: 500,
        },
      );
    }

    // ======================================================
    // 12. Update Streak
    // ======================================================

    let streak;

    try {
      streak =
        await ensureMissionCompletionStreak({
          admin,

          userId:
            user.id,

          missionRunId:
            completedRun.id,

          completedAt:
            completedRun.completed_at,
        });
    } catch (streakError) {
      console.error(
        "Mission completed but streak update failed",
        streakError,
      );

      // Mission + XP are already saved.
      //
      // A retry enters section 4 and repairs Streak.

      return NextResponse.json(
        {
          error:
            "Mission completed but streak could not be updated",
        },
        {
          status: 500,
        },
      );
    }

    // ======================================================
    // 13. Update Knowledge Rating
    // ======================================================

    let knowledgeRating;

    try {
      knowledgeRating =
        await rebuildKnowledgeRatingV0({
          admin,

          userId:
            user.id,

          sourceMissionRunId:
            completedRun.id,
        });
    } catch (ratingError) {
      console.error(
        "Mission completed but Knowledge Rating update failed",
        ratingError,
      );

      // Mission + XP + Streak already exist.
      //
      // Retry enters section 4 and repairs Rating.

      return NextResponse.json(
        {
          error:
            "Mission completed but Knowledge Rating could not be updated",
        },
        {
          status: 500,
        },
      );
    }

    // ======================================================
    // 14. Authoritative response
    // ======================================================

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

      alreadyCompleted:
        false,

      xpAwarded:
        xp.xpAwarded,

      xpEventCreated:
        xp.xpEventCreated,

      totalXp:
        xp.totalXp,

      playerProgress:
        getPlayerLevelProgress(
          xp.totalXp,
        ),

      streak,

      knowledgeRating,
    });
  } catch (error) {
    console.error(
      "Mission complete API error",
      error,
    );

    return NextResponse.json(
      {
        error:
          "Internal server error",
      },
      {
        status: 500,
      },
    );
  }
}
