import { NextResponse } from "next/server";

import {
  rebuildKnowledgeRatingV0,
} from "@/lib/learning/knowledge-rating-service-v0";

import {
  rebuildKnowledgeStateV0,
  type LearningAttemptV0,
} from "@/lib/learning/mastery-v0";

import { mutationIdV1 } from "@/lib/learning/mutation-id-v1";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// =========================================================
// Helpers
// =========================================================

function normalizeAnswer(
  value: string,
) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      "",
    )
    .replace(
      /\s+/g,
      " ",
    );
}

function validateAnswer(
  interactionType: string,
  answerPayload:
    Record<string, unknown>,
  solutionPayload:
    Record<string, unknown>,
) {
  switch (
    interactionType
  ) {
    case "qcm": {
      return (
        typeof answerPayload.selected_option ===
          "string" &&
        typeof solutionPayload.correct_option_id ===
          "string" &&
        answerPayload.selected_option ===
          solutionPayload.correct_option_id
      );
    }

    case "true_false": {
      return (
        typeof answerPayload.value ===
          "boolean" &&
        typeof solutionPayload.value ===
          "boolean" &&
        answerPayload.value ===
          solutionPayload.value
      );
    }

    case "short_answer": {
      if (
        typeof answerPayload.value !==
          "string" ||
        !Array.isArray(
          solutionPayload.accepted_answers,
        )
      ) {
        return false;
      }

      const answer =
        normalizeAnswer(
          answerPayload.value,
        );

      return (
        solutionPayload.accepted_answers.some(
          (
            acceptedAnswer,
          ) =>
            typeof acceptedAnswer ===
              "string" &&
            normalizeAnswer(
              acceptedAnswer,
            ) === answer,
        )
      );
    }

    default:
      return false;
  }
}

// =========================================================
// POST /api/attempts
// =========================================================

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
    // 2. Parse request
    // ------------------------------------------------------

    const body =
      await request.json();

    const {
      interactionId,
      answerPayload,
      responseTimeMs = null,
      hintUsed = false,

      // Standalone interaction.
      attemptNumber = 1,

      // Mission context.
      missionRunId = null,
      missionStepId = null,

      // Diagnostic context.
      diagnosticRunId = null,
      diagnosticItemId = null,
    } = body;

    if (
      typeof interactionId !==
        "string" ||
      !answerPayload ||
      typeof answerPayload !==
        "object" ||
      Array.isArray(
        answerPayload,
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid request",
        },
        {
          status: 400,
        },
      );
    }

    if (
      responseTimeMs !==
        null &&
      (
        !Number.isInteger(
          responseTimeMs,
        ) ||
        responseTimeMs <
          0
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid response time",
        },
        {
          status: 400,
        },
      );
    }

    if (
      typeof hintUsed !==
      "boolean"
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid hint value",
        },
        {
          status: 400,
        },
      );
    }

    if (
      !Number.isInteger(
        attemptNumber,
      ) ||
      attemptNumber < 1
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid attempt number",
        },
        {
          status: 400,
        },
      );
    }

    // =====================================================
    // Game contexts
    // =====================================================

    const hasMissionRun =
      missionRunId !== null;

    const hasMissionStep =
      missionStepId !== null;

    const hasDiagnosticRun =
      diagnosticRunId !== null;

    const hasDiagnosticItem =
      diagnosticItemId !== null;

    // Mission pair must be complete.

    if (
      hasMissionRun !==
      hasMissionStep
    ) {
      return NextResponse.json(
        {
          error:
            "Mission run and mission step must be provided together",
        },
        {
          status: 400,
        },
      );
    }

    // Diagnostic pair must be complete.

    if (
      hasDiagnosticRun !==
      hasDiagnosticItem
    ) {
      return NextResponse.json(
        {
          error:
            "Diagnostic run and item must be provided together",
        },
        {
          status: 400,
        },
      );
    }

    // One gameplay context only.

    if (
      hasMissionRun &&
      hasDiagnosticRun
    ) {
      return NextResponse.json(
        {
          error:
            "Mission and Diagnostic contexts cannot be combined",
        },
        {
          status: 400,
        },
      );
    }

    if (
      hasMissionRun &&
      (
        typeof missionRunId !==
          "string" ||
        typeof missionStepId !==
          "string"
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid mission context",
        },
        {
          status: 400,
        },
      );
    }

    if (
      hasDiagnosticRun &&
      (
        typeof diagnosticRunId !==
          "string" ||
        typeof diagnosticItemId !==
          "string"
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Invalid Diagnostic context",
        },
        {
          status: 400,
        },
      );
    }

    // Diagnostic currently has no hints.

    if (
      hasDiagnosticRun &&
      hintUsed
    ) {
      return NextResponse.json(
        {
          error:
            "Hints are not available during Diagnostic",
        },
        {
          status: 400,
        },
      );
    }

    const admin =
      createAdminClient();

    // ------------------------------------------------------
    // 3. Retrieve Interaction
    // ------------------------------------------------------

    const {
      data: interaction,
      error: interactionError,
    } = await admin
      .from("interactions")
      .select(`
        id,
        knowledge_node_id,
        interaction_type,
        base_difficulty,
        validation_status
      `)
      .eq(
        "id",
        interactionId,
      )
      .single();

    if (
      interactionError ||
      !interaction ||
      interaction.validation_status !==
        "validated"
    ) {
      return NextResponse.json(
        {
          error:
            "Interaction not found",
        },
        {
          status: 404,
        },
      );
    }

    // =====================================================
    // 4. Resolve server-side context
    // =====================================================

    let resolvedMissionRunId:
      string | null =
      null;

    let resolvedMissionStepId:
      string | null =
      null;

    let resolvedDiagnosticRunId:
      string | null =
      null;

    let resolvedDiagnosticItemId:
      string | null =
      null;

    let resolvedAttemptNumber =
      attemptNumber;

    let diagnosticRun:
      {
        id: string;
        target_question_count:
          number;
      } | null =
      null;

    let existingContextAttempt:
      {
        id: string;
        is_correct: boolean;
        attempt_number: number;
      } | null =
      null;

    // =====================================================
    // 4A. Mission context
    // =====================================================

    if (
      typeof missionRunId ===
        "string" &&
      typeof missionStepId ===
        "string"
    ) {
      // ----------------------------------------------------
      // Run belongs to user
      // ----------------------------------------------------

      const {
        data: missionRun,
        error:
          missionRunError,
      } = await admin
        .from(
          "mission_runs",
        )
        .select(`
          id,
          mission_id,
          status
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

      if (
        missionRun.status !==
        "in_progress"
      ) {
        return NextResponse.json(
          {
            error:
              "Mission run is not in progress",
          },
          {
            status: 409,
          },
        );
      }

      // ----------------------------------------------------
      // Step belongs to Mission
      // ----------------------------------------------------

      const {
        data: missionStep,
        error:
          missionStepError,
      } = await admin
        .from(
          "mission_steps",
        )
        .select(`
          id,
          mission_id,
          role,
          interaction_id
        `)
        .eq(
          "id",
          missionStepId,
        )
        .eq(
          "mission_id",
          missionRun.mission_id,
        )
        .single();

      if (
        missionStepError ||
        !missionStep
      ) {
        return NextResponse.json(
          {
            error:
              "Mission step not found",
          },
          {
            status: 404,
          },
        );
      }

      if (
        missionStep.role ===
        "discovery"
      ) {
        return NextResponse.json(
          {
            error:
              "Discovery step cannot receive an answer",
          },
          {
            status: 409,
          },
        );
      }

      if (
        missionStep.interaction_id !==
        interaction.id
      ) {
        return NextResponse.json(
          {
            error:
              "Interaction does not belong to this mission step",
          },
          {
            status: 409,
          },
        );
      }

      // ----------------------------------------------------
      // A scored step is canonical across tabs/retries, like a Diagnostic item.
      // Preserve legacy rows; new writes share one primary key per run/step.
      const { data: previousAttempt, error: previousAttemptsError } = await admin
        .from("attempts")
        .select("id, is_correct, attempt_number")
        .eq("mission_run_id", missionRun.id)
        .eq("mission_step_id", missionStep.id)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (previousAttemptsError) throw previousAttemptsError;
      existingContextAttempt = previousAttempt;
      resolvedAttemptNumber = previousAttempt?.attempt_number ?? 1;

      resolvedMissionRunId =
        missionRun.id;

      resolvedMissionStepId =
        missionStep.id;
    }

    // =====================================================
    // 4B. Diagnostic context
    // =====================================================

    if (
      typeof diagnosticRunId ===
        "string" &&
      typeof diagnosticItemId ===
        "string"
    ) {
      const {
        data: run,
        error: runError,
      } = await admin
        .from(
          "diagnostic_runs",
        )
        .select(`
          id,
          status,
          target_question_count
        `)
        .eq(
          "id",
          diagnosticRunId,
        )
        .eq(
          "user_id",
          user.id,
        )
        .single();

      if (
        runError ||
        !run
      ) {
        return NextResponse.json(
          {
            error:
              "Diagnostic run not found",
          },
          {
            status: 404,
          },
        );
      }

      if (
        run.status !==
        "in_progress"
      ) {
        return NextResponse.json(
          {
            error:
              "Diagnostic is not in progress",
          },
          {
            status: 409,
          },
        );
      }

      const {
        data:
          diagnosticItem,
        error:
          diagnosticItemError,
      } = await admin
        .from(
          "diagnostic_items",
        )
        .select(`
          id,
          diagnostic_run_id,
          interaction_id,
          position,
          status
        `)
        .eq(
          "id",
          diagnosticItemId,
        )
        .eq(
          "diagnostic_run_id",
          run.id,
        )
        .single();

      if (
        diagnosticItemError ||
        !diagnosticItem
      ) {
        return NextResponse.json(
          {
            error:
              "Diagnostic item not found",
          },
          {
            status: 404,
          },
        );
      }

      if (
        diagnosticItem.interaction_id !==
        interaction.id
      ) {
        return NextResponse.json(
          {
            error:
              "Interaction does not belong to this Diagnostic item",
          },
          {
            status: 409,
          },
        );
      }

      if (
        diagnosticItem.status ===
        "skipped"
      ) {
        return NextResponse.json(
          {
            error:
              "Diagnostic item was skipped",
          },
          {
            status: 409,
          },
        );
      }

      // ----------------------------------------------------
      // Diagnostic = exactly one authoritative attempt/item.
      //
      // If an attempt already exists because the browser
      // retried after a partial network failure,
      // the original answer wins.
      // ----------------------------------------------------

      const {
        data:
          previousAttempt,
        error:
          previousAttemptError,
      } = await admin
        .from("attempts")
        .select(`
          id,
          is_correct,
          attempt_number
        `)
        .eq(
          "user_id",
          user.id,
        )
        .eq(
          "diagnostic_item_id",
          diagnosticItem.id,
        )
        .maybeSingle();

      if (
        previousAttemptError
      ) {
        throw previousAttemptError;
      }

      existingContextAttempt =
        previousAttempt;

      if (
        diagnosticItem.status ===
          "answered" &&
        !existingContextAttempt
      ) {
        return NextResponse.json(
          {
            error:
              "Diagnostic item is already marked answered",
          },
          {
            status: 409,
          },
        );
      }

      diagnosticRun = {
        id:
          run.id,

        target_question_count:
          run.target_question_count,
      };

      resolvedDiagnosticRunId =
        run.id;

      resolvedDiagnosticItemId =
        diagnosticItem.id;

      // Never trust browser attemptNumber here.
      resolvedAttemptNumber =
        1;
    }

    // ------------------------------------------------------
    // 5. Retrieve PRIVATE solution
    // ------------------------------------------------------

    const {
      data: solution,
      error: solutionError,
    } = await admin
      .from(
        "interaction_solutions",
      )
      .select(`
        solution_payload,
        explanation
      `)
      .eq(
        "interaction_id",
        interaction.id,
      )
      .single();

    if (
      solutionError ||
      !solution
    ) {
      console.error(
        "Missing interaction solution",
        solutionError,
      );

      return NextResponse.json(
        {
          error:
            "Unable to validate answer",
        },
        {
          status: 500,
        },
      );
    }

    // ------------------------------------------------------
    // 6. Correct answer server-side
    // ------------------------------------------------------

    const submittedIsCorrect =
      validateAnswer(
        interaction.interaction_type,
        answerPayload,
        solution.solution_payload as Record<
          string,
          unknown
        >,
      );

    let isCorrect =
      submittedIsCorrect;

    // In an idempotent Mission or Diagnostic retry,
    // the first authoritative answer wins.

    if (
      existingContextAttempt
    ) {
      isCorrect =
        existingContextAttempt.is_correct;

      resolvedAttemptNumber =
        existingContextAttempt.attempt_number;
    }

    // =====================================================
    // 7. Store immutable attempt
    // =====================================================

    let attempt:
      {
        id: string;
      };

    let attemptCreated =
      true;

    if (
      existingContextAttempt
    ) {
      attempt = {
        id:
          existingContextAttempt.id,
      };

      attemptCreated =
        false;
    } else {
      const {
        data:
          createdAttempt,
        error:
          attemptError,
      } = await admin
        .from("attempts")
        .insert({
          ...(resolvedMissionRunId && resolvedMissionStepId ? {
            id: mutationIdV1("mission-answer", user.id, resolvedMissionRunId, resolvedMissionStepId),
          } : {}),
          user_id:
            user.id,

          interaction_id:
            interaction.id,

          knowledge_node_id:
            interaction.knowledge_node_id,

          interaction_type:
            interaction.interaction_type,

          interaction_difficulty:
            interaction.base_difficulty,

          answer_payload:
            answerPayload,

          is_correct:
            isCorrect,

          hint_used:
            hintUsed,

          attempt_number:
            resolvedAttemptNumber,

          response_time_ms:
            responseTimeMs,

          mission_run_id:
            resolvedMissionRunId,

          mission_step_id:
            resolvedMissionStepId,

          diagnostic_run_id:
            resolvedDiagnosticRunId,

          diagnostic_item_id:
            resolvedDiagnosticItemId,
        })
        .select(
          "id",
        )
        .single();

      if (
        attemptError ||
        !createdAttempt
      ) {
        // The Diagnostic item constraint or Mission attempt primary key
        // may have won in another concurrent request. The first answer wins.

        if (
          attemptError?.code ===
            "23505" &&
          (resolvedDiagnosticItemId || (resolvedMissionRunId && resolvedMissionStepId))
        ) {
          let racedAttemptQuery = admin.from("attempts")
            .select("id, is_correct, attempt_number")
            .eq("user_id", user.id);
          racedAttemptQuery = resolvedDiagnosticItemId
            ? racedAttemptQuery.eq("diagnostic_item_id", resolvedDiagnosticItemId)
            : racedAttemptQuery.eq("mission_run_id", resolvedMissionRunId!)
              .eq("mission_step_id", resolvedMissionStepId!);
          const {
            data:
              racedAttempt,
            error:
              racedAttemptError,
          } = await racedAttemptQuery.single();

          if (
            racedAttemptError ||
            !racedAttempt
          ) {
            throw (
              racedAttemptError ??
              attemptError
            );
          }

          attempt = {
            id:
              racedAttempt.id,
          };

          isCorrect =
            racedAttempt.is_correct;

          resolvedAttemptNumber =
            racedAttempt.attempt_number;

          attemptCreated =
            false;
        } else {
          console.error(
            "Unable to save attempt",
            attemptError,
          );

          return NextResponse.json(
            {
              error:
                "Unable to save attempt",
            },
            {
              status: 500,
            },
          );
        }
      } else {
        attempt =
          createdAttempt;
      }
    }

    // =====================================================
    // 8. Rebuild Mastery + Confidence
    // =====================================================
    //
    // attempts = source of truth
    // user_knowledge_states = derived cache
    // =====================================================

    const {
      data: attemptHistory,
      error: historyError,
    } = await admin
      .from("attempts")
      .select(`
        interaction_id,
        interaction_type,
        interaction_difficulty,
        is_correct,
        hint_used,
        attempt_number,
        created_at
      `)
      .eq(
        "user_id",
        user.id,
      )
      .eq(
        "knowledge_node_id",
        interaction.knowledge_node_id,
      )
      .order(
        "created_at",
        {
          ascending:
            true,
        },
      );

    let learningState:
      ReturnType<
        typeof rebuildKnowledgeStateV0
      > =
      null;

    if (historyError) {
      console.error(
        "Unable to rebuild learning state",
        historyError,
      );
    } else {
      const history:
        LearningAttemptV0[] =
        (
          attemptHistory ??
          []
        ).map(
          (
            item,
          ) => ({
            interactionId:
              item.interaction_id,

            interactionType:
              item.interaction_type,

            interactionDifficulty:
              Number(
                item.interaction_difficulty,
              ),

            isCorrect:
              item.is_correct,

            hintUsed:
              item.hint_used,

            attemptNumber:
              item.attempt_number,

            createdAt:
              item.created_at,
          }),
        );

      const rebuiltState =
        rebuildKnowledgeStateV0(
          history,
        );

      if (rebuiltState) {
        const {
          error:
            stateError,
        } = await admin
          .from(
            "user_knowledge_states",
          )
          .upsert(
            {
              user_id:
                user.id,

              knowledge_node_id:
                interaction.knowledge_node_id,

              mastery:
                rebuiltState.mastery,

              confidence:
                rebuiltState.confidence,

              current_state:
                rebuiltState.currentState,

              first_seen_at:
                rebuiltState.firstSeenAt,

              last_seen_at:
                rebuiltState.lastSeenAt,

              last_success_at:
                rebuiltState.lastSuccessAt,

              successful_reviews:
                rebuiltState.successfulReviews,

              failed_reviews:
                rebuiltState.failedReviews,

              next_review_at:
                rebuiltState.nextReviewAt,

              model_version:
                "v0",
            },
            {
              onConflict:
                "user_id,knowledge_node_id",
            },
          );

        if (
          stateError
        ) {
          console.error(
            "Unable to save learning state",
            stateError,
          );
        } else {
          learningState =
            rebuiltState;
        }
      }
    }

    // =====================================================
    // 9. Diagnostic lifecycle
    // =====================================================

    let diagnosticProgress:
      {
        answeredCount: number;
        targetQuestionCount:
          number;
        completed: boolean;
        completedAt:
          string | null;
      } | null =
      null;

    if (
      resolvedDiagnosticRunId &&
      resolvedDiagnosticItemId &&
      diagnosticRun
    ) {
      const answeredAt =
        new Date().toISOString();

      // Attempt is already authoritative.
      // Now mark the item as answered.

      const {
        error:
          itemUpdateError,
      } = await admin
        .from(
          "diagnostic_items",
        )
        .update({
          status:
            "answered",

          answered_at:
            answeredAt,
        })
        .eq(
          "id",
          resolvedDiagnosticItemId,
        )
        .eq(
          "diagnostic_run_id",
          resolvedDiagnosticRunId,
        );

      if (
        itemUpdateError
      ) {
        console.error(
          "Diagnostic attempt saved but item update failed",
          itemUpdateError,
        );

        return NextResponse.json(
          {
            error:
              "Diagnostic answer saved but progress could not be updated",
          },
          {
            status: 500,
          },
        );
      }

      // ----------------------------------------------------
      // Count authoritative answered items
      // ----------------------------------------------------

      const {
        count:
          answeredCount,
        error:
          answeredCountError,
      } = await admin
        .from(
          "diagnostic_items",
        )
        .select(
          "id",
          {
            count:
              "exact",
            head:
              true,
          },
        )
        .eq(
          "diagnostic_run_id",
          resolvedDiagnosticRunId,
        )
        .eq(
          "status",
          "answered",
        );

      if (
        answeredCountError
      ) {
        throw (
          answeredCountError
        );
      }

      const resolvedAnsweredCount =
        answeredCount ??
        0;

      const completed =
        resolvedAnsweredCount >=
        diagnosticRun.target_question_count;

      let completedAt:
        string | null =
        null;

      // ----------------------------------------------------
      // 18 / 18 -> complete Diagnostic
      // ----------------------------------------------------

      if (completed) {
  // ----------------------------------------------------
  // Rebuild Knowledge Rating BEFORE marking
  // Diagnostic completed.
  //
  // Important:
  // if Rating fails, the Diagnostic remains in_progress.
  // A retry can safely repair it.
  // ----------------------------------------------------

  try {
    await rebuildKnowledgeRatingV0({
      admin,

      userId:
        user.id,

      sourceDiagnosticRunId:
        resolvedDiagnosticRunId,
    });
  } catch (ratingError) {
    console.error(
      "Diagnostic completed but Knowledge Rating update failed",
      ratingError,
    );

    return NextResponse.json(
      {
        error:
          "Diagnostic answers saved but Knowledge Rating could not be updated",
      },
      {
        status: 500,
      },
    );
  }

  completedAt =
    new Date().toISOString();

  const {
    error:
      runCompleteError,
  } = await admin
    .from(
      "diagnostic_runs",
    )
    .update({
      status:
        "completed",

      completed_at:
        completedAt,
    })
    .eq(
      "id",
      resolvedDiagnosticRunId,
    )
    .eq(
      "user_id",
      user.id,
    )
    .eq(
      "status",
      "in_progress",
    );

  if (
    runCompleteError
  ) {
    throw (
      runCompleteError
    );
  }
}

      diagnosticProgress = {
        answeredCount:
          resolvedAnsweredCount,

        targetQuestionCount:
          diagnosticRun.target_question_count,

        completed,

        completedAt,
      };
    }

    // ------------------------------------------------------
    // 10. Response
    // ------------------------------------------------------

    return NextResponse.json({
      attemptId:
        attempt.id,

      attemptCreated,

      isCorrect,

      explanation:
        solution.explanation,

      attemptNumber:
        resolvedAttemptNumber,

      // Mission context

      missionRunId:
        resolvedMissionRunId,

      missionStepId:
        resolvedMissionStepId,

      // Diagnostic context

      diagnosticRunId:
        resolvedDiagnosticRunId,

      diagnosticItemId:
        resolvedDiagnosticItemId,

      diagnosticProgress,

      learningState:
        learningState
          ? {
              mastery:
                learningState.mastery,

              confidence:
                learningState.confidence,

              state:
                learningState.currentState,

              nextReviewAt:
                learningState.nextReviewAt,
            }
          : null,
    });
  } catch (error) {
    console.error(
      "Attempt API error",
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