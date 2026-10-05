"use client";

import { EuresiaBrand } from "@/components/brand/euresia-brand";

import { Check } from "lucide-react";
import { DomainNameIconV1 } from "@/components/design/domain-name-icon-v1";

import {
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
  const submitPending = useRef(false);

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
    if (submitPending.current) return;
    if (!motivation) {
      setStep(1);

      setError(
        "Choisis d'abord ta motivation.",
      );

      return;
    }

    submitPending.current = true;
    setIsSubmitting(true);
    setError(null);

    try {
      const response =
        await fetch(
          "/api/onboarding/complete",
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

      router.push(
        "/start",
      );

      router.refresh();
    } catch (submitError) {
      console.error(
        submitError,
      );

      setError(
        "Impossible d’enregistrer tes préférences. Réessaie dans un instant.",
      );
    } finally {
      submitPending.current = false;
      setIsSubmitting(
        false,
      );
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-[800px] items-center px-4 py-5 text-sm sm:px-6">
      <div className="w-full">

        {/* Progress */}

        <div className="mb-4">
          <div className="flex items-center justify-between text-sm">
            <h1 className="text-lg font-bold"><EuresiaBrand /></h1>

            <p className="text-muted-foreground">
              {step} / 2
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="h-2 rounded-full bg-primary" />

            <div
              className={
                step === 2
                  ? "h-2 rounded-full bg-primary"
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
            <CardHeader className="p-4">
              <p className="text-sm text-muted-foreground">
                Faisons connaissance
              </p>

              <CardTitle className="text-[28px] leading-tight">
                Pourquoi veux-tu développer ta culture générale ?
              </CardTitle>

              <p className="text-muted-foreground">
                Ces quelques questions nous aident à préparer tes premières missions.
              </p>
            </CardHeader>

            <CardContent className="space-y-3 px-4 pb-4">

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
                      aria-pressed={selected}
                      data-selected={selected}
                      onClick={() => {
                        setMotivation(
                          option.value,
                        );

                        setError(
                          null,
                        );
                      }}
                      className={[
                        "product-answer-v1 min-h-11 w-full rounded-control border bg-card p-3 text-left",
                        selected
                          ? "border-primary bg-primary/5"
                          : "hover:bg-muted/50",
                      ].join(
                        " ",
                      )}
                    >
                      <p className="flex items-center gap-2 font-semibold">
                        {selected && <Check aria-hidden="true" className="size-4" />}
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
                <p role="alert" className="text-sm text-destructive">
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
            <CardHeader className="p-4">
              <p className="text-sm text-muted-foreground">
                Tes préférences
              </p>

              <CardTitle className="text-[28px] leading-tight">
                Quels domaines t’intéressent le plus ?
              </CardTitle>

              <p className="text-muted-foreground">
                Choisis jusqu’à 3 domaines.
                Ça ne limitera jamais ce que
                tu peux apprendre.
              </p>
            </CardHeader>

            <CardContent className="space-y-4 px-4 pb-4">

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
                        aria-pressed={selected}
                        data-selected={selected}
                        disabled={
                          selectionBlocked
                        }
                        onClick={() =>
                          toggleDomain(
                            domain.id,
                          )
                        }
                        className={[
                          "product-answer-v1 flex min-h-11 items-center justify-between gap-3 rounded-control border bg-card p-3 text-left",
                          selected
                            ? "border-primary bg-primary/5"
                            : "hover:bg-muted/50",
                          selectionBlocked
                            ? "cursor-not-allowed opacity-45"
                            : "",
                        ].join(
                          " ",
                        )}
                      >
                        <DomainNameIconV1 name={domain.name} /><span className="min-w-0 flex-1 break-words font-semibold">
                          {
                            domain.name
                          }
                        </span>

                        {selected && (
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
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
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="min-w-0 flex-1 h-auto whitespace-normal"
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
                  className="min-w-0 flex-1 h-auto whitespace-normal"
                  disabled={
                    isSubmitting
                  }
                  onClick={
                    completeOnboarding
                  }
                >
                  {isSubmitting
                    ? "Enregistrement…"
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
