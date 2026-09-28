import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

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
  solutionPayload: Record<string, unknown>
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
          normalizeAnswer(acceptedAnswer) === answer
      );
    }

    default:
      return false;
  }
}

export async function POST(request: Request) {
  try {
    // Authenticated user from the cookie/session.
    const supabase = await createClient();

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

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
        { status: 400 }
      );
    }

    if (
      responseTimeMs !== null &&
      (!Number.isInteger(responseTimeMs) || responseTimeMs < 0)
    ) {
      return NextResponse.json(
        { error: "Invalid response time" },
        { status: 400 }
      );
    }

    if (!Number.isInteger(attemptNumber) || attemptNumber < 1) {
      return NextResponse.json(
        { error: "Invalid attempt number" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Retrieve safe interaction metadata.
    const { data: interaction, error: interactionError } = await admin
      .from("interactions")
      .select(
        `
          id,
          knowledge_node_id,
          interaction_type,
          base_difficulty,
          validation_status
        `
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
        { status: 404 }
      );
    }

    // Retrieve the private solution server-side.
    const { data: solution, error: solutionError } = await admin
      .from("interaction_solutions")
      .select("solution_payload, explanation")
      .eq("interaction_id", interactionId)
      .single();

    if (solutionError || !solution) {
      console.error("Missing interaction solution", solutionError);

      return NextResponse.json(
        { error: "Unable to validate answer" },
        { status: 500 }
      );
    }

    const isCorrect = validateAnswer(
      interaction.interaction_type,
      answerPayload,
      solution.solution_payload as Record<string, unknown>
    );

    // Store the immutable factual event.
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
        { status: 500 }
      );
    }

    return NextResponse.json({
      attemptId: attempt.id,
      isCorrect,
      explanation: solution.explanation,
    });
  } catch (error) {
    console.error("Attempt API error", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}