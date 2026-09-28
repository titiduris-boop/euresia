"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  Button,
} from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Domain = {
  id: string;
  name: string;
};

type QcmOption = {
  id: string;
  label: string;
};

type DiagnosticInteraction = {
  id: string;

  interactionType?:
    string;

  interaction_type?:
    string;

  prompt:
    string;

  publicPayload?:
    {
      options?: QcmOption[];
    } | null;

  public_payload?:
    {
      options?: QcmOption[];
    } | null;

  baseDifficulty?:
    number;

  base_difficulty?:
    number;
};

type DiagnosticItem = {
  id: string;
  position: number;
  domainId?: string;
  domain_id?: string;

  targetDifficulty?:
    number | null;

  target_difficulty?:
    number | null;

  selectionReason?:
    string | null;

  selection_reason?:
    string | null;

  interaction:
    DiagnosticInteraction;
};

type DiagnosticStartResponse = {
  diagnosticRunId:
    string;

  targetQuestionCount:
    number;

  answeredCount:
    number;

  resumed:
    boolean;

  item:
    DiagnosticItem;
};

type DiagnosticProgress = {
  answeredCount:
    number;

  targetQuestionCount:
    number;

  completed:
    boolean;

  completedAt:
    string | null;
};

type AttemptResponse = {
  attemptId:
    string;

  attemptCreated:
    boolean;

  isCorrect:
    boolean;

  explanation:
    string | null;

  diagnosticRunId:
    string | null;

  diagnosticItemId:
    string | null;

  diagnosticProgress:
    DiagnosticProgress | null;
};

type Props = {
  domains:
    Domain[];
};

function getInteractionType(
  interaction:
    DiagnosticInteraction,
) {
  return (
    interaction.interactionType ??
    interaction.interaction_type ??
    ""
  );
}

function getPublicPayload(
  interaction:
    DiagnosticInteraction,
) {
  return (
    interaction.publicPayload ??
    interaction.public_payload ??
    null
  );
}

function getDomainId(
  item:
    DiagnosticItem,
) {
  return (
    item.domainId ??
    item.domain_id ??
    null
  );
}

export function DiagnosticRunner({
  domains,
}: Props) {
  const router =
    useRouter();

  const startRequested =
    useRef(false);

  const questionStartedAt =
    useRef(
      Date.now(),
    );

  const [
    diagnostic,
    setDiagnostic,
  ] =
    useState<
      DiagnosticStartResponse | null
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
    feedback,
    setFeedback,
  ] =
    useState<
      AttemptResponse | null
    >(null);

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    submitting,
    setSubmitting,
  ] =
    useState(false);

  const [
    error,
    setError,
  ] =
    useState<
      string | null
    >(null);

  const [
    completed,
    setCompleted,
  ] =
    useState(false);

  async function loadQuestion() {
    setLoading(true);
    setError(null);
    setFeedback(null);

    setSelectedOption(
      null,
    );

    setBooleanAnswer(
      null,
    );

    setShortAnswer(
      "",
    );

    try {
      const response =
        await fetch(
          "/api/diagnostic/start",
          {
            method:
              "POST",
          },
        );

      const result =
        await response.json();

      if (
        !response.ok
      ) {
        throw new Error(
          result.error ??
            "Unable to load Diagnostic",
        );
      }

      setDiagnostic(
        result,
      );

      questionStartedAt.current =
        Date.now();
    } catch (loadError) {
      console.error(
        loadError,
      );

      setError(
        "Impossible de charger le diagnostic.",
      );
    } finally {
      setLoading(
        false,
      );
    }
  }

  useEffect(() => {
    if (
      startRequested.current
    ) {
      return;
    }

    startRequested.current =
      true;

    void loadQuestion();
  }, []);

  if (
    loading &&
    !diagnostic
  ) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl items-center px-5 py-10">
        <p className="text-sm text-muted-foreground">
          Préparation de ton diagnostic...
        </p>
      </main>
    );
  }

  if (
    error &&
    !diagnostic
  ) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl items-center px-5 py-10">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>
              Diagnostic indisponible
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              {error}
            </p>

            <Button
              onClick={() =>
                void loadQuestion()
              }
            >
              Réessayer
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (
    completed
  ) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl items-center px-5 py-10">
        <Card className="w-full">
          <CardHeader>
            <p className="text-sm text-muted-foreground">
              Diagnostic terminé
            </p>

            <CardTitle className="text-3xl">
              Ton profil est prêt.
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-5">
            <p className="text-muted-foreground">
              Culture Point G dispose
              maintenant de ses premières
              estimations sur ton niveau.
            </p>

            <Button
              className="w-full"
              size="lg"
              onClick={() => {
                router.push(
                  "/diagnostic/result",
                );
                router.refresh();
              }}
            >
              Voir mon profil
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              Le vrai écran de résultat
              détaillé arrivera au
              Checkpoint 18D.
            </p>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (!diagnostic) {
    return null;
  }

  // Capture stable value for async callbacks.
// TypeScript can safely keep this narrowed as non-null.
const currentDiagnostic =
  diagnostic;

const item =
  currentDiagnostic.item;

  const interaction =
    item.interaction;

  const interactionType =
    getInteractionType(
      interaction,
    );

  const publicPayload =
    getPublicPayload(
      interaction,
    );

  const options =
    publicPayload?.options ??
    [];

  const domainId =
    getDomainId(
      item,
    );

  const domainName =
    domains.find(
      (domain) =>
        domain.id ===
        domainId,
    )?.name ??
    "Culture générale";

  const progress =
    Math.min(
      100,
      Math.max(
        0,
        (
          currentDiagnostic.answeredCount /
          currentDiagnostic.targetQuestionCount
        ) *
          100,
      ),
    );

  const hasAnswer =
    interactionType ===
    "qcm"
      ? selectedOption !==
        null
      : interactionType ===
          "true_false"
        ? booleanAnswer !==
          null
        : interactionType ===
            "short_answer"
          ? shortAnswer.trim()
              .length > 0
          : false;

  async function submitAnswer() {
    if (
      submitting ||
      feedback ||
      !hasAnswer
    ) {
      return;
    }

    let answerPayload:
      Record<
        string,
        unknown
      >;

    if (
      interactionType ===
      "qcm"
    ) {
      answerPayload = {
        selected_option:
          selectedOption,
      };
    } else if (
      interactionType ===
      "true_false"
    ) {
      answerPayload = {
        value:
          booleanAnswer,
      };
    } else if (
      interactionType ===
      "short_answer"
    ) {
      answerPayload = {
        value:
          shortAnswer,
      };
    } else {
      setError(
        "Type de question non pris en charge.",
      );

      return;
    }

    setSubmitting(
      true,
    );

    setError(
      null,
    );

    try {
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

                diagnosticRunId:
  currentDiagnostic.diagnosticRunId,

                diagnosticItemId:
                  item.id,

                answerPayload,

                hintUsed:
                  false,

                responseTimeMs:
                  Math.max(
                    0,
                    Date.now() -
                      questionStartedAt.current,
                  ),
              }),
          },
        );

      const result =
        await response.json();

      if (
        !response.ok
      ) {
        throw new Error(
          result.error ??
            "Unable to answer Diagnostic",
        );
      }

      const attemptResult =
        result as AttemptResponse;

      setFeedback(
        attemptResult,
      );

      if (
        attemptResult
          .diagnosticProgress
          ?.completed
      ) {
        // We keep feedback visible first.
        // "Continuer" will display completion screen.
      }
    } catch (submitError) {
      console.error(
        submitError,
      );

      setError(
        "Impossible d'enregistrer ta réponse. Réessaie.",
      );
    } finally {
      setSubmitting(
        false,
      );
    }
  }

  async function continueDiagnostic() {
    if (
      feedback
        ?.diagnosticProgress
        ?.completed
    ) {
      setCompleted(
        true,
      );

      return;
    }

    await loadQuestion();
  }

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-5 py-10">
      <div className="space-y-6">

        {/* Header */}

        <div>
          <div className="flex items-center justify-between text-sm">
            <p className="font-medium">
              Diagnostic Culture Point G
            </p>

            <p className="text-muted-foreground">
              {
                item.position
              }
              {" / "}
              {
                diagnostic.targetQuestionCount
              }
            </p>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-foreground transition-all"
              style={{
                width: `${progress}%`,
              }}
            />
          </div>
        </div>

        {/* Question */}

        <Card>
          <CardHeader>
            <p className="text-sm text-muted-foreground">
              {domainName}
            </p>

            <CardTitle className="text-2xl leading-snug">
              {
                interaction.prompt
              }
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-5">

            {/* QCM */}

            {interactionType ===
              "qcm" && (
              <div className="space-y-3">
                {options.map(
                  (
                    option,
                  ) => {
                    const selected =
                      selectedOption ===
                      option.id;

                    return (
                      <button
                        key={
                          option.id
                        }
                        type="button"
                        disabled={
                          Boolean(
                            feedback,
                          )
                        }
                        onClick={() => {
                          setSelectedOption(
                            option.id,
                          );

                          setError(
                            null,
                          );
                        }}
                        className={[
                          "w-full rounded-xl border p-4 text-left transition",
                          selected
                            ? "border-foreground bg-muted"
                            : "hover:bg-muted/50",
                          feedback
                            ? "cursor-default"
                            : "",
                        ].join(
                          " ",
                        )}
                      >
                        <span className="font-medium">
                          {
                            option.label
                          }
                        </span>
                      </button>
                    );
                  },
                )}
              </div>
            )}

            {/* True / False */}

            {interactionType ===
              "true_false" && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={
                    Boolean(
                      feedback,
                    )
                  }
                  onClick={() => {
                    setBooleanAnswer(
                      true,
                    );
                    setError(
                      null,
                    );
                  }}
                  className={[
                    "rounded-xl border p-5 font-semibold transition",
                    booleanAnswer ===
                    true
                      ? "border-foreground bg-muted"
                      : "hover:bg-muted/50",
                  ].join(
                    " ",
                  )}
                >
                  Vrai
                </button>

                <button
                  type="button"
                  disabled={
                    Boolean(
                      feedback,
                    )
                  }
                  onClick={() => {
                    setBooleanAnswer(
                      false,
                    );
                    setError(
                      null,
                    );
                  }}
                  className={[
                    "rounded-xl border p-5 font-semibold transition",
                    booleanAnswer ===
                    false
                      ? "border-foreground bg-muted"
                      : "hover:bg-muted/50",
                  ].join(
                    " ",
                  )}
                >
                  Faux
                </button>
              </div>
            )}

            {/* Short answer */}

            {interactionType ===
              "short_answer" && (
              <input
                type="text"
                value={
                  shortAnswer
                }
                disabled={
                  Boolean(
                    feedback,
                  )
                }
                onChange={(
                  event,
                ) => {
                  setShortAnswer(
                    event.target
                      .value,
                  );

                  setError(
                    null,
                  );
                }}
                onKeyDown={(
                  event,
                ) => {
                  if (
                    event.key ===
                      "Enter" &&
                    hasAnswer &&
                    !feedback
                  ) {
                    void submitAnswer();
                  }
                }}
                placeholder="Ta réponse..."
                className="w-full rounded-xl border bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
              />
            )}

            {/* Feedback */}

            {feedback && (
              <div className="rounded-xl border p-4">
                <p className="text-lg font-semibold">
                  {feedback.isCorrect
                    ? "✅ Bonne réponse"
                    : "❌ Pas cette fois"}
                </p>

                {feedback.explanation && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {
                      feedback.explanation
                    }
                  </p>
                )}

                <p className="mt-3 text-xs text-muted-foreground">
                  {
                    feedback
                      .diagnosticProgress
                      ?.answeredCount ??
                    diagnostic.answeredCount
                  }
                  {" / "}
                  {
                    diagnostic.targetQuestionCount
                  }
                  {" réponses enregistrées"}
                </p>
              </div>
            )}

            {error && (
              <p className="text-sm text-destructive">
                {error}
              </p>
            )}

            {/* CTA */}

            {!feedback ? (
              <Button
                className="w-full"
                size="lg"
                disabled={
                  !hasAnswer ||
                  submitting
                }
                onClick={() =>
                  void submitAnswer()
                }
              >
                {submitting
                  ? "Validation..."
                  : "Valider"}
              </Button>
            ) : (
              <Button
                className="w-full"
                size="lg"
                disabled={
                  loading
                }
                onClick={() =>
                  void continueDiagnostic()
                }
              >
                {feedback
                  .diagnosticProgress
                  ?.completed
                  ? "Voir mon profil"
                  : loading
                    ? "Chargement..."
                    : "Continuer"}
              </Button>
            )}

          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Réponds naturellement : le
          diagnostic adapte progressivement
          la difficulté à ton niveau.
        </p>

      </div>
    </main>
  );
}