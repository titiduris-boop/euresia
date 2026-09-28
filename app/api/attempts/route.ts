import { NextResponse } from "next/server";

import {
  rebuildKnowledgeStateV0,
  type LearningAttemptV0,
} from "@/lib/learning/mastery-v0";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function normalizeAnswer(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

function validateAnswer(
  interactionType: string,
  answerPayload: Record<string, unknown>,
  solutionPayload: Record<string, unknown>,
) {
  switch (interactionType) {
    case "qcm": {
      return (
        typeof answerPayload.selected_option === "string" &&
        typeof solutionPayload.correct_option_id === "string" &&
        answerPayload.selected_option === solutionPayload.correct_option_id
      );
    }

    case "true_false": {
      return (
        typeof answerPayload.value === "boolean" &&
        typeof solutionPayload.value === "boolean" &&
        answerPayload.value === solutionPayload.value
      );
    }

    case "short_answer": {
      if (
        typeof answerPayload.value !== "string" ||
        !Array.isArray(solutionPayload.accepted_answers)
      ) {
        return false;
      }

      const answer = normalizeAnswer(answerPayload.value);

      return solutionPayload.accepted_answers.some(
        (acceptedAnswer) =>
          typeof acceptedAnswer === "string" &&
          normalizeAnswer(acceptedAnswer) === answer,
      );
    }

    default:
      return false;
  }
}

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
    // 2. Parse request
    // ------------------------------------------------------

    const body = await request.json();

    const {
      interactionId,
      answerPayload,
      responseTimeMs = null,
      hintUsed = false,

      // Standalone interactions may still supply this.
      attemptNumber = 1,

      // Mission context.
      missionRunId = null,
      missionStepId = null,
    } = body;

    if (
      typeof interactionId !== "string" ||
      !answerPayload ||
      typeof answerPayload !== "object" ||
      Array.isArray(answerPayload)
    ) {
      return NextResponse.json(
        { error: "Invalid request" },
        { status: 400 },
      );
    }

    if (
      responseTimeMs !== null &&
      (!Number.isInteger(responseTimeMs) || responseTimeMs < 0)
    ) {
      return NextResponse.json(
        { error: "Invalid response time" },
        { status: 400 },
      );
    }

    if (
      typeof hintUsed !== "boolean"
    ) {
      return NextResponse.json(
        { error: "Invalid hint value" },
        { status: 400 },
      );
    }

    if (
      !Number.isInteger(attemptNumber) ||
      attemptNumber < 1
    ) {
      return NextResponse.json(
        { error: "Invalid attempt number" },
        { status: 400 },
      );
    }

    // Mission context must either be completely absent
    // or contain both IDs.
    const hasMissionRun =
      missionRunId !== null;

    const hasMissionStep =
      missionStepId !== null;

    if (hasMissionRun !== hasMissionStep) {
      return NextResponse.json(
        {
          error:
            "Mission run and mission step must be provided together",
        },
        { status: 400 },
      );
    }

    if (
      hasMissionRun &&
      (
        typeof missionRunId !== "string" ||
        typeof missionStepId !== "string"
      )
    ) {
      return NextResponse.json(
        { error: "Invalid mission context" },
        { status: 400 },
      );
    }

    const admin = createAdminClient();

    // ------------------------------------------------------
    // 3. Retrieve interaction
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
      .eq("id", interactionId)
      .single();

    if (
      interactionError ||
      !interaction ||
      interaction.validation_status !== "validated"
    ) {
      return NextResponse.json(
        { error: "Interaction not found" },
        { status: 404 },
      );
    }

    // ------------------------------------------------------
    // 4. Validate mission context server-side
    // ------------------------------------------------------

    let resolvedMissionRunId: string | null = null;
    let resolvedMissionStepId: string | null = null;

    // We do not trust attemptNumber from the browser
    // when playing inside a Mission.
    let resolvedAttemptNumber =
      attemptNumber;

    if (
      typeof missionRunId === "string" &&
      typeof missionStepId === "string"
    ) {
      // ----------------------------------------------------
      // 4A. Run must belong to current user
      // ----------------------------------------------------

      const {
        data: missionRun,
        error: missionRunError,
      } = await admin
        .from("mission_runs")
        .select(`
          id,
          mission_id,
          status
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

      if (
        missionRun.status !==
        "in_progress"
      ) {
        return NextResponse.json(
          {
            error:
              "Mission run is not in progress",
          },
          { status: 409 },
        );
      }

      // ----------------------------------------------------
      // 4B. Step must belong to same Mission
      // ----------------------------------------------------

      const {
        data: missionStep,
        error: missionStepError,
      } = await admin
        .from("mission_steps")
        .select(`
          id,
          mission_id,
          role,
          interaction_id
        `)
        .eq("id", missionStepId)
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
          { error: "Mission step not found" },
          { status: 404 },
        );
      }

      // A discovery step must never generate an attempt.
      if (
        missionStep.role ===
        "discovery"
      ) {
        return NextResponse.json(
          {
            error:
              "Discovery step cannot receive an answer",
          },
          { status: 409 },
        );
      }

      // ----------------------------------------------------
      // 4C. Interaction must match the Mission step
      // ----------------------------------------------------

      if (
        missionStep.interaction_id !==
        interaction.id
      ) {
        return NextResponse.json(
          {
            error:
              "Interaction does not belong to this mission step",
          },
          { status: 409 },
        );
      }

      // ----------------------------------------------------
      // 4D. Derive attempt number from database
      // ----------------------------------------------------
      //
      // Browser cannot claim "attempt 1" forever.
      // ----------------------------------------------------

      const {
        count: previousAttemptCount,
        error: previousAttemptsError,
      } = await admin
        .from("attempts")
        .select("id", {
          count: "exact",
          head: true,
        })
        .eq(
          "mission_run_id",
          missionRun.id,
        )
        .eq(
          "mission_step_id",
          missionStep.id,
        )
        .eq("user_id", user.id);

      if (previousAttemptsError) {
        console.error(
          "Unable to count previous attempts",
          previousAttemptsError,
        );

        return NextResponse.json(
          {
            error:
              "Unable to validate mission attempt",
          },
          { status: 500 },
        );
      }

      resolvedAttemptNumber =
        (previousAttemptCount ?? 0) + 1;

      resolvedMissionRunId =
        missionRun.id;

      resolvedMissionStepId =
        missionStep.id;
    }

    // ------------------------------------------------------
    // 5. Retrieve PRIVATE solution
    // ------------------------------------------------------

    const {
      data: solution,
      error: solutionError,
    } = await admin
      .from("interaction_solutions")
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
        { status: 500 },
      );
    }

    // ------------------------------------------------------
    // 6. Correct answer server-side
    // ------------------------------------------------------

    const isCorrect =
      validateAnswer(
        interaction.interaction_type,
        answerPayload,
        solution.solution_payload as Record<
          string,
          unknown
        >,
      );

    // ------------------------------------------------------
    // 7. Store immutable attempt
    // ------------------------------------------------------

    const {
      data: attempt,
      error: attemptError,
    } = await admin
      .from("attempts")
      .insert({
        user_id: user.id,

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

        is_correct: isCorrect,

        hint_used: hintUsed,

        attempt_number:
          resolvedAttemptNumber,

        response_time_ms:
          responseTimeMs,

        mission_run_id:
          resolvedMissionRunId,

        mission_step_id:
          resolvedMissionStepId,
      })
      .select("id")
      .single();

    if (
      attemptError ||
      !attempt
    ) {
      console.error(
        "Unable to save attempt",
        attemptError,
      );

      return NextResponse.json(
        {
          error:
            "Unable to save attempt",
        },
        { status: 500 },
      );
    }

    // ------------------------------------------------------
    // 8. Rebuild Mastery + Confidence
    // ------------------------------------------------------
    //
    // attempts = source of truth
    // user_knowledge_states = derived cache
    // ------------------------------------------------------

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
      .eq("user_id", user.id)
      .eq(
        "knowledge_node_id",
        interaction.knowledge_node_id,
      )
      .order("created_at", {
        ascending: true,
      });

    let learningState = null;

    if (historyError) {
      console.error(
        "Unable to rebuild learning state",
        historyError,
      );
    } else {
      const history:
        LearningAttemptV0[] =
        attemptHistory.map(
          (item) => ({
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
          error: stateError,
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

              model_version: "v0",
            },
            {
              onConflict:
                "user_id,knowledge_node_id",
            },
          );

        if (stateError) {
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

    // ------------------------------------------------------
    // 9. Response
    // ------------------------------------------------------

    return NextResponse.json({
      attemptId: attempt.id,

      isCorrect,

      explanation:
        solution.explanation,

      // Useful for Mission Runner development.
      attemptNumber:
        resolvedAttemptNumber,

      missionRunId:
        resolvedMissionRunId,

      missionStepId:
        resolvedMissionStepId,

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
      { status: 500 },
    );
  }
}