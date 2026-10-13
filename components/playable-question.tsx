"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Option = {
  id: string;
  label: string;
};

type LearningState = {
  mastery: number;
  confidence: number;
  state: "learning" | "fragile" | "mastered";
  nextReviewAt: string;
};

type AttemptResponse = {
  attemptId: string;
  isCorrect: boolean;
  explanation: string | null;
  learningState: LearningState | null;
};

type Props = {
  interactionId: string;
  presentationId?: string;
  prompt: string;
  options: Option[];
};

export function PlayableQuestion({
  interactionId,
  presentationId,
  prompt,
  options,
}: Props) {
  const [selectedOption, setSelectedOption] =
    useState<string | null>(null);

  const [result, setResult] =
    useState<AttemptResponse | null>(null);

  const [isLoading, setIsLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [startedAt] = useState(() => Date.now());
  const answerPending = useRef(false);

  async function submitAnswer() {
    if (!selectedOption || answerPending.current || result) {
      return;
    }

    answerPending.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const responseTimeMs =
        Date.now() - startedAt;

      const response = await fetch(
        "/api/attempts",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            interactionId,
            presentationId,
            answerPayload: {
              selected_option:
                selectedOption,
            },
            responseTimeMs,
            hintUsed: false,
            attemptNumber: 1,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ??
            "Impossible de valider la réponse",
        );
      }

      setResult(data);
    } catch {
      setError("Impossible d’enregistrer ta réponse. Réessaie dans un instant.");
    } finally {
      answerPending.current = false;
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardDescription>
          Histoire · Difficulté 3
        </CardDescription>

        <CardTitle className="text-2xl">
          {prompt}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="grid gap-3">
          {options.map((option) => {
            const isSelected =
              selectedOption === option.id;

            return (
              <Button
                key={option.id}
                type="button"
                variant={
                  isSelected
                    ? "default"
                    : "outline"
                }
                className="h-auto justify-start px-4 py-4 text-left"
                disabled={Boolean(result)}
                onClick={() =>
                  setSelectedOption(
                    option.id,
                  )
                }
              >
                {option.label}
              </Button>
            );
          })}
        </div>

        {!result && (
          <Button
            className="w-full"
            disabled={
              !selectedOption ||
              isLoading
            }
            onClick={submitAnswer}
          >
            {isLoading
              ? "Validation…"
              : "Valider"}
          </Button>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-500">
            {error}
          </p>
        )}

        {result && (
          <div className="space-y-3 rounded-lg border p-4">
            <p className="text-lg font-semibold">
              {result.isCorrect
                ? "✅ Bonne réponse"
                : "❌ Pas encore"}
            </p>

            {result.explanation && (
              <p className="text-sm text-muted-foreground">
                {result.explanation}
              </p>
            )}

            {result.learningState && (
              <div className="border-t pt-3 text-sm">
                <p>
                  État :{" "}
                  <strong>
                    {result.learningState
                      .state === "learning"
                      ? "🔵 En apprentissage"
                      : result.learningState
                            .state ===
                          "fragile"
                        ? "🟡 À consolider"
                        : "🟢 Maîtrisé"}
                  </strong>
                </p>


              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
