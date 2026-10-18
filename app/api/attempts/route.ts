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

import { validateAnswer } from "@/lib/learning/answer-validation-v1";
import { contentVersioningEnabledV2, publicQuestionVersionV2, resolveQuestionVersionV2 } from "@/lib/learning/content-version-v2";
import {publicContractV4105, publicContractPreviewEligibleV4105} from "@/lib/learning/v4105-public-contract";
import { publicQuestionProofV4107 } from "@/lib/learning/v4107-public-proof";
import { previewLiveMissionV4108 } from "@/lib/learning/v4108-live-preflight-loader";
import {v415CanCapture,v415IsOfficialScoring} from "@/lib/learning/v415-official-scoring";

// =========================================================
// POST /api/attempts
// =========================================================


function withServerTiming(response: NextResponse, startedAt: number) {
  response.headers.set("Server-Timing", `total;dur=${(performance.now() - startedAt).toFixed(1)}`);
  return response;
}

export async function POST(
  request: Request,
) {
  const startedAt = performance.now();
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
      return withServerTiming(NextResponse.json(
        {
          error:
            "Unauthorized",
        },
        {
          status: 401,
        },
      ), startedAt);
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
      presentationId = null,
      v411PresentationId = null,
      v4105ReadOnlyPreview = false,
      v4108ReadOnlyPreview = false,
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
      return withServerTiming(NextResponse.json(
        {
          error:
            "Invalid request",
        },
        {
          status: 400,
        },
      ), startedAt);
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
      return withServerTiming(NextResponse.json(
        {
          error:
            "Invalid response time",
        },
        {
          status: 400,
        },
      ), startedAt);
    }

    if (
      typeof hintUsed !==
      "boolean"
    ) {
      return withServerTiming(NextResponse.json(
        {
          error:
            "Invalid hint value",
        },
        {
          status: 400,
        },
      ), startedAt);
    }

    if (
      !Number.isInteger(
        attemptNumber,
      ) ||
      attemptNumber < 1
    ) {
      return withServerTiming(NextResponse.json(
        {
          error:
            "Invalid attempt number",
        },
        {
          status: 400,
        },
      ), startedAt);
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
      return withServerTiming(NextResponse.json(
        {
          error:
            "Mission run and mission step must be provided together",
        },
        {
          status: 400,
        },
      ), startedAt);
    }

    // Diagnostic pair must be complete.

    if (
      hasDiagnosticRun !==
      hasDiagnosticItem
    ) {
      return withServerTiming(NextResponse.json(
        {
          error:
            "Diagnostic run and item must be provided together",
        },
        {
          status: 400,
        },
      ), startedAt);
    }

    // One gameplay context only.

    if (
      hasMissionRun &&
      hasDiagnosticRun
    ) {
      return withServerTiming(NextResponse.json(
        {
          error:
            "Mission and Diagnostic contexts cannot be combined",
        },
        {
          status: 400,
        },
      ), startedAt);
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
      return withServerTiming(NextResponse.json(
        {
          error:
            "Invalid mission context",
        },
        {
          status: 400,
        },
      ), startedAt);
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
      return withServerTiming(NextResponse.json(
        {
          error:
            "Invalid Diagnostic context",
        },
        {
          status: 400,
        },
      ), startedAt);
    }

    // Diagnostic currently has no hints.

    if (
      hasDiagnosticRun &&
      hintUsed
    ) {
      return withServerTiming(NextResponse.json(
        {
          error:
            "Hints are not available during Diagnostic",
        },
        {
          status: 400,
        },
      ), startedAt);
    }

    if (v411PresentationId !== null &&
      (typeof v411PresentationId !== "string" ||
       !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v411PresentationId) ||
       !missionRunId || !missionStepId || diagnosticRunId ||
       (!v415IsOfficialScoring() && process.env.V411_CAPTURE_ENABLED !== "1"))) {
      return NextResponse.json({error:"Invalid V4.11 presentation"}, {status:400});
    }
    const admin =
      createAdminClient();
    // Consent may be withdrawn after the browser loaded a receipt.
    // Continue the official V0.1 answer, but omit V4 evidence after withdrawal.
    const verifiedV411PresentationId: string | null =
      v411PresentationId !== null && await v415CanCapture(admin,user.id)
        ? v411PresentationId : null;

    // V4.10.8.1 PREEMPTS official attempts/XP only when admin opts in.
    if (v4108ReadOnlyPreview !== false && v4108ReadOnlyPreview !== true) {
      return withServerTiming(NextResponse.json({error:"Invalid preview request"},{status:400}),startedAt);
    }
    if (v4108ReadOnlyPreview) {
      if (v4105ReadOnlyPreview || !missionRunId || !missionStepId || diagnosticRunId ||
          Object.keys(body).some(k=>!["interactionId","answerPayload","missionRunId","missionStepId","v4108ReadOnlyPreview"].includes(k))) {
        return withServerTiming(NextResponse.json({error:"Invalid preview request"},{status:400}),startedAt);
      }
      try {
        const result = await previewLiveMissionV4108({
          admin, verifiedUserId:user.id, missionRunId, requestedStepId:missionStepId,
          requestedInteractionId:interactionId,
        });
        // No persisted receipt yet. Deliberately NEVER return HTTP 200 for a shadow answer.
        return withServerTiming(NextResponse.json({code:"V4108_NO_PERSISTED_PRESENTATION",v4108ReadOnlyPreview:result},
          {status:409,headers:{"Cache-Control":"no-store"}}),startedAt);
      } catch {
        return withServerTiming(NextResponse.json({error:"Preview unavailable"},{status:404}),startedAt);
      }
    }
    // V4.10.5 is opt-in only and disabled by default. It never writes V4 data.
    if (typeof v4105ReadOnlyPreview !== "boolean") {
      return withServerTiming(NextResponse.json({ error: "Invalid preview request" }, { status: 400 }), startedAt);
    }
    let v4105Authorized = false;
    if (v4105ReadOnlyPreview) {
      if (!publicContractPreviewEligibleV4105({
        optIn: true, setting: process.env.V4105_READ_ONLY_PREVIEW,
        vercelEnvironment: process.env.VERCEL_ENV, nodeEnvironment: process.env.NODE_ENV, hasAdminMembership: true,
        hasMissionContext: typeof missionRunId === "string" && typeof missionStepId === "string",
        versioningActive: contentVersioningEnabledV2(),
      })) {
        return withServerTiming(NextResponse.json({ error: "Preview unavailable" }, { status: 404 }), startedAt);
      }
      const {data: member, error: memberError} = await admin.from("admin_members_v1")
        .select("role").eq("user_id", user.id).maybeSingle();
      v4105Authorized = publicContractPreviewEligibleV4105({
        optIn: true, setting: process.env.V4105_READ_ONLY_PREVIEW,
        vercelEnvironment: process.env.VERCEL_ENV, nodeEnvironment: process.env.NODE_ENV,
        hasAdminMembership: !memberError && (member?.role === "owner" || member?.role === "admin"),
        hasMissionContext: typeof missionRunId === "string" && typeof missionStepId === "string",
        versioningActive: contentVersioningEnabledV2(),
      });
      if (!v4105Authorized) {
        return withServerTiming(NextResponse.json({ error: "Preview unavailable" }, { status: 404 }), startedAt);
      }
    }

    // ------------------------------------------------------
    // 3. Retrieve Interaction
    // ------------------------------------------------------

    // These reads depend only on submitted IDs, so keep their latency off the
    // critical path of one another while preserving server-side validation.
    const [{ data: interaction, error: interactionError }, solutionResult] = await Promise.all([
      admin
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
      .single(),
      admin.from("interaction_solutions").select("solution_payload, explanation").eq("interaction_id", interactionId).single(),
    ]);
    let { data: solution, error: solutionError } = solutionResult;
    let contentReleaseId: string | null = null;
    let v4105ReadOnlyContract: ReturnType<typeof publicContractV4105> | null = null;
    let v4107CanonicalProof: ReturnType<typeof publicQuestionProofV4107> | null = null;

    if (
      interactionError ||
      !interaction ||
      interaction.validation_status !==
        "validated"
    ) {
      return withServerTiming(NextResponse.json(
        {
          error:
            "Interaction not found",
        },
        {
          status: 404,
        },
      ), startedAt);
    }

    // =====================================================
    // 4. Resolve server-side context
    // =====================================================

    if (!contentVersioningEnabledV2() && interaction.interaction_type === 'short_answer' && (typeof answerPayload.value !== 'string' || !answerPayload.value.trim())) {
      return NextResponse.json({ error: 'Saisis une réponse avant de valider.' }, { status: 400 });
    }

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
        analysis_kind?: string;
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

      const [{ data: missionRun, error: missionRunError }, { data: missionStep, error: missionStepError }] = await Promise.all([
        admin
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
        .single(),
        admin.from("mission_steps").select("id, mission_id, role, interaction_id").eq("id", missionStepId).single(),
      ]);

      if (
        missionRunError ||
        !missionRun
      ) {
        return withServerTiming(NextResponse.json(
          {
            error:
              "Mission run not found",
          },
          {
            status: 404,
          },
        ), startedAt);
      }

      if (
        missionRun.status !==
        "in_progress"
      ) {
        return withServerTiming(NextResponse.json(
          {
            error:
              "Mission run is not in progress",
          },
          {
            status: 409,
          },
        ), startedAt);
      }

      // ----------------------------------------------------
      // Step belongs to Mission
      // ----------------------------------------------------

      if (
        missionStepError ||
        !missionStep || missionStep.mission_id !== missionRun.mission_id
      ) {
        return withServerTiming(NextResponse.json(
          {
            error:
              "Mission step not found",
          },
          {
            status: 404,
          },
        ), startedAt);
      }

      if (
        missionStep.role ===
        "discovery"
      ) {
        return withServerTiming(NextResponse.json(
          {
            error:
              "Discovery step cannot receive an answer",
          },
          {
            status: 409,
          },
        ), startedAt);
      }

      if (
        missionStep.interaction_id !==
        interaction.id
      ) {
        return withServerTiming(NextResponse.json(
          {
            error:
              "Interaction does not belong to this mission step",
          },
          {
            status: 409,
          },
        ), startedAt);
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
      const [{ data: run, error: runError }, { data: diagnosticItem, error: diagnosticItemError }] = await Promise.all([
        admin
        .from(
          "diagnostic_runs",
        )
        .select(`
          id,
          status,
          target_question_count
        , analysis_kind
        `)
        .eq(
          "id",
          diagnosticRunId,
        )
        .eq(
          "user_id",
          user.id,
        )
        .single(),
        admin.from("diagnostic_items").select("id, diagnostic_run_id, interaction_id, position, status").eq("id", diagnosticItemId).eq("diagnostic_run_id", diagnosticRunId).single(),
      ]);

      if (
        runError ||
        !run
      ) {
        return withServerTiming(NextResponse.json(
          {
            error:
              "Diagnostic run not found",
          },
          {
            status: 404,
          },
        ), startedAt);
      }

      if (run.status !== "in_progress" && run.status !== "completed") {
        return withServerTiming(NextResponse.json(
          {
            error:
              "Diagnostic is not in progress",
          },
          {
            status: 409,
          },
        ), startedAt);
      }

      if (
        diagnosticItemError ||
        !diagnosticItem
      ) {
        return withServerTiming(NextResponse.json(
          {
            error:
              "Diagnostic item not found",
          },
          {
            status: 404,
          },
        ), startedAt);
      }

      if (
        diagnosticItem.interaction_id !==
        interaction.id
      ) {
        return withServerTiming(NextResponse.json(
          {
            error:
              "Interaction does not belong to this Diagnostic item",
          },
          {
            status: 409,
          },
        ), startedAt);
      }

      if (
        diagnosticItem.status ===
        "skipped"
      ) {
        return withServerTiming(NextResponse.json(
          {
            error:
              "Diagnostic item was skipped",
          },
          {
            status: 409,
          },
        ), startedAt);
      }

      if (run.status === 'completed') {
        const { data: saved, error } = await admin.from('attempts').select('id,is_correct')
          .eq('user_id', user.id).eq('diagnostic_item_id', diagnosticItemId).eq('diagnostic_run_id', diagnosticRunId).maybeSingle();
        if (error || !saved) return NextResponse.json({ error: 'Analyse terminée.' }, { status: 409 });
        return NextResponse.json({ attemptId: saved.id, attemptCreated: false, isCorrect: saved.is_correct,
          explanation: solution?.explanation ?? null, diagnosticRunId, diagnosticItemId,
          diagnosticProgress: { answeredCount: run.target_question_count, targetQuestionCount: run.target_question_count, completed: true, completedAt: null } });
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
        return withServerTiming(NextResponse.json(
          {
            error:
              "Diagnostic item is already marked answered",
          },
          {
            status: 409,
          },
        ), startedAt);
      }

      diagnosticRun = {
        id:
          run.id,

        target_question_count:
          run.target_question_count,
        analysis_kind: run.analysis_kind,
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

    if (contentVersioningEnabledV2()) {
      if (presentationId !== null && typeof presentationId !== "string") {
        return NextResponse.json({ error: "Invalid presentation" }, { status: 400 });
      }
      const version = await resolveQuestionVersionV2(admin, user.id, interactionId, {
        missionRunId: resolvedMissionRunId, diagnosticRunId: resolvedDiagnosticRunId, presentationId,
      });
      contentReleaseId = version.release_id;
      if (v4105Authorized && resolvedMissionRunId && resolvedMissionStepId) {
        const previewContext = {
          missionRunId: resolvedMissionRunId, missionStepId: resolvedMissionStepId,
          releaseId: version.release_id, question: publicQuestionVersionV2(version),
        };
        v4105ReadOnlyContract = publicContractV4105(previewContext);
        v4107CanonicalProof = publicQuestionProofV4107(previewContext);
      }
      // Type, identity and difficulty belong to the presented version too.
      Object.assign(interaction, {knowledge_node_id:version.knowledge_node_id,
        interaction_type:version.interaction_type,base_difficulty:version.base_difficulty});
      if (interaction.interaction_type === 'short_answer' && (typeof answerPayload.value !== 'string' || !answerPayload.value.trim())) {
        return NextResponse.json({ error: 'Saisis une réponse avant de valider.' }, { status: 400 });
      }
      solution = { solution_payload: version.solution_payload, explanation: version.explanation };
      solutionError = null;
    }
    if (
      solutionError ||
      !solution
    ) {
      console.error(
        "Missing interaction solution",
        solutionError,
      );

      return withServerTiming(NextResponse.json(
        {
          error:
            "Unable to validate answer",
        },
        {
          status: 500,
        },
      ), startedAt);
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
          ...(contentReleaseId ? { content_release_id: contentReleaseId, presentation_id: resolvedMissionRunId || resolvedDiagnosticRunId ? null : presentationId } : {}),
          ...(verifiedV411PresentationId ? {v411_presentation_id:verifiedV411PresentationId} : {}),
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

          return withServerTiming(NextResponse.json(
            {
              error:
                "Unable to save attempt",
            },
            {
              status: 500,
            },
          ), startedAt);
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
      return withServerTiming(NextResponse.json(
        { error: "Attempt saved but Learning State could not be rebuilt" },
        { status: 500 },
      ), startedAt);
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

      if (!rebuiltState) {
        return withServerTiming(NextResponse.json(
          { error: "Attempt saved but Learning State could not be rebuilt" },
          { status: 500 },
        ), startedAt);
      }

      {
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
          return withServerTiming(NextResponse.json(
            { error: "Attempt saved but Learning State could not be saved" },
            { status: 500 },
          ), startedAt);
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

        return withServerTiming(NextResponse.json(
          {
            error:
              "Diagnostic answer saved but progress could not be updated",
          },
          {
            status: 500,
          },
        ), startedAt);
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
      // Reaching the run's target count completes the Diagnostic.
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

    return withServerTiming(NextResponse.json(
      {
        error:
          "Diagnostic answers saved but Knowledge Rating could not be updated",
      },
      {
        status: 500,
      },
    ), startedAt);
  }

  completedAt =
    new Date().toISOString();

  const {
    error:
      runCompleteError,
  } = diagnosticRun.analysis_kind === 'initial' || diagnosticRun.analysis_kind === 'deep'
    ? await admin.rpc('complete_diagnostic_run_v1_6', { p_actor_id: user.id, p_run_id: resolvedDiagnosticRunId })
    : await admin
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

    return withServerTiming(NextResponse.json({
      ...(v4105ReadOnlyContract ? {v4105ReadOnlyPreview: v4105ReadOnlyContract} : {}),
      ...(v4107CanonicalProof ? {v4107CanonicalProof} : {}),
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
    }), startedAt);
  } catch (error) {
    console.error(
      "Attempt API error",
      error,
    );

    return withServerTiming(NextResponse.json(
      {
        error:
          "Internal server error",
      },
      {
        status: 500,
      },
    ), startedAt);
  }
}
