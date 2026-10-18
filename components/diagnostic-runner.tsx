"use client";

import { ReportQuestionV1 } from "@/components/learning/report-question-v1";
import { APP_NAME } from "@/lib/config/app-config";

import { Check, X, Circle } from "lucide-react";
import { Input } from "@/components/ui/input";
import Link from 'next/link';
import { DomainNameIconV1 } from "@/components/design/domain-name-icon-v1";

import {
  useEffect,
  useCallback,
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
  kind?: 'initial' | 'deep';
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
  kind = 'initial',
}: Props) {
  const router =
    useRouter();

  const startRequested =
    useRef(false);
  const submitPending = useRef(false);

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

  const loadQuestion = useCallback(async () => {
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
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ kind }),
            signal: AbortSignal.timeout(20_000),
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

      if (result.completed) { router.replace(kind === 'deep' ? '/jeu/profil/analyse/resultat' : '/diagnostic/result'); return; }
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
        "Analyse temporairement indisponible. Ta progression reste enregistrée.",
      );
    } finally {
      setLoading(
        false,
      );
    }
  }, [kind, router]);

  useEffect(() => {
    if (
      startRequested.current
    ) {
      return;
    }

    startRequested.current =
      true;

    void loadQuestion();
  }, [loadQuestion]);

  if (
    loading &&
    !diagnostic
  ) {
    return (
      <main className="mx-auto flex min-h-screen max-w-[800px] items-center px-4 py-5 text-sm sm:px-6">
        <p role="status" className="text-sm text-muted-foreground">
          Préparation de tes questions…
        </p>
      </main>
    );
  }

  if (
    error &&
    !diagnostic
  ) {
    return (
      <main className="mx-auto flex min-h-screen max-w-[800px] items-center px-4 py-5 text-sm sm:px-6">
        <Card className="w-full">
          <CardHeader className="p-4">
            <CardTitle>
              Analyse indisponible
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4 px-4 pb-4">
            <p role="alert" className="text-muted-foreground">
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
      <main className="mx-auto flex min-h-screen max-w-[800px] items-center px-4 py-5 text-sm sm:px-6">
        <Card className="w-full">
          <CardHeader className="p-4">
            <p className="text-sm text-muted-foreground">
              Analyse terminée
            </p>

            <CardTitle className="text-3xl">
              Ton profil est prêt.
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4 px-4 pb-4">
            <p className="text-muted-foreground">
              {APP_NAME} dispose
              maintenant de ses premières
              estimations sur ton niveau.
            </p>

            <Button
              className="w-full"
              size="lg"
              onClick={() => {
                router.push(
                  kind === 'deep' ? '/jeu/profil/analyse/resultat' : '/diagnostic/result',
                );
                router.refresh();
              }}
            >
              Voir les résultats
            </Button>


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

  async function submitAnswer(unknownAnswer = false) {
    if (
      submitting || submitPending.current ||
      feedback ||
      (!hasAnswer && !unknownAnswer)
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
          unknownAnswer ? 'Je ne sais pas encore' : shortAnswer,
      };
    } else {
      setError(
        "Type de question non pris en charge.",
      );

      return;
    }

    submitPending.current = true;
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
            signal: AbortSignal.timeout(20_000),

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
      submitPending.current = false;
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
    <main className="mx-auto min-h-screen max-w-[800px] px-4 py-5 text-sm sm:px-6">
      <div className="space-y-4">

        {/* Header */}

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <h1 className="text-[28px] font-bold leading-tight">{kind === 'deep' ? 'Analyse approfondie' : 'Analyse succincte'} — {diagnostic.targetQuestionCount} questions</h1>

            <p className="text-muted-foreground">
              Question {
                item.position
              }
              {" / "}
              {
                diagnostic.targetQuestionCount
              }
            </p>
          </div>

          <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Réponses enregistrées" aria-valuenow={diagnostic.answeredCount} aria-valuemin={0} aria-valuemax={diagnostic.targetQuestionCount}>
            <div
              className="h-full bg-primary transition-[width] [transition-duration:var(--motion-normal)] motion-reduce:transition-none"
              style={{
                width: `${progress}%`,
              }}
            />
          </div>
        </div>

        <p className="text-sm text-muted-foreground">{kind === 'deep' ? '30 questions inédites pour une nouvelle photographie de tes connaissances. Ton score officiel V4 reste calculé à partir des missions vérifiées.' : 'On commence en douceur : 10 questions faciles pour découvrir tes connaissances. Ce n’est pas un examen !'}</p>
        <Button asChild variant="ghost" className="min-h-11"><Link href={kind === 'deep' ? '/jeu/profil' : '/diagnostic/pause'}>Reprendre plus tard</Link></Button>

        {/* Question */}

        <Card>
          <CardHeader className="p-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground"><DomainNameIconV1 name={domainName} />{domainName}</div>

            <CardTitle className="text-xl leading-snug">
              {
                interaction.prompt
              }
            </CardTitle>
            <ReportQuestionV1 key={item.id} source="diagnostic" sourceId={item.id} />
          </CardHeader>

          <CardContent className="space-y-4 px-4 pb-4">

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
                        aria-pressed={selected}
                        data-selected={selected}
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
                          "product-answer-v1 flex min-h-11 w-full items-center gap-3 rounded-control border bg-card p-3 text-left disabled:opacity-60",
                          selected
                            ? "border-primary bg-primary/5"
                            : "hover:bg-muted/50",
                          feedback
                            ? "cursor-default"
                            : "",
                        ].join(
                          " ",
                        )}
                      >
                        <Circle aria-hidden="true" className="size-4 shrink-0" /><span className="font-medium">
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
                  aria-pressed={booleanAnswer === true}
                  data-selected={booleanAnswer === true}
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
                    "product-answer-v1 flex min-h-11 items-center justify-center gap-2 rounded-control border bg-card p-3 font-semibold disabled:opacity-60",
                    booleanAnswer ===
                    true
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted/50",
                  ].join(
                    " ",
                  )}
                >
                  <Circle aria-hidden="true" className="size-4" /> Vrai
                </button>

                <button
                  type="button"
                  aria-pressed={booleanAnswer === false}
                  data-selected={booleanAnswer === false}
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
                    "product-answer-v1 flex min-h-11 items-center justify-center gap-2 rounded-control border bg-card p-3 font-semibold disabled:opacity-60",
                    booleanAnswer ===
                    false
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted/50",
                  ].join(
                    " ",
                  )}
                >
                  <Circle aria-hidden="true" className="size-4" /> Faux
                </button>
              </div>
            )}

            {/* Short answer */}

            {interactionType ===
              "short_answer" && (
              <Input
                id="diagnostic-short-answer"
                aria-label={interaction.prompt}
                type="text"
                autoComplete="off"
                name="quiz-answer"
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
                placeholder="Ta réponse…"
                className="text-[15px]"
              />
            )}

            {kind === 'initial' && interactionType === 'short_answer' && !feedback && (
              <Button type="button" variant="ghost" className="min-h-11 w-full"
                disabled={submitting} onClick={() => void submitAnswer(true)}>
                Je ne sais pas encore — découvrir la réponse
              </Button>
            )}

            {/* Feedback */}

            {feedback && (
              <div role="status" aria-live="polite" className="product-feedback-v1 rounded-control border p-4" data-correct={feedback.isCorrect}>
                <p className="flex items-center gap-2 text-lg font-semibold">
                  {feedback.isCorrect ? <Check aria-hidden="true" className="size-5" /> : <X aria-hidden="true" className="size-5" />}
                  {feedback.isCorrect
                    ? "Bonne réponse"
                    : kind === "initial" ? "Une notion à découvrir !" : "Pas tout à fait"}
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
              <p role="alert" className="text-sm text-destructive">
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
                  ? "Validation…"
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
                    ? "Chargement…"
                    : "Continuer"}
              </Button>
            )}

          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Pas besoin de tout savoir : le but est simplement d’adapter tes premières missions.
        </p>

      </div>
    </main>
  );
}
