"use client";

import {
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

import {
  ONBOARDING_MOTIVATIONS,
} from "@/lib/onboarding/options";

type Domain = {
  id: string;
  name: string;
};

type Props = {
  domains: Domain[];

  initialMotivation?:
    string | null;

  initialFavoriteDomainIds?:
    string[];
};

export function OnboardingFlow({
  domains,
  initialMotivation = null,
  initialFavoriteDomainIds = [],
}: Props) {
  const router =
    useRouter();

  const validInitialMotivation =
    ONBOARDING_MOTIVATIONS.some(
      (item) =>
        item.value ===
        initialMotivation,
    )
      ? initialMotivation
      : null;

  const [
    step,
    setStep,
  ] =
    useState<
      1 | 2
    >(1);

  const [
    motivation,
    setMotivation,
  ] =
    useState<
      string | null
    >(
      validInitialMotivation,
    );

  const [
    selectedDomains,
    setSelectedDomains,
  ] =
    useState<string[]>(
      initialFavoriteDomainIds.slice(
        0,
        3,
      ),
    );

  const [
    isSubmitting,
    setIsSubmitting,
  ] =
    useState(false);

  const [
    error,
    setError,
  ] =
    useState<
      string | null
    >(null);

  function toggleDomain(
    domainId: string,
  ) {
    setError(null);

    setSelectedDomains(
      (current) => {
        if (
          current.includes(
            domainId,
          )
        ) {
          return current.filter(
            (id) =>
              id !==
              domainId,
          );
        }

        if (
          current.length >=
          3
        ) {
          return current;
        }

        return [
          ...current,
          domainId,
        ];
      },
    );
  }

  async function completeOnboarding() {
    if (!motivation) {
      setStep(1);

      setError(
        "Choisis d'abord ta motivation.",
      );

      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response =
        await fetch(
          "/api/onboarding/complete",
          {
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                motivation,

                favoriteDomainIds:
                  selectedDomains,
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
            "Unable to save onboarding",
        );
      }

      // Temporary destination.
      //
      // Checkpoint 18E will replace this with:
      //
      // onboarding -> diagnostic -> Home

      router.push(
        "/protected",
      );

      router.refresh();
    } catch (submitError) {
      console.error(
        submitError,
      );

      setError(
        "Impossible d'enregistrer ton onboarding. Réessaie.",
      );
    } finally {
      setIsSubmitting(
        false,
      );
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center px-5 py-10">
      <div className="w-full">

        {/* Progress */}

        <div className="mb-6">
          <div className="flex items-center justify-between text-sm">
            <p className="font-medium">
              Culture Point G
            </p>

            <p className="text-muted-foreground">
              {step} / 2
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="h-2 rounded-full bg-foreground" />

            <div
              className={
                step === 2
                  ? "h-2 rounded-full bg-foreground"
                  : "h-2 rounded-full bg-muted"
              }
            />
          </div>
        </div>

        {/* =================================================
            STEP 1 — Motivation
        ================================================= */}

        {step === 1 && (
          <Card>
            <CardHeader>
              <p className="text-sm text-muted-foreground">
                Faisons connaissance
              </p>

              <CardTitle className="text-3xl">
                Pourquoi veux-tu développer ta culture générale ?
              </CardTitle>

              <p className="text-muted-foreground">
                On utilisera cette réponse
                pour mieux adapter ton
                expérience.
              </p>
            </CardHeader>

            <CardContent className="space-y-3">

              {ONBOARDING_MOTIVATIONS.map(
                (option) => {
                  const selected =
                    motivation ===
                    option.value;

                  return (
                    <button
                      key={
                        option.value
                      }
                      type="button"
                      onClick={() => {
                        setMotivation(
                          option.value,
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
                      ].join(
                        " ",
                      )}
                    >
                      <p className="font-semibold">
                        {
                          option.label
                        }
                      </p>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {
                          option.description
                        }
                      </p>
                    </button>
                  );
                },
              )}

              {error && (
                <p className="text-sm text-destructive">
                  {error}
                </p>
              )}

              <Button
                className="mt-4 w-full"
                size="lg"
                disabled={
                  !motivation
                }
                onClick={() => {
                  setError(
                    null,
                  );

                  setStep(
                    2,
                  );
                }}
              >
                Continuer
              </Button>

            </CardContent>
          </Card>
        )}

        {/* =================================================
            STEP 2 — Favorite Domains
        ================================================= */}

        {step === 2 && (
          <Card>
            <CardHeader>
              <p className="text-sm text-muted-foreground">
                Tes préférences
              </p>

              <CardTitle className="text-3xl">
                Quels domaines t'intéressent le plus ?
              </CardTitle>

              <p className="text-muted-foreground">
                Choisis jusqu'à 3 domaines.
                Ça ne limitera jamais ce que
                tu peux apprendre.
              </p>
            </CardHeader>

            <CardContent className="space-y-5">

              <div className="grid gap-3 sm:grid-cols-2">
                {domains.map(
                  (domain) => {
                    const selected =
                      selectedDomains.includes(
                        domain.id,
                      );

                    const selectionIndex =
                      selectedDomains.indexOf(
                        domain.id,
                      );

                    const selectionBlocked =
                      !selected &&
                      selectedDomains.length >=
                        3;

                    return (
                      <button
                        key={
                          domain.id
                        }
                        type="button"
                        disabled={
                          selectionBlocked
                        }
                        onClick={() =>
                          toggleDomain(
                            domain.id,
                          )
                        }
                        className={[
                          "flex min-h-24 items-center justify-between gap-4 rounded-xl border p-4 text-left transition",
                          selected
                            ? "border-foreground bg-muted"
                            : "hover:bg-muted/50",
                          selectionBlocked
                            ? "cursor-not-allowed opacity-45"
                            : "",
                        ].join(
                          " ",
                        )}
                      >
                        <span className="font-semibold">
                          {
                            domain.name
                          }
                        </span>

                        {selected && (
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-bold text-background">
                            {
                              selectionIndex +
                              1
                            }
                          </span>
                        )}
                      </button>
                    );
                  },
                )}
              </div>

              <div className="flex items-center justify-between text-sm">
                <p className="text-muted-foreground">
                  {
                    selectedDomains.length
                  }{" "}
                  / 3 sélectionnés
                </p>

                {selectedDomains.length ===
                  3 && (
                  <p className="font-medium">
                    Maximum atteint
                  </p>
                )}
              </div>

              {error && (
                <p className="text-sm text-destructive">
                  {error}
                </p>
              )}

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  disabled={
                    isSubmitting
                  }
                  onClick={() => {
                    setError(
                      null,
                    );

                    setStep(
                      1,
                    );
                  }}
                >
                  Retour
                </Button>

                <Button
                  type="button"
                  className="flex-1"
                  disabled={
                    isSubmitting
                  }
                  onClick={
                    completeOnboarding
                  }
                >
                  {isSubmitting
                    ? "Enregistrement..."
                    : "Continuer"}
                </Button>
              </div>

              {selectedDomains.length ===
                0 && (
                <p className="text-center text-xs text-muted-foreground">
                  Tu peux continuer sans
                  sélectionner de domaine.
                </p>
              )}

            </CardContent>
          </Card>
        )}

      </div>
    </main>
  );
}