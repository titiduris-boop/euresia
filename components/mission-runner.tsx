"use client";

import { ExpressMissionContext } from "@/components/express-mission-context";
import { type ExpressMissionContext as SessionContext } from "@/lib/learning/express-session-presentation";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Button,
} from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  Input,
} from "@/components/ui/input";

type MissionRole =
  | "discovery"
  | "comprehension"
  | "reactivation"
  | "challenge";

type Option = {
  id: string;
  label: string;
};

type Interaction = {
  id: string;

  interactionType:
    | "qcm"
    | "true_false"
    | "short_answer";

  prompt: string;

  publicPayload: {
    options?: Option[];
    placeholder?: string;
  };

  baseDifficulty: number;
};

export type MissionRunnerStep = {
  id: string;
  position: number;
  role: MissionRole;

  publicPayload: {
    eyebrow?: string;
    title?: string;
    body?: string;
  };

  interaction:
    | Interaction
    | null;
};

type Mission = {
  id: string;
  title: string;
  description: string | null;
  estimatedDurationSeconds: number;
};

type LearningState = {
  mastery: number;
  confidence: number;

  state:
    | "learning"
    | "fragile"
    | "mastered";

  nextReviewAt: string;
};

type AttemptResponse = {
  attemptId: string;
  isCorrect: boolean;
  explanation: string | null;

  attemptNumber?: number;
  missionRunId?: string | null;
  missionStepId?: string | null;

  learningState:
    | LearningState
    | null;
};

type MissionStartResponse = {
  missionRunId: string;

  status:
    "in_progress";

  startedAt: string;

  resumed: boolean;
};

type MissionCompletionResponse = {
  missionRunId: string;

  status:
    "completed";

  correctAnswers: number;
  totalAnswers: number;

  completedAt: string;

  alreadyCompleted: boolean;

  xpAwarded: number;
  xpEventCreated: boolean;
  totalXp: number;

  playerProgress: {
    level: number;
    totalXp: number;

    currentLevelXp: number;
    nextLevelXp: number;

    xpIntoLevel: number;
    xpNeededForLevel: number;
    xpRemaining: number;

    progress: number;
  };

  streak: {
    currentStreak: number;
    longestStreak: number;

    lastActiveDate:
      string | null;

    activityDate: string;

    timezone: string;

    streakEventCreated:
      boolean;
  };
};

type Props = {
  mission: Mission;

  steps:
    MissionRunnerStep[];

  sessionId?:
    string | null;

  sessionContext?: SessionContext | null;
};

const ROLE_LABELS: Record<
  MissionRole,
  string
> = {
  discovery:
    "Découverte",

  comprehension:
    "Compréhension",

  reactivation:
    "Réactivation",

  challenge:
    "Challenge",
};

function getStateLabel(
  state:
    LearningState["state"],
) {
  switch (state) {
    case "mastered":
      return "🟢 Maîtrisé";

    case "fragile":
      return "🟡 Fragile";

    default:
      return "🔵 En apprentissage";
  }
}

export function MissionRunner({
  mission,
  steps,
  sessionId = null,
  sessionContext = null,
}: Props) {
  const [
    missionRunId,
    setMissionRunId,
  ] =
    useState<
      string | null
    >(null);

  const [
    isStartingMission,
    setIsStartingMission,
  ] =
    useState(true);

  const [
    startError,
    setStartError,
  ] =
    useState<
      string | null
    >(null);

  const [
    currentIndex,
    setCurrentIndex,
  ] =
    useState(0);

  const [
    isFinished,
    setIsFinished,
  ] =
    useState(false);

  const [
    missionCompletion,
    setMissionCompletion,
  ] =
    useState<
      MissionCompletionResponse | null
    >(null);

  const [
    selectedOption,
    setSelectedOption,
  ] =
    useState<
      string | null
    >(null);

  const [
    booleanAnswer,
    setBooleanAnswer,
  ] =
    useState<
      boolean | null
    >(null);

  const [
    shortAnswer,
    setShortAnswer,
  ] =
    useState("");

  const [
    result,
    setResult,
  ] =
    useState<
      AttemptResponse | null
    >(null);

  const [
    attemptResults,
    setAttemptResults,
  ] =
    useState<
      AttemptResponse[]
    >([]);

  const [
    isLoading,
    setIsLoading,
  ] =
    useState(false);

  const [
    isCompleting,
    setIsCompleting,
  ] =
    useState(false);

  const [
    error,
    setError,
  ] =
    useState<
      string | null
    >(null);

  const startedAtRef =
    useRef<number>(
      Date.now(),
    );

  const currentStep =
    steps[currentIndex];

  // -------------------------------------------------------
  // Start / resume Mission
  // -------------------------------------------------------

  useEffect(() => {
    let cancelled =
      false;

    async function startMission() {
      setIsStartingMission(
        true,
      );

      setStartError(
        null,
      );

      try {
        const response =
          await fetch(
            "/api/mission-runs/start",
            {
              method:
                "POST",

              headers: {
                "Content-Type":
                  "application/json",
              },

              body:
                JSON.stringify({
                  missionId:
                    mission.id,

                  timezone:
                    Intl
                      .DateTimeFormat()
                      .resolvedOptions()
                      .timeZone,
                }),
            },
          );

        const data =
          (await response.json()) as
            | MissionStartResponse
            | {
                error?: string;
              };

        if (!response.ok) {
          throw new Error(
            "Impossible de démarrer la mission. Réessaie dans un instant.",
          );
        }

        if (
          !cancelled
        ) {
          const startData =
            data as MissionStartResponse;

          setMissionRunId(
            startData
              .missionRunId,
          );
        }
      } catch (err) {
        if (
          !cancelled
        ) {
          console.error("Unable to start mission", err);
          setStartError("Impossible de démarrer la mission. Réessaie dans un instant.");
        }
      } finally {
        if (
          !cancelled
        ) {
          setIsStartingMission(
            false,
          );
        }
      }
    }

    void startMission();

    return () => {
      cancelled =
        true;
    };
  }, [
    mission.id,
  ]);

  // -------------------------------------------------------
  // Reset interaction UI between steps
  // -------------------------------------------------------

  useEffect(() => {
    setSelectedOption(
      null,
    );

    setBooleanAnswer(
      null,
    );

    setShortAnswer(
      "",
    );

    setResult(
      null,
    );

    setError(
      null,
    );

    startedAtRef.current =
      Date.now();
  }, [
    currentIndex,
  ]);

  // -------------------------------------------------------
  // Loading Mission run
  // -------------------------------------------------------

  if (
    isStartingMission
  ) {
    return (
      <Card>
        <CardHeader>
          <CardDescription>
            {mission.title}
          </CardDescription>

          <CardTitle>
            Préparation de ta
            mission...
          </CardTitle>
        </CardHeader>

        <CardContent>
          <p className="text-sm text-muted-foreground">
            Initialisation de ta
            progression.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (
    startError ||
    !missionRunId
  ) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>
            Impossible de démarrer
            la mission
          </CardTitle>
        </CardHeader>

        <CardContent>
          <p className="text-sm text-red-500">
            {startError ??
              "Impossible de démarrer la mission."}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (
    !currentStep
  ) {
    return (
      <p>
        Cette mission ne contient
        aucune étape.
      </p>
    );
  }

  function goNext() {
    if (
      currentIndex <
      steps.length - 1
    ) {
      setCurrentIndex(
        (index) =>
          index + 1,
      );
    }
  }

  // -------------------------------------------------------
  // Complete Mission server-side
  // -------------------------------------------------------

  async function completeMission() {
    if (
      isCompleting ||
      !missionRunId
    ) {
      return;
    }

    setIsCompleting(
      true,
    );

    setError(
      null,
    );

    try {
      const response =
        await fetch(
          "/api/mission-runs/complete",
          {
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                missionRunId,
              }),
          },
        );

      const data =
        (await response.json()) as
          | MissionCompletionResponse
          | {
              error?: string;
              completedSteps?: number;
              requiredSteps?: number;
            };

      if (!response.ok) {
        if (
          "completedSteps" in
            data &&
          "requiredSteps" in
            data
        ) {
          throw new Error(
            `Mission incomplète (${data.completedSteps}/${data.requiredSteps})`,
          );
        }

        throw new Error(
          "Impossible de terminer la mission. Réessaie dans un instant.",
        );
      }

      const completion =
        data as MissionCompletionResponse;

      if (sessionId) {
        window.location.replace(`/express/continue?sessionId=${encodeURIComponent(sessionId)}`);
      }

      setMissionCompletion(
        completion,
      );

      setIsFinished(
        true,
      );
    } catch (err) {
      console.error("Mission request failed", err);
      setError("Impossible de terminer la mission. Réessaie dans un instant.");
    } finally {
      setIsCompleting(
        false,
      );
    }
  }

  // -------------------------------------------------------
  // Mission completed
  // -------------------------------------------------------

  if (
    isFinished &&
    missionCompletion
  ) {
    if (sessionId) {
      return (
        <div className="space-y-4" role="status">
          {sessionContext && <ExpressMissionContext context={sessionContext} />}
          <Card>
            <CardHeader>
              <CardTitle>Mission terminée</CardTitle>
              <CardDescription>
                {sessionContext && sessionContext.position === sessionContext.totalSlots
                  ? "Préparation du bilan de ta session…"
                  : "Préparation de ta prochaine mission…"}
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      );
    }

    const finalLearningState =
      [
        ...attemptResults,
      ]
        .reverse()
        .find(
          (attempt) =>
            attempt.learningState,
        )
        ?.learningState ??
      null;

    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardDescription>
              Mission terminée
            </CardDescription>

            <CardTitle className="text-3xl">
              🎉 {mission.title}
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">
                  Réponses
                </p>

                <p className="mt-1 text-2xl font-semibold">
                  {
                    missionCompletion
                      .correctAnswers
                  }
                  /
                  {
                    missionCompletion
                      .totalAnswers
                  }
                </p>
              </div>

              <div className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">
                  Connaissance
                </p>

                <p className="mt-1 font-semibold">
                  {finalLearningState
                    ? getStateLabel(
                        finalLearningState
                          .state,
                      )
                    : "—"}
                </p>
              </div>
            </div>

            <div className="rounded-xl border p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Récompense
                  </p>

                  <p className="mt-1 text-2xl font-semibold">
                    +
                    {
                      missionCompletion
                        .xpAwarded
                    }{" "}
                    XP
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm text-muted-foreground">
                    Niveau
                  </p>

                  <p className="mt-1 text-2xl font-semibold">
                    {
                      missionCompletion
                        .playerProgress
                        .level
                    }
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>
                    {
                      missionCompletion
                        .playerProgress
                        .xpIntoLevel
                    }
                    {" / "}
                    {
                      missionCompletion
                        .playerProgress
                        .xpNeededForLevel
                    }
                    {" XP"}
                  </span>

                  <span>
                    Encore{" "}
                    {
                      missionCompletion
                        .playerProgress
                        .xpRemaining
                    }
                    {" XP"}
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-foreground transition-all duration-500"
                    style={{
                      width: `${
                        missionCompletion
                          .playerProgress
                          .progress *
                        100
                      }%`,
                    }}
                  />
                </div>

                <p className="text-xs text-muted-foreground">
                  {
                    missionCompletion
                      .totalXp
                  }
                  {" XP au total"}
                </p>
              </div>
            </div>

            <div className="rounded-xl border p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Série quotidienne
                  </p>

                  <p className="mt-1 text-2xl font-semibold">
                    🔥{" "}
                    {
                      missionCompletion
                        .streak
                        .currentStreak
                    }{" "}
                    {missionCompletion
                      .streak
                      .currentStreak ===
                    1
                      ? "jour"
                      : "jours"}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm text-muted-foreground">
                    Record
                  </p>

                  <p className="mt-1 text-2xl font-semibold">
                    {
                      missionCompletion
                        .streak
                        .longestStreak
                    }
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm text-muted-foreground">
                {missionCompletion
                  .streak
                  .streakEventCreated
                  ? "Journée validée 🔥"
                  : "Journée déjà validée aujourd’hui"}
              </p>
            </div>

            {finalLearningState && (
              <div className="rounded-lg border p-4">
                <p className="font-medium">
                  Progression
                </p>

                <p className="mt-2 text-sm text-muted-foreground">
                  {getStateLabel(finalLearningState.state)}
                </p>
              </div>
            )}

            <Button
              className="w-full"
              onClick={() => {
                window.location.href =
                  sessionId
                    ? `/express/continue?sessionId=${encodeURIComponent(
                        sessionId,
                      )}`
                    : "/protected";
              }}
            >
              {sessionId
                ? "Continuer la session"
                : "Terminer"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // -------------------------------------------------------
  // Current interaction
  // -------------------------------------------------------

  const interaction =
    currentStep.interaction;

  const progress =
    ((currentIndex + 1) /
      steps.length) *
    100;

  const canSubmit =
    interaction?.interactionType ===
    "qcm"
      ? selectedOption !==
        null
      : interaction
            ?.interactionType ===
          "true_false"
        ? booleanAnswer !==
          null
        : interaction
              ?.interactionType ===
            "short_answer"
          ? shortAnswer
              .trim()
              .length > 0
          : false;

  // -------------------------------------------------------
  // Submit attempt
  // -------------------------------------------------------

  async function submitAnswer(
    override?: {
      selectedOption?: string;
      booleanAnswer?: boolean;
      shortAnswer?: string;
    },
  ) {
    const resolvedSelectedOption =
      override?.selectedOption ??
      selectedOption;

    const resolvedBooleanAnswer =
      override?.booleanAnswer ??
      booleanAnswer;

    const resolvedShortAnswer =
      override?.shortAnswer ??
      shortAnswer;

    const resolvedCanSubmit =
      interaction?.interactionType ===
      "qcm"
        ? resolvedSelectedOption !==
          null
        : interaction
              ?.interactionType ===
            "true_false"
          ? resolvedBooleanAnswer !==
            null
          : interaction
                ?.interactionType ===
              "short_answer"
            ? resolvedShortAnswer
                .trim()
                .length >
              0
            : false;

    if (
      !interaction ||
      !resolvedCanSubmit ||
      isLoading ||
      result ||
      !missionRunId
    ) {
      return;
    }

    setIsLoading(
      true,
    );

    setError(
      null,
    );

    try {
      let answerPayload:
        | {
            selected_option:
              string;
          }
        | {
            value:
              boolean;
          }
        | {
            value:
              string;
          };

      switch (
        interaction
          .interactionType
      ) {
        case "qcm":
          answerPayload = {
            selected_option:
              resolvedSelectedOption!,
          };

          break;

        case "true_false":
          answerPayload = {
            value:
              resolvedBooleanAnswer!,
          };

          break;

        case "short_answer":
          answerPayload = {
            value:
              resolvedShortAnswer.trim(),
          };

          break;
      }

      const responseTimeMs =
        Date.now() -
        startedAtRef.current;

      const response =
        await fetch(
          "/api/attempts",
          {
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                interactionId:
                  interaction.id,

                answerPayload,

                responseTimeMs,

                hintUsed:
                  false,

                missionRunId,

                missionStepId:
                  currentStep.id,
              }),
          },
        );

      const data =
        (await response.json()) as
          | AttemptResponse
          | {
              error?: string;
            };

      if (!response.ok) {
        throw new Error(
          "Impossible de valider la réponse. Réessaie dans un instant.",
        );
      }

      const attempt =
        data as AttemptResponse;

      setResult(
        attempt,
      );

      setAttemptResults(
        (previous) => [
          ...previous,
          attempt,
        ],
      );

      // Correct answer:
      // briefly show feedback,
      // then automatically advance.
      if (
        attempt.isCorrect
      ) {
        await new Promise<void>(
          (resolve) => {
            window.setTimeout(
              resolve,
              900,
            );
          },
        );

        if (
          currentIndex ===
          steps.length - 1
        ) {
          await completeMission();
        } else {
          goNext();
        }
      }
    } catch (err) {
      console.error("Mission request failed", err);
      setError("Impossible de valider la réponse. Réessaie dans un instant.");
    } finally {
      setIsLoading(
        false,
      );
    }
  }

  return (
    <div className="space-y-6">
      {sessionContext && <ExpressMissionContext context={sessionContext} />}

      {/* Header */}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">
              {mission.title}
            </p>

            <p className="text-xs text-muted-foreground">
              Étape{" "}
              {currentIndex + 1} /{" "}
              {steps.length}
            </p>
          </div>

          <span className="text-sm font-medium">
            {
              ROLE_LABELS[
                currentStep.role
              ]
            }
          </span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-foreground transition-all"
            style={{
              width:
                `${progress}%`,
            }}
          />
        </div>
      </div>

      {/* Discovery */}

      {currentStep.role ===
        "discovery" && (
        <Card>
          <CardHeader>
            {currentStep
              .publicPayload
              .eyebrow && (
              <CardDescription>
                {
                  currentStep
                    .publicPayload
                    .eyebrow
                }
              </CardDescription>
            )}

            <CardTitle className="text-3xl">
              {
                currentStep
                  .publicPayload
                  .title
              }
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            <p className="leading-7 text-muted-foreground">
              {
                currentStep
                  .publicPayload
                  .body
              }
            </p>

            <Button
              className="w-full"
              onClick={
                goNext
              }
            >
              Continuer
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Interaction */}

      {currentStep.role !==
        "discovery" &&
        interaction && (
          <Card>
            <CardHeader>
              <CardDescription>
                {interaction.interactionType === "short_answer" ? "Écris ta réponse" : "Choisis ta réponse"}
              </CardDescription>

              <CardTitle className="text-2xl">
                {
                  interaction
                    .prompt
                }
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-5">
              {/* QCM */}

              {interaction
                .interactionType ===
                "qcm" && (
                <div className="grid gap-3">
                  {(
                    interaction
                      .publicPayload
                      .options ??
                    []
                  ).map(
                    (option) => (
                      <Button
                        key={
                          option.id
                        }
                        type="button"
                        variant={
                          selectedOption ===
                          option.id
                            ? "default"
                            : "outline"
                        }
                        className="h-auto justify-start whitespace-normal break-words px-4 py-4 text-left"
                        disabled={
                          Boolean(
                            result,
                          ) ||
                          isLoading
                        }
                        onClick={() => {
                          setSelectedOption(
                            option.id,
                          );

                          void submitAnswer(
                            {
                              selectedOption:
                                option.id,
                            },
                          );
                        }}
                      >
                        {
                          option.label
                        }
                      </Button>
                    ),
                  )}
                </div>
              )}

              {/* True / False */}

              {interaction
                .interactionType ===
                "true_false" && (
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant={
                      booleanAnswer ===
                      true
                        ? "default"
                        : "outline"
                    }
                    disabled={
                      Boolean(
                        result,
                      ) ||
                      isLoading
                    }
                    onClick={() => {
                      setBooleanAnswer(
                        true,
                      );

                      void submitAnswer(
                        {
                          booleanAnswer:
                            true,
                        },
                      );
                    }}
                  >
                    Vrai
                  </Button>

                  <Button
                    type="button"
                    variant={
                      booleanAnswer ===
                      false
                        ? "default"
                        : "outline"
                    }
                    disabled={
                      Boolean(
                        result,
                      ) ||
                      isLoading
                    }
                    onClick={() => {
                      setBooleanAnswer(
                        false,
                      );

                      void submitAnswer(
                        {
                          booleanAnswer:
                            false,
                        },
                      );
                    }}
                  >
                    Faux
                  </Button>
                </div>
              )}

              {/* Short answer */}

              {interaction
                .interactionType ===
                "short_answer" && (
                <Input
                  value={
                    shortAnswer
                  }
                  disabled={
                    Boolean(
                      result,
                    ) ||
                    isLoading
                  }
                  placeholder={
                    interaction
                      .publicPayload
                      .placeholder ??
                    "Ta réponse..."
                  }
                  onChange={(
                    event,
                  ) =>
                    setShortAnswer(
                      event
                        .target
                        .value,
                    )
                  }
                  onKeyDown={(
                    event,
                  ) => {
                    if (
                      event.key ===
                        "Enter" &&
                      canSubmit &&
                      !result &&
                      !isLoading
                    ) {
                      void submitAnswer();
                    }
                  }}
                />
              )}

              {!result &&
                interaction
                  .interactionType ===
                  "short_answer" && (
                  <Button
                    className="w-full"
                    disabled={
                      !canSubmit ||
                      isLoading
                    }
                    onClick={() => {
                      void submitAnswer();
                    }}
                  >
                    {isLoading
                      ? "Validation..."
                      : "Valider"}
                  </Button>
                )}

              {error && (
                <p className="text-sm text-red-500">
                  {error}
                </p>
              )}

              {/* Feedback */}

              {result && (
                <div className="space-y-4 rounded-lg border p-4">
                  <p className="text-lg font-semibold">
                    {result.isCorrect
                      ? "✅ Bonne réponse"
                      : "❌ Pas encore"}
                  </p>

                  {result
                    .explanation && (
                    <p className="text-sm leading-6 text-muted-foreground">
                      {
                        result
                          .explanation
                      }
                    </p>
                  )}

                  {result
                    .learningState && (
                    <div className="border-t pt-3">
                      <p className="text-sm">
                        {getStateLabel(
                          result
                            .learningState
                            .state,
                        )}
                      </p>
                    </div>
                  )}

                  {result.isCorrect && (
                    <p className="text-xs text-muted-foreground">
                      Suite...
                    </p>
                  )}

                  {result.isCorrect && error && (
                    <Button className="w-full" disabled={isCompleting}
                      onClick={() => { void completeMission(); }}>
                      {isCompleting ? "Finalisation..." : "Réessayer de terminer la mission"}
                    </Button>
                  )}

                  {!result.isCorrect && (
                    <Button
                      className="w-full"
                      disabled={
                        isCompleting
                      }
                      onClick={() => {
                        if (
                          currentIndex ===
                          steps.length -
                            1
                        ) {
                          void completeMission();
                        } else {
                          goNext();
                        }
                      }}
                    >
                      {currentIndex ===
                      steps.length - 1
                        ? isCompleting
                          ? "Finalisation..."
                          : sessionId
                            ? "Continuer la session"
                            : "Voir mes résultats"
                        : "Continuer"}
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}
    </div>
  );
}