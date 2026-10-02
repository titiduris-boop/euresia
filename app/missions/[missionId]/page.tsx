import { requirePlayerEntryV1 } from "@/lib/progression/require-player-entry-v1";
import Link from "next/link";
import { validMissionJourneyStepsV1 } from "@/lib/learning/mission-journey-v1";
import { type ExpressMissionContext } from "@/lib/learning/express-session-presentation";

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
    <div className="w-full rounded-xl border p-6">
      <p className="text-sm text-muted-foreground">
        Préparation de ta mission...
      </p>
    </div>
  );
}

async function MissionContent({
  params,
  searchParams,
}: PageProps) {
  await requirePlayerEntryV1();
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
    await supabase
      .auth
      .getUser();

  if (!user) {
    redirect(
      "/auth/login",
    );
  }

  // Read the persisted intention for this user's V1 session.
  let sessionContext: ExpressMissionContext | null = null;

  if (sessionId) {
    const { data: session, error: sessionError } = await supabase
      .from("learning_sessions")
      .select("id, status")
      .eq("id", sessionId)
      .eq("user_id", user.id)
      .eq("session_type", "express")
      .eq("engine_version", "v1")
      .in("status", ["planned", "in_progress", "completed"])
      .maybeSingle();

    if (sessionError) throw new Error("Unable to load Express session");
    if (!session) redirect("/express");
    if (session.status === "completed") redirect(`/express/continue?sessionId=${encodeURIComponent(sessionId)}`);

    const { data: slots, error: slotsError } = await supabase
      .from("session_slots")
      .select("mission_id, position, intention, status")
      .eq("learning_session_id", session.id)
      .order("position", { ascending: true });

    if (slotsError || !slots) throw new Error("Unable to load Express context");
    const currentSlot = slots.find((slot) => slot.status !== "completed");
    if (!currentSlot || currentSlot.mission_id !== missionId) {
      redirect(`/express/continue?sessionId=${encodeURIComponent(sessionId)}`);
    }

    sessionContext = {
      position: currentSlot.position,
      totalSlots: slots.length,
      intention: currentSlot.intention,
    };
  }

  // -------------------------------------------------------
  // Mission
  // -------------------------------------------------------

  const {
    data: mission,
    error:
      missionError,
  } =
    await supabase
      .from(
        "missions",
      )
      .select(
        `
          id,
          title,
          description,
          estimated_duration_seconds
        `,
      )
      .eq(
        "id",
        missionId,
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
    notFound();
  }

  // -------------------------------------------------------
  // Mission steps
  // -------------------------------------------------------

  const {
    data: stepRows,
    error:
      stepsError,
  } =
    await supabase
      .from(
        "mission_steps",
      )
      .select(
        `
          id,
          position,
          role,
          interaction_id,
          public_payload
        `,
      )
      .eq(
        "mission_id",
        mission.id,
      )
      .order(
        "position",
        {
          ascending: true,
        },
      );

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

  let interactionRows: Array<{
    id: string;
    interaction_type: string;
    prompt: string;
    public_payload: unknown;
    base_difficulty: number;
  }> = [];

  if (
    interactionIds.length >
    0
  ) {
    const {
      data,
      error:
        interactionsError,
    } =
      await supabase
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
        );

    if (
      interactionsError ||
      !data
    ) {
      throw new Error(
        "Unable to load mission interactions",
      );
    }

    interactionRows =
      data;
  }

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
  let resumeQuery = supabase.from("mission_runs").select("id").eq("user_id", user.id)
    .eq("mission_id", mission.id).eq("status", "in_progress");
  resumeQuery = sessionId ? resumeQuery.eq("learning_session_id", sessionId) : resumeQuery.is("learning_session_id", null);
  const { data: resumeRun, error: resumeError } = await resumeQuery.order("started_at", { ascending: false }).limit(1).maybeSingle();
  if (resumeError) throw new Error("Unable to restore Mission position");
  let resume: { missionRunId: string; answeredStepIds: string[] } | null = null;
  if (resumeRun) {
    const { data: answers, error: answersError } = await supabase.from("attempts").select("mission_step_id")
      .eq("user_id", user.id).eq("mission_run_id", resumeRun.id);
    if (answersError) throw new Error("Unable to restore Mission answers");
    resume = { missionRunId: resumeRun.id, answeredStepIds: (answers ?? []).map(answer => answer.mission_step_id).filter((id): id is string => typeof id === "string") };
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
    />
  );
}

export default function MissionPage(
  props: PageProps,
) {
  return (
    <main className="mx-auto min-h-screen max-w-[800px] space-y-4 px-4 py-5 sm:px-6">
      <Link className="progression-link" href="/protected">Retour à l’accueil</Link>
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