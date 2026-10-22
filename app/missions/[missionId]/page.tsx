import { canonicalMissionRunV1, missionResumeCandidatesV1, missionResumeAnswersV1 } from "@/lib/learning/mission-run-resume-v1";
import { getRequestUserV1 } from "@/lib/auth/request-user-v1";
import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import { validMissionJourneyStepsV1 } from "@/lib/learning/mission-journey-v1";
import { type ExpressMissionContext } from "@/lib/learning/express-session-presentation";
import { orderedExpressGameplayAnswersV2 } from "@/lib/gamification/mission-gameplay-v2";

import {
  Suspense,
} from "react";

import {
  notFound,
  redirect,
} from "next/navigation";

import {
  MissionRunner,
  type MissionRunnerStep,
} from "@/components/mission-runner";

import {
  createClient,
} from "@/lib/supabase/server";

type PageProps = {
  params: Promise<{
    missionId: string;
  }>;

  searchParams: Promise<{
    sessionId?:
      | string
      | string[];
  }>;
};

function MissionLoading() {
  return (
    <section role="status" aria-live="polite" className="rounded-card border border-card-border bg-elevated p-5 sm:p-6">
      <p className="euresia-eyebrow">Mission en préparation</p>
      <h2 className="mt-2 text-xl font-semibold">Ta mission arrive…</h2>
      <p className="mt-2 text-sm text-muted-foreground">Récupération de ta progression et des questions.</p>
      <div aria-hidden="true" className="mt-5 space-y-3 motion-safe:animate-pulse">
        <div className="h-2 w-full rounded-full bg-primary/15" />
        <div className="h-4 w-3/4 rounded-full bg-muted" />
        <div className="h-4 w-1/2 rounded-full bg-muted" />
      </div>
    </section>
  );
}

async function MissionContent({
  params,
  searchParams,
}: PageProps) {
  const renderStartedAt = performance.now();
  await requirePlayerEntryV1();
  const entryReadyAt = performance.now();
  const {
    missionId,
  } =
    await params;

  const query =
    await searchParams;

  const rawSessionId =
    query.sessionId;

  const sessionId =
    typeof rawSessionId ===
    "string"
      ? rawSessionId
      : null;

  const supabase =
    await createClient();

  // -------------------------------------------------------
  // Authentication
  // -------------------------------------------------------

  const {
    data: {
      user,
    },
  } =
    await getRequestUserV1();

  if (!user) {
    redirect(
      "/auth/login",
    );
  }
  const identityReadyAt = performance.now();

  // Start the public validated Mission/step reads as soon as ownership is
  // authenticated. They are independent of session-slot reconciliation, so
  // overlapping their latency removes a round trip from session navigation.
  // No mutation or private answer is included in this speculative read.
  const missionDetailsPromise = Promise.all([
    supabase.from("missions")
      .select("id,title,description,estimated_duration_seconds")
      .eq("id",missionId).eq("validation_status","validated").single(),
    supabase.from("mission_steps")
      .select("id,position,role,interaction_id,public_payload")
      .eq("mission_id",missionId).order("position",{ascending:true}),
  ]);

  // Read the persisted intention for this user's V1 session.
  let sessionContext: ExpressMissionContext | null = null;
  let sessionType: "express" | "review" = "express";
  let resumeSlotId: string | null = null;
  let sessionGameplayPrefixAnswers: boolean[] = [];

  if (sessionId) {
    const { data: session, error: sessionError } = await supabase
      .from("learning_sessions")
      .select("id, status, session_type")
      .eq("id", sessionId)
      .eq("user_id", user.id)
      .in("session_type", ["express", "review"])
      .eq("engine_version", "v1")
      .in("status", ["planned", "in_progress", "completed"])
      .maybeSingle();

    if (sessionError) throw new Error("Unable to load Express session");
    if (!session) redirect("/express");
    sessionType = session.session_type === "review" ? "review" : "express";
    if (session.status === "completed") redirect(session.session_type === "review" ? `/review/continue?sessionId=${encodeURIComponent(sessionId)}` : `/express/continue?sessionId=${encodeURIComponent(sessionId)}`);

    const { data: slots, error: slotsError } = await supabase
      .from("session_slots")
      .select("id, mission_id, position, intention, status")
      .eq("learning_session_id", session.id)
      .order("position", { ascending: true });

    if (slotsError || !slots) throw new Error("Unable to load Express context");
    const currentSlot = slots.find((slot) => slot.status !== "completed");
    if (!currentSlot || currentSlot.mission_id !== missionId) {
      redirect(session.session_type === "review" ? `/review/continue?sessionId=${encodeURIComponent(sessionId)}` : `/express/continue?sessionId=${encodeURIComponent(sessionId)}`);
    }

    resumeSlotId = currentSlot.id;
    const previousSlots = slots.filter(slot => slot.position < currentSlot.position && slot.status === "completed");
    if (previousSlots.length) {
      const previousSlotIds = previousSlots.map(slot => slot.id);
      const { data: runs, error: runsError } = await supabase
        .from("mission_runs")
        .select("id, user_id, learning_session_id, session_slot_id, mission_id, status")
        .eq("user_id", user.id)
        .eq("learning_session_id", session.id)
        .eq("status", "completed")
        .in("session_slot_id", previousSlotIds);
      if (runsError || !runs) throw new Error("Unable to load completed Express missions");
      const runIds = runs.map(run => run.id);
      const previousMissionIds = [...new Set(previousSlots.map(slot => slot.mission_id))];
      const [{ data: previousSteps, error: previousStepsError }, { data: previousAttempts, error: previousAttemptsError }] = await Promise.all([
        supabase.from("mission_steps").select("id, mission_id, position, role").in("mission_id", previousMissionIds).order("position", { ascending: true }),
        runIds.length ? supabase.from("attempts").select("id, user_id, mission_run_id, mission_step_id, created_at, is_correct").in("mission_run_id", runIds) : Promise.resolve({ data: [], error: null }),
      ]);
      if (previousStepsError || !previousSteps || previousAttemptsError || !previousAttempts) throw new Error("Unable to load completed Express gameplay");
      sessionGameplayPrefixAnswers = orderedExpressGameplayAnswersV2({
        userId: user.id,
        sessionId: session.id,
        slots: previousSlots,
        runs,
        steps: previousSteps,
        attempts: previousAttempts,
      });
    }
    sessionContext = {
      position: currentSlot.position,
      totalSlots: slots.length,
      intention: currentSlot.intention,
    };
  }

  const sessionReadyAt = performance.now();

  // -------------------------------------------------------
  // Mission
  // -------------------------------------------------------

  const [[
    { data: mission, error: missionError },
    { data: stepRows, error: stepsError },
  ], resumeRuns] = await Promise.all([
    missionDetailsPromise,
    missionResumeCandidatesV1(supabase, user.id, missionId, { sessionId, slotId: resumeSlotId }),
  ]);
  const missionReadsReadyAt = performance.now();
  if (missionError || !mission) notFound();
  if (
    stepsError ||
    !stepRows
  ) {
    throw new Error(
      "Unable to load mission steps",
    );
  }

  // -------------------------------------------------------
  // Interactions referenced by Mission steps
  // -------------------------------------------------------

  const interactionIds =
    stepRows
      .map(
        (step) =>
          step.interaction_id,
      )
      .filter(
        (
          id,
        ): id is string =>
          typeof id ===
          "string",
      );

  const [
    { data: interactionRows, error: interactionsError },
    answers,
  ] = await Promise.all([
    interactionIds.length > 0 ? supabase
        .from(
          "interactions",
        )
        .select(
          `
            id,
            interaction_type,
            prompt,
            public_payload,
            base_difficulty
          `,
        )
        .in(
          "id",
          interactionIds,
        )
        .eq(
          "validation_status",
          "validated",
        ) : Promise.resolve({ data: [], error: null }),
    missionResumeAnswersV1(supabase, resumeRuns, user.id),
  ]);
  const interactionsReadyAt = performance.now();
  if (interactionsError || !interactionRows) throw new Error("Unable to load mission interactions");

  const interactionMap =
    new Map(
      interactionRows.map(
        (
          interaction,
        ) => [
          interaction.id,
          interaction,
        ],
      ),
    );

  // -------------------------------------------------------
  // Build safe client payload
  // -------------------------------------------------------

  const steps:
    MissionRunnerStep[] =
    stepRows.map(
      (step) => {
        const interaction =
          step.interaction_id
            ? interactionMap.get(
                step.interaction_id,
              )
            : null;

        return {
          id:
            step.id,

          position:
            step.position,

          role:
            step.role as
              MissionRunnerStep["role"],

          publicPayload:
            (
              step.public_payload ??
              {}
            ) as
              MissionRunnerStep["publicPayload"],

          interaction:
            interaction
              ? {
                  id:
                    interaction.id,

                  interactionType:
                    interaction
                      .interaction_type as
                        | "qcm"
                        | "true_false"
                        | "short_answer",

                  prompt:
                    interaction.prompt,

                  publicPayload:
                    (
                      interaction
                        .public_payload ??
                      {}
                    ) as {
                      options?: Array<{
                        id: string;
                        label: string;
                      }>;

                      placeholder?:
                        string;
                    },

                  baseDifficulty:
                    Number(
                      interaction
                        .base_difficulty,
                    ),
                }
              : null,
        };
      },
    );

  const invalidMission = !validMissionJourneyStepsV1(steps);

  if (
    invalidMission
  ) {
    throw new Error(
      "Mission contains an invalid step",
    );
  }

  // Restore position from this player's persisted answers, without replaying scored attempts.
  const selected = canonicalMissionRunV1(resumeRuns, stepRows, answers, user.id, missionId).selected;
  const resume = selected ? { missionRunId: selected.run.id, answeredStepIds: selected.answeredStepIds, answers: selected.answers } : null;

  if (process.env.VERCEL_ENV === "preview") {
    // Only anonymous durations: no user, session, mission, or question data.
    const round = (ms: number) => Math.round(ms);
    console.info("[mission-ssr-perf]", JSON.stringify({
      entryMs: round(entryReadyAt - renderStartedAt),
      identityMs: round(identityReadyAt - entryReadyAt),
      sessionMs: round(sessionReadyAt - identityReadyAt),
      missionResumeMs: round(missionReadsReadyAt - sessionReadyAt),
      interactionsMs: round(interactionsReadyAt - missionReadsReadyAt),
      totalMs: round(performance.now() - renderStartedAt),
    }));
  }

  return (
    <MissionRunner
      mission={{
        id:
          mission.id,

        title:
          mission.title,

        description:
          mission.description,

        estimatedDurationSeconds:
          mission
            .estimated_duration_seconds,
      }}
      steps={steps}
      resume={resume}
      sessionId={sessionId}
      sessionContext={sessionContext}
      sessionGameplayPrefixAnswers={sessionGameplayPrefixAnswers}
      sessionType={sessionType}
    />
  );
}

export default function MissionPage(
  props: PageProps,
) {
  return (
    <main className="mx-auto min-h-screen mission-focus max-w-[860px] space-y-4 px-4 py-4 sm:px-6">
      <Suspense
        fallback={
          <MissionLoading />
        }
      >
        <MissionContent
          {...props}
        />
      </Suspense>
    </main>
  );
}
