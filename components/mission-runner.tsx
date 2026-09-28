"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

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

  interaction: Interaction | null;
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

  learningState:
    | LearningState
    | null;
};

type Props = {
  mission: Mission;
  steps: MissionRunnerStep[];
};

const ROLE_LABELS: Record<
  MissionRole,
  string
> = {
  discovery: "Découverte",
  comprehension: "Compréhension",
  reactivation: "Réactivation",
  challenge: "Challenge",
};

function getStateLabel(
  state: LearningState["state"],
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
}: Props) {
  const [
    currentIndex,
    setCurrentIndex,
  ] = useState(0);

  const [
    isFinished,
    setIsFinished,
  ] = useState(false);

  const [
    selectedOption,
    setSelectedOption,
  ] = useState<string | null>(
    null,
  );

  const [
    booleanAnswer,
    setBooleanAnswer,
  ] = useState<boolean | null>(
    null,
  );

  const [
    shortAnswer,
    setShortAnswer,
  ] = useState("");

  const [
    result,
    setResult,
  ] =
    useState<AttemptResponse | null>(
      null,
    );

  const [
    attemptResults,
    setAttemptResults,
  ] = useState<AttemptResponse[]>(
    [],
  );

  const [
    isLoading,
    setIsLoading,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState<string | null>(
    null,
  );

  const startedAtRef =
    useRef<number>(Date.now());

  const currentStep =
    steps[currentIndex];

  // Reset interaction state whenever
  // the player moves to a new step.
  useEffect(() => {
    setSelectedOption(null);
    setBooleanAnswer(null);
    setShortAnswer("");
    setResult(null);
    setError(null);

    startedAtRef.current =
      Date.now();
  }, [currentIndex]);

  if (!currentStep) {
    return (
      <p>
        Cette mission ne contient aucune
        étape.
      </p>
    );
  }

  function goNext() {
    if (
      currentIndex >=
      steps.length - 1
    ) {
      setIsFinished(true);
      return;
    }

    setCurrentIndex(
      (index) => index + 1,
    );
  }

  // -------------------------------------------------------
  // Mission completed
  // -------------------------------------------------------

  if (isFinished) {
    const correctAnswers =
      attemptResults.filter(
        (attempt) =>
          attempt.isCorrect,
      ).length;

    const totalAnswers =
      attemptResults.length;

    const finalLearningState =
      [...attemptResults]
        .reverse()
        .find(
          (attempt) =>
            attempt.learningState,
        )?.learningState ?? null;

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
                  {correctAnswers}/
                  {totalAnswers}
                </p>
              </div>

              <div className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">
                  Connaissance
                </p>

                <p className="mt-1 font-semibold">
                  {finalLearningState
                    ? getStateLabel(
                        finalLearningState.state,
                      )
                    : "—"}
                </p>
              </div>
            </div>

            {finalLearningState && (
              <div className="rounded-lg border p-4">
                <p className="font-medium">
                  Progression
                </p>

                <p className="mt-2 text-sm text-muted-foreground">
                  Mastery dev :{" "}
                  {Math.round(
                    finalLearningState.mastery *
                      100,
                  )}
                  %
                  {" · "}
                  Confidence dev :{" "}
                  {Math.round(
                    finalLearningState.confidence *
                      100,
                  )}
                  %
                </p>
              </div>
            )}

            <p className="text-sm text-muted-foreground">
              Les récompenses XP seront
              ajoutées lorsqu'elles seront
              persistées côté serveur.
            </p>

            <Button
              className="w-full"
              onClick={() => {
                window.location.href =
                  "/protected";
              }}
            >
              Terminer
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // -------------------------------------------------------
  // Header + progress
  // -------------------------------------------------------

  const progress =
    ((currentIndex + 1) /
      steps.length) *
    100;

  const interaction =
    currentStep.interaction;

  const canSubmit =
    interaction?.interactionType ===
    "qcm"
      ? selectedOption !== null
      : interaction?.interactionType ===
          "true_false"
        ? booleanAnswer !== null
        : interaction?.interactionType ===
            "short_answer"
          ? shortAnswer.trim().length > 0
          : false;

  async function submitAnswer() {
    if (
      !interaction ||
      !canSubmit ||
      isLoading ||
      result
    ) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      let answerPayload:
        | {
            selected_option: string;
          }
        | {
            value: boolean;
          }
        | {
            value: string;
          };

      switch (
        interaction.interactionType
      ) {
        case "qcm":
          answerPayload = {
            selected_option:
              selectedOption!,
          };
          break;

        case "true_false":
          answerPayload = {
            value: booleanAnswer!,
          };
          break;

        case "short_answer":
          answerPayload = {
            value:
              shortAnswer.trim(),
          };
          break;
      }

      const responseTimeMs =
        Date.now() -
        startedAtRef.current;

      const response = await fetch(
        "/api/attempts",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            interactionId:
              interaction.id,

            answerPayload,

            responseTimeMs,

            hintUsed: false,

            attemptNumber: 1,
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
          "error" in data &&
            data.error
            ? data.error
            : "Impossible de valider la réponse",
        );
      }

      const attempt =
        data as AttemptResponse;

      setResult(attempt);

      setAttemptResults(
        (previous) => [
          ...previous,
          attempt,
        ],
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Mission header */}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">
              {mission.title}
            </p>

            <p className="text-xs text-muted-foreground">
              Étape {currentIndex + 1} /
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
              width: `${progress}%`,
            }}
          />
        </div>
      </div>

      {/* Discovery */}

      {currentStep.role ===
        "discovery" && (
        <Card>
          <CardHeader>
            {currentStep.publicPayload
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
                  .publicPayload.title
              }
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            <p className="leading-7 text-muted-foreground">
              {
                currentStep
                  .publicPayload.body
              }
            </p>

            <Button
              className="w-full"
              onClick={goNext}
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
                Difficulté{" "}
                {
                  interaction.baseDifficulty
                }
              </CardDescription>

              <CardTitle className="text-2xl">
                {interaction.prompt}
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-5">
              {/* QCM */}

              {interaction.interactionType ===
                "qcm" && (
                <div className="grid gap-3">
                  {(
                    interaction
                      .publicPayload
                      .options ?? []
                  ).map((option) => (
                    <Button
                      key={option.id}
                      type="button"
                      variant={
                        selectedOption ===
                        option.id
                          ? "default"
                          : "outline"
                      }
                      className="h-auto justify-start px-4 py-4 text-left"
                      disabled={Boolean(
                        result,
                      )}
                      onClick={() =>
                        setSelectedOption(
                          option.id,
                        )
                      }
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              )}

              {/* True / False */}

              {interaction.interactionType ===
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
                    disabled={Boolean(
                      result,
                    )}
                    onClick={() =>
                      setBooleanAnswer(
                        true,
                      )
                    }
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
                    disabled={Boolean(
                      result,
                    )}
                    onClick={() =>
                      setBooleanAnswer(
                        false,
                      )
                    }
                  >
                    Faux
                  </Button>
                </div>
              )}

              {/* Short answer */}

              {interaction.interactionType ===
                "short_answer" && (
                <Input
                  value={shortAnswer}
                  disabled={Boolean(result)}
                  placeholder={
                    interaction
                      .publicPayload
                      .placeholder ??
                    "Ta réponse..."
                  }
                  onChange={(event) =>
                    setShortAnswer(
                      event.target
                        .value,
                    )
                  }
                  onKeyDown={(event) => {
                    if (
                      event.key ===
                        "Enter" &&
                      canSubmit &&
                      !result
                    ) {
                      void submitAnswer();
                    }
                  }}
                />
              )}

              {/* Submit */}

              {!result && (
                <Button
                  className="w-full"
                  disabled={
                    !canSubmit ||
                    isLoading
                  }
                  onClick={
                    submitAnswer
                  }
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

                  {result.explanation && (
                    <p className="text-sm leading-6 text-muted-foreground">
                      {
                        result.explanation
                      }
                    </p>
                  )}

                  {result.learningState && (
                    <div className="border-t pt-3">
                      <p className="text-sm">
                        {
                          getStateLabel(
                            result
                              .learningState
                              .state,
                          )
                        }
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Mastery dev :{" "}
                        {Math.round(
                          result
                            .learningState
                            .mastery *
                            100,
                        )}
                        %
                        {" · "}
                        Confidence dev :{" "}
                        {Math.round(
                          result
                            .learningState
                            .confidence *
                            100,
                        )}
                        %
                      </p>
                    </div>
                  )}

                  <Button
                    className="w-full"
                    onClick={goNext}
                  >
                    {currentIndex ===
                    steps.length - 1
                      ? "Voir mes résultats"
                      : "Continuer"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
    </div>
  );
}