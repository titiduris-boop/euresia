import { ensureExpressSessionLeaguePointsV1 } from "@/lib/gamification/weekly-league-v1";
import { buildExpressMissionSummaries } from "@/lib/learning/express-session-presentation";
import { contentVersioningEnabledV2 } from "@/lib/learning/content-version-v2";
import { getExpressSessionRewards } from "@/lib/gamification/express-session-rewards-v1";
import { orderedExpressGameplayAnswersV2, summarizeExpressGameplayV2 } from "@/lib/gamification/mission-gameplay-v2";

import {
  NextResponse,
} from "next/server";

import {
  createAdminClient,
} from "@/lib/supabase/admin";

import {
  createClient,
} from "@/lib/supabase/server";

export async function POST(
  request: Request,
) {
  try {
    // ======================================================
    // 1. Authentication
    // ======================================================

    const supabase =
      await createClient();

    const {
      data: {
        user,
      },
      error:
        userError,
    } =
      await supabase
        .auth
        .getUser();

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

    // ======================================================
    // 2. Payload
    // ======================================================

    const body =
      await request.json();

    const {
      sessionId,
    } = body;

    if (
      typeof sessionId !==
      "string"
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid session id",
        },
        {
          status: 400,
        },
      );
    }

    const admin =
      createAdminClient();

    // ======================================================
    // 3. Load Session
    // ======================================================

    const {
      data: session,
      error:
        sessionError,
    } =
      await admin
        .from(
          "learning_sessions",
        )
        .select(
          `
            id,
            user_id,
            session_type,
            status,
            engine_version,
            content_release_id,
            started_at,
            completed_at
          `,
        )
        .eq(
          "id",
          sessionId,
        )
        .eq(
          "user_id",
          user.id,
        )
        .eq(
          "session_type",
          "express",
        )
        .single();

    if (
      sessionError ||
      !session
    ) {
      return NextResponse.json(
        {
          error:
            "Express session not found",
        },
        {
          status: 404,
        },
      );
    }

    if (
      session.engine_version !==
      "v1"
    ) {
      return NextResponse.json(
        {
          error:
            "Session is not a V1 Express session",
        },
        {
          status: 409,
        },
      );
    }

    // ======================================================
    // 4. Load ordered slots
    // ======================================================

    const [
      { data: slots, error: slotsError },
      { data: runs, error: runsError },
    ] = await Promise.all([
      admin
        .from(
          "session_slots",
        )
        .select(
          `
            id,
            position,
            intention,
            mission_id,
            status,
            priority_score,
            selection_reason,
            candidate_count,
            target_difficulty
          `,
        )
        .eq(
          "learning_session_id",
          session.id,
        )
        .order(
          "position",
          {
            ascending: true,
          },
        ),
      admin
        .from(
          "mission_runs",
        )
        .select(
          `
            id,
            mission_id,
            session_slot_id,
            status,
            started_at,
            completed_at,
            correct_answers,
            total_answers
          `,
        )
        .eq(
          "user_id",
          user.id,
        )
        .eq(
          "learning_session_id",
          session.id,
        ),
    ]);
    if (
      slotsError ||
      !slots
    ) {
      throw (
        slotsError ??
        new Error(
          "Unable to load session slots",
        )
      );
    }

    if (
      slots.length === 0
    ) {
      return NextResponse.json(
        {
          error:
            "Express session has no slots",
        },
        {
          status: 409,
        },
      );
    }

    if (runsError) throw runsError;

    const sessionRuns =
      runs ?? [];

    const runBySlotId =
      new Map(
        sessionRuns
          .filter(
            (
              run,
            ) =>
              typeof run
                .session_slot_id ===
              "string",
          )
          .map(
            (
              run,
            ) => [
              run.session_slot_id,
              run,
            ],
          ),
      );

    // ======================================================
    // 6. Reconcile authoritative slot states from Mission runs
    //
    // Raw Mission runs are the facts.
    // Slot status is orchestration state.
    // ======================================================

    for (
      const slot of slots
    ) {
      const run =
        runBySlotId.get(
          slot.id,
        );

      let desiredStatus:
        | "pending"
        | "in_progress"
        | "completed" =
        "pending";

      if (
        run?.status ===
        "completed"
      ) {
        desiredStatus =
          "completed";
      } else if (
        run?.status ===
        "in_progress"
      ) {
        desiredStatus =
          "in_progress";
      }

      if (
        slot.status !==
        desiredStatus
      ) {
        const update: {
          status:
            | "pending"
            | "in_progress"
            | "completed";

          started_at?: string;
          completed_at?: string;
        } = {
          status:
            desiredStatus,
        };

        if (
          desiredStatus ===
            "in_progress" &&
          run?.started_at
        ) {
          update.started_at =
            run.started_at;
        }

        if (
          desiredStatus ===
            "completed" &&
          run?.completed_at
        ) {
          update.completed_at =
            run.completed_at;
        }

        const {
          error:
            reconcileError,
        } =
          await admin
            .from(
              "session_slots",
            )
            .update(
              update,
            )
            .eq(
              "id",
              slot.id,
            )
            .eq(
              "learning_session_id",
              session.id,
            );

        if (
          reconcileError
        ) {
          throw reconcileError;
        }

        slot.status =
          desiredStatus;
      }
    }

    // ======================================================
    // 7. Session complete?
    // ======================================================

    const allCompleted =
      slots.every(
        (slot) =>
          slot.status ===
          "completed",
      );

    if (
      allCompleted
    ) {
      const completedAt =
        session.completed_at ??
        new Date()
          .toISOString();

      if (
        session.status !==
        "completed"
      ) {
        const {
          error:
            completeSessionError,
        } =
          await admin
            .from(
              "learning_sessions",
            )
            .update({
              status:
                "completed",

              completed_at:
                completedAt,
            })
            .eq(
              "id",
              session.id,
            )
            .eq(
              "user_id",
              user.id,
            );

        if (
          completeSessionError
        ) {
          throw completeSessionError;
        }
      }

      // Isolated reward hook: completion is already authoritative in the database.
      // Repeated /next repairs an interrupted attribution without rewriting facts.
      const leaguePointsAwarded = await ensureExpressSessionLeaguePointsV1({
        admin, userId: user.id, sessionId: session.id,
      });

      const totalCorrect =
        sessionRuns.reduce(
          (
            total,
            run,
          ) =>
            total +
            Number(
              run.correct_answers ??
              0,
            ),
          0,
        );

      const totalAnswers =
        sessionRuns.reduce(
          (
            total,
            run,
          ) =>
            total +
            Number(
              run.total_answers ??
              0,
            ),
          0,
        );

      // Reconstruct gameplay only from this authenticated user's runs in this session.
      // Slot and step positions define the sequence; attempt timestamps only resolve legacy duplicates per step.
      const sessionRunIds = sessionRuns.map(run => run.id);
      const missionIds = [...new Set(slots.map(slot => slot.mission_id))];
      const [{ data: gameplaySteps, error: gameplayStepsError }, { data: gameplayAttempts, error: gameplayAttemptsError }] = await Promise.all([
        admin.from("mission_steps").select("id, mission_id, position, role").in("mission_id", missionIds).order("position", { ascending: true }),
        admin.from("attempts").select("id, user_id, mission_run_id, mission_step_id, is_correct, created_at")
          .eq("user_id", user.id).in("mission_run_id", sessionRunIds)
          .not("mission_step_id", "is", null).order("created_at", { ascending: true }).order("id", { ascending: true }),
      ]);
      if (gameplayStepsError) throw gameplayStepsError;
      if (gameplayAttemptsError) throw gameplayAttemptsError;
      const gameplayAnswers = orderedExpressGameplayAnswersV2({ userId: user.id, sessionId: session.id, slots,
        runs: sessionRuns.map(run => ({ ...run, user_id: user.id, learning_session_id: session.id })), steps: gameplaySteps ?? [], attempts: gameplayAttempts ?? [] });
      const gameplay = summarizeExpressGameplayV2(gameplayAnswers);

      const { data: workedMissions, error: workedMissionsError } = await admin
        .from("missions")
        .select("id, title")
        .in("id", slots.map((slot) => slot.mission_id));

      if (workedMissionsError) throw workedMissionsError;

      const missions = buildExpressMissionSummaries(
        slots,
        workedMissions ?? [],
        sessionRuns,
      );

      const rewards = await getExpressSessionRewards({
        admin,
        userId: user.id,
        missionRunIds: sessionRuns.map((run) => run.id),
      });

      return NextResponse.json({
        ...rewards,
        leaguePointsAwarded,
        sessionId:
          session.id,

        sessionStatus:
          "completed",

        engineVersion:
          session.engine_version,

        completed:
          true,

        completedAt,

        completedSlots:
          slots.length,

        totalSlots:
          slots.length,

        missions,

        correctAnswers:
          totalCorrect,

        totalAnswers,

        gameplay,

        currentSlot:
          null,
      });
    }

    // ======================================================
    // 8. Determine CURRENT slot
    //
    // Strict rule:
    //
    // first in_progress
    // otherwise first pending
    //
    // A later Mission can never jump ahead.
    // ======================================================

    const inProgressSlot =
      slots.find(
        (slot) =>
          slot.status ===
          "in_progress",
      );

    const currentSlot =
      inProgressSlot ??
      slots.find(
        (slot) =>
          slot.status ===
          "pending",
      );

    if (
      !currentSlot
    ) {
      throw new Error(
        "Unable to resolve current Express slot",
      );
    }

    // ======================================================
    // 9. Prevent corrupted sequencing
    // ======================================================

    const earlierSlots =
      slots.filter(
        (slot) =>
          slot.position <
          currentSlot.position,
      );

    const incompleteEarlier =
      earlierSlots.filter(
        (slot) =>
          slot.status !==
          "completed",
      );

    if (
      incompleteEarlier.length >
      0
    ) {
      return NextResponse.json(
        {
          error:
            "Express session order is inconsistent",

          blockedByPositions:
            incompleteEarlier.map(
              (slot) =>
                slot.position,
            ),
        },
        {
          status: 409,
        },
      );
    }

    // ======================================================
    // 10. Existing run?
    // ======================================================

    let missionRun =
      runBySlotId.get(
        currentSlot.id,
      );

    let resumed =
      Boolean(
        missionRun,
      );

    // ======================================================
    // 11. Start run if needed
    // ======================================================

    if (
      !missionRun
    ) {
      const {
        data: createdRun,
        error:
          createRunError,
      } =
        await admin
          .from(
            "mission_runs",
          )
          .insert({
            // V2 activation rejects the default protocol 1 before a run is created.
            // Mirror /api/mission-runs/start: this server-created run uses V2.
            ...(contentVersioningEnabledV2() ? { content_client_protocol: 2 } : {}),
            ...(process.env.CONTENT_CATALOG_V3==='1'?{selection_release_expected_v3:session.content_release_id}:{}),
            user_id:
              user.id,

            mission_id:
              currentSlot
                .mission_id,

            status:
              "in_progress",

            learning_session_id:
              session.id,

            session_slot_id:
              currentSlot.id,
          })
          .select(
            `
              id,
              mission_id,
              session_slot_id,
              status,
              started_at,
              completed_at,
              correct_answers,
              total_answers
            `,
          )
          .single();

      if (
        createRunError?.code ===
        "23505"
      ) {
        // ----------------------------------------------
        // Concurrent start recovery
        // ----------------------------------------------

        const {
          data: racedRun,
          error:
            racedRunError,
        } =
          await admin
            .from(
              "mission_runs",
            )
            .select(
              `
                id,
                mission_id,
                session_slot_id,
                status,
                started_at,
                completed_at,
                correct_answers,
                total_answers
              `,
            )
            .eq(
              "user_id",
              user.id,
            )
            .eq(
              "session_slot_id",
              currentSlot.id,
            )
            .maybeSingle();

        if (
          racedRunError ||
          !racedRun
        ) {
          throw (
            racedRunError ??
            new Error(
              "Unable to recover concurrent Mission run",
            )
          );
        }

        missionRun =
          racedRun;

        resumed =
          true;
      } else if (
        createRunError ||
        !createdRun
      ) {
        throw (
          createRunError ??
          new Error(
            "Unable to create Mission run",
          )
        );
      } else {
        missionRun =
          createdRun;

        resumed =
          false;
      }
    }

    // ======================================================
    // 12. Ensure slot + session are marked in progress
    // ======================================================

    if (
      currentSlot.status !==
      "in_progress"
    ) {
      const {
        error:
          slotStartError,
      } =
        await admin
          .from(
            "session_slots",
          )
          .update({
            status:
              "in_progress",

            started_at:
              missionRun
                .started_at ??
              new Date()
                .toISOString(),
          })
          .eq(
            "id",
            currentSlot.id,
          )
          .eq(
            "learning_session_id",
            session.id,
          );

      if (
        slotStartError
      ) {
        throw slotStartError;
      }

      currentSlot.status =
        "in_progress";
    }

    if (
      session.status ===
      "planned"
    ) {
      const {
        error:
          sessionStartError,
      } =
        await admin
          .from(
            "learning_sessions",
          )
          .update({
            status:
              "in_progress",

            started_at:
              session.started_at ??
              missionRun
                .started_at ??
              new Date()
                .toISOString(),
          })
          .eq(
            "id",
            session.id,
          )
          .eq(
            "user_id",
            user.id,
          );

      if (
        sessionStartError
      ) {
        throw sessionStartError;
      }
    }

    // ======================================================
    // 13. Mission metadata
    // ======================================================

    const {
      data: mission,
      error:
        missionError,
    } =
      await admin
        .from(
          "missions",
        )
        .select(
          `
            id,
            slug,
            title,
            description,
            estimated_duration_seconds
          `,
        )
        .eq(
          "id",
          currentSlot
            .mission_id,
        )
        .eq(
          "validation_status",
          "validated",
        )
        .single();

    if (
      missionError ||
      !mission
    ) {
      throw (
        missionError ??
        new Error(
          "Current Mission not found",
        )
      );
    }

    // ======================================================
    // 14. Response
    // ======================================================

    const completedSlots =
      slots.filter(
        (slot) =>
          slot.status ===
          "completed",
      ).length;

    return NextResponse.json({
      sessionId:
        session.id,

      sessionStatus:
        "in_progress",

      engineVersion:
        session.engine_version,

      completed:
        false,

      completedSlots,

      totalSlots:
        slots.length,

      currentSlot: {
        id:
          currentSlot.id,

        position:
          currentSlot.position,

        intention:
          currentSlot.intention,

        status:
          "in_progress",

        priorityScore:
          currentSlot
            .priority_score ===
          null
            ? null
            : Number(
                currentSlot
                  .priority_score,
              ),

        selectionReason:
          currentSlot
            .selection_reason,

        candidateCount:
          currentSlot
            .candidate_count,

        targetDifficulty:
          currentSlot
            .target_difficulty ===
          null
            ? null
            : Number(
                currentSlot
                  .target_difficulty,
              ),
      },

      mission: {
        id:
          mission.id,

        slug:
          mission.slug,

        title:
          mission.title,

        description:
          mission.description,

        estimatedDurationSeconds:
          Number(
            mission
              .estimated_duration_seconds,
          ),
      },

      missionRun: {
        id:
          missionRun.id,

        status:
          missionRun.status,

        startedAt:
          missionRun.started_at,

        resumed,
      },
    });
  } catch (
    error
  ) {
    console.error(
      "Express V1 lifecycle error",
      error,
    );

    return NextResponse.json(
      {
        error:
          "Unable to advance Express session",
      },
      {
        status: 500,
      },
    );
  }
}
