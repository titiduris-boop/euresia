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
    // 1. Authenticate the current user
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
    // 2. Validate request payload
    // ------------------------------------------------------

    const body = await request.json();

    const {
      interactionId,
      answerPayload,
      responseTimeMs = null,
      hintUsed = false,
      attemptNumber = 1,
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

    if (!Number.isInteger(attemptNumber) || attemptNumber < 1) {
      return NextResponse.json(
        { error: "Invalid attempt number" },
        { status: 400 },
      );
    }

    const admin = createAdminClient();

    // ------------------------------------------------------
    // 3. Retrieve interaction metadata
    // ------------------------------------------------------

    const { data: interaction, error: interactionError } = await admin
      .from("interactions")
      .select(
        `
          id,
          knowledge_node_id,
          interaction_type,
          base_difficulty,
          validation_status
        `,
      )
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
    // 4. Retrieve PRIVATE solution server-side
    // ------------------------------------------------------

    const { data: solution, error: solutionError } = await admin
      .from("interaction_solutions")
      .select("solution_payload, explanation")
      .eq("interaction_id", interactionId)
      .single();

    if (solutionError || !solution) {
      console.error("Missing interaction solution", solutionError);

      return NextResponse.json(
        { error: "Unable to validate answer" },
        { status: 500 },
      );
    }

    // ------------------------------------------------------
    // 5. Validate the answer
    // ------------------------------------------------------

    const isCorrect = validateAnswer(
      interaction.interaction_type,
      answerPayload,
      solution.solution_payload as Record<string, unknown>,
    );

    // ------------------------------------------------------
    // 6. Store immutable factual attempt
    // ------------------------------------------------------

    const { data: attempt, error: attemptError } = await admin
      .from("attempts")
      .insert({
        user_id: user.id,
        interaction_id: interaction.id,
        knowledge_node_id: interaction.knowledge_node_id,
        interaction_type: interaction.interaction_type,
        interaction_difficulty: interaction.base_difficulty,
        answer_payload: answerPayload,
        is_correct: isCorrect,
        hint_used: Boolean(hintUsed),
        attempt_number: attemptNumber,
        response_time_ms: responseTimeMs,
      })
      .select("id")
      .single();

    if (attemptError) {
      console.error("Unable to save attempt", attemptError);

      return NextResponse.json(
        { error: "Unable to save attempt" },
        { status: 500 },
      );
    }

    // ------------------------------------------------------
    // 7. Rebuild Mastery + Confidence from attempt history
    // ------------------------------------------------------
    //
    // attempts = source of truth
    // user_knowledge_states = derived cache
    //
    // We deliberately rebuild the complete state in V0 so
    // the algorithm remains fully recalculable later.
    // ------------------------------------------------------

    const { data: attemptHistory, error: historyError } = await admin
      .from("attempts")
      .select(
        `
          interaction_id,
          interaction_type,
          interaction_difficulty,
          is_correct,
          hint_used,
          attempt_number,
          created_at
        `,
      )
      .eq("user_id", user.id)
      .eq("knowledge_node_id", interaction.knowledge_node_id)
      .order("created_at", { ascending: true });

    let learningState = null;

    if (historyError) {
      console.error(
        "Unable to rebuild learning state",
        historyError,
      );
    } else {
      const history: LearningAttemptV0[] = attemptHistory.map(
        (item) => ({
          interactionId: item.interaction_id,
          interactionType: item.interaction_type,
          interactionDifficulty: Number(
            item.interaction_difficulty,
          ),
          isCorrect: item.is_correct,
          hintUsed: item.hint_used,
          attemptNumber: item.attempt_number,
          createdAt: item.created_at,
        }),
      );

      const rebuiltState = rebuildKnowledgeStateV0(history);

      if (rebuiltState) {
        // --------------------------------------------------
        // 8. Save current derived knowledge state
        // --------------------------------------------------

        const { error: stateError } = await admin
          .from("user_knowledge_states")
          .upsert(
            {
              user_id: user.id,
              knowledge_node_id:
                interaction.knowledge_node_id,

              mastery: rebuiltState.mastery,
              confidence: rebuiltState.confidence,
              current_state: rebuiltState.currentState,

              first_seen_at: rebuiltState.firstSeenAt,
              last_seen_at: rebuiltState.lastSeenAt,
              last_success_at: rebuiltState.lastSuccessAt,

              successful_reviews:
                rebuiltState.successfulReviews,
              failed_reviews: rebuiltState.failedReviews,

              next_review_at: rebuiltState.nextReviewAt,

              model_version: "v0",
            },
            {
              onConflict: "user_id,knowledge_node_id",
            },
          );

        if (stateError) {
          console.error(
            "Unable to save learning state",
            stateError,
          );
        } else {
          learningState = rebuiltState;
        }
      }
    }

    // ------------------------------------------------------
    // 9. Send result back to the player
    // ------------------------------------------------------

    return NextResponse.json({
      attemptId: attempt.id,
      isCorrect,
      explanation: solution.explanation,

      learningState: learningState
        ? {
            mastery: learningState.mastery,
            confidence: learningState.confidence,
            state: learningState.currentState,
            nextReviewAt: learningState.nextReviewAt,
          }
        : null,
    });
  } catch (error) {
    console.error("Attempt API error", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}