import { APP_NAME } from "@/lib/config/app-config";
import { TrendingUp, Target } from "lucide-react";
import type { CSSProperties } from "react";
import { DomainNameIconV1, domainSlugFromNameV1 } from "@/components/design/domain-name-icon-v1";
import {
  Suspense,
} from "react";

import Link from "next/link";

import {
  redirect,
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
  createClient,
} from "@/lib/supabase/server";

function ResultLoading() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl items-center px-5 py-10">
      <p role="status" className="text-sm text-muted-foreground">
        Construction de ton profil...
      </p>
    </main>
  );
}

function getStatusLabel(
  status:
    | "initial_estimate"
    | "established",
) {
  if (
    status ===
    "established"
  ) {
    return "Niveau établi";
  }

  return "Estimation initiale";
}

async function DiagnosticResultContent() {
  const supabase =
    await createClient();

  // =======================================================
  // 1. Authenticate
  // =======================================================

  const {
    data: { user },
  } =
    await supabase.auth.getUser();

  if (!user) {
    redirect(
      "/auth/login",
    );
  }

  // =======================================================
  // 2. Make sure a Diagnostic was completed
  // =======================================================

  const {
    data: completedDiagnostic,
    error:
      completedDiagnosticError,
  } = await supabase
    .from(
      "diagnostic_runs",
    )
    .select(`
      id,
      completed_at
    `)
    .eq(
      "user_id",
      user.id,
    )
    .eq(
      "status",
      "completed",
    )
    .order(
      "completed_at",
      {
        ascending:
          false,
      },
    )
    .limit(1)
    .maybeSingle();

  if (
    completedDiagnosticError
  ) {
    console.error(
      "Unable to load completed Diagnostic",
      completedDiagnosticError,
    );

    throw new Error(
      "Unable to load completed Diagnostic",
    );
  }

  if (
    !completedDiagnostic
  ) {
    redirect(
      "/diagnostic",
    );
  }

  // =======================================================
  // 3. Load Rating + Domains
  // =======================================================

  const [
    globalRatingResult,
    domainRatingsResult,
    domainsResult,
  ] = await Promise.all([
    supabase
      .from(
        "user_global_ratings",
      )
      .select(`
        rating,
        confidence,
        evidence_count,
        estimate_status
      `)
      .eq(
        "user_id",
        user.id,
      )
      .maybeSingle(),

    supabase
      .from(
        "user_domain_ratings",
      )
      .select(`
        domain_id,
        rating,
        confidence,
        evidence_count,
        estimate_status
      `)
      .eq(
        "user_id",
        user.id,
      ),

    supabase
      .from(
        "domains",
      )
      .select(`
        id,
        name,
        sort_order
      `)
      .eq(
        "is_active",
        true,
      )
      .order(
        "sort_order",
        {
          ascending:
            true,
        },
      ),
  ]);

  if (
    globalRatingResult.error
  ) {
    throw new Error(
      "Unable to load Global Rating",
    );
  }

  if (
    domainRatingsResult.error
  ) {
    throw new Error(
      "Unable to load Domain Ratings",
    );
  }

  if (
    domainsResult.error
  ) {
    throw new Error(
      "Unable to load Domains",
    );
  }

  const globalRating =
    globalRatingResult.data;

  if (!globalRating) {
    throw new Error(
      "Diagnostic completed but Knowledge Rating is missing",
    );
  }

  const domains =
    domainsResult.data ??
    [];

  const domainRatings =
    domainRatingsResult.data ??
    [];

  const ratingMap =
    new Map(
      domainRatings.map(
        (rating) => [
          rating.domain_id,
          rating,
        ],
      ),
    );

  // =======================================================
  // 4. Build displayable Domain Ratings
  // =======================================================

  const ratedDomains =
    domains
      .map(
        (domain) => {
          const rating =
            ratingMap.get(
              domain.id,
            );

          if (!rating) {
            return null;
          }

          return {
            id:
              domain.id,

            name:
              domain.name,

            rating:
              Math.round(
                Number(
                  rating.rating,
                ),
              ),

            confidence:
              Number(
                rating.confidence,
              ),

            estimateStatus:
              rating.estimate_status as
                | "initial_estimate"
                | "established",
          };
        },
      )
      .filter(
        (
          domain,
        ): domain is NonNullable<
          typeof domain
        > =>
          domain !==
          null,
      );

  const strongestDomain =
    ratedDomains.length >
    0
      ? [...ratedDomains].sort(
          (a, b) =>
            b.rating -
            a.rating,
        )[0]
      : null;

  const weakestDomain =
    ratedDomains.length >
    1
      ? [...ratedDomains].sort(
          (a, b) =>
            a.rating -
            b.rating,
        )[0]
      : null;

  const globalRatingValue =
    Math.round(
      Number(
        globalRating.rating,
      ),
    );

  const globalProgress =
    Math.min(
      100,
      Math.max(
        0,
        globalRatingValue /
          10,
      ),
    );

  // =======================================================
  // 5. Render
  // =======================================================

  return (
    <main className="mx-auto min-h-screen max-w-[1000px] px-4 py-5 text-sm sm:px-6">
      <div className="space-y-4">

        {/* Header */}

        <div className="text-center">
          <p className="text-sm font-medium text-muted-foreground">
            TON PROFIL CULTURE G
          </p>

          <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-tight">
            Voilà où tu en es.
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Ton diagnostic nous donne une
            première estimation de ton niveau
            et des domaines dans lesquels tu
            peux le plus progresser.
          </p>
        </div>

        {/* Global Rating */}

        <Card>
          <CardHeader className="p-4 text-center">
            <p className="text-sm text-muted-foreground">
              Knowledge Rating
            </p>

            <CardTitle className="text-4xl font-bold tabular-nums">
              {
                globalRatingValue
              }
            </CardTitle>

            <div className="pt-1">
              <p className="font-medium">
                {getStatusLabel(
                  globalRating.estimate_status as
                    | "initial_estimate"
                    | "established",
                )}
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                {
                  ratedDomains.length
                }
                {" / "}
                {
                  domains.length
                }
                {" domaines évalués"}
              </p>
            </div>
          </CardHeader>

          <CardContent className="px-4 pb-4">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>
                0
              </span>

              <span>
                1000
              </span>
            </div>

            <div className="mt-2 h-3 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-[width] [transition-duration:var(--motion-normal)] motion-reduce:transition-none"
                style={{
                  width:
                    `${globalProgress}%`,
                }}
              />
            </div>

            <p className="mt-4 text-center text-sm text-muted-foreground">
              Ton rating deviendra plus
              précis au fil de tes sessions
              et des connaissances que tu
              consolideras.
            </p>
          </CardContent>
        </Card>

        {/* Domains */}

        <Card>
          <CardHeader className="p-4">
            <CardTitle>
              Ton niveau par domaine
            </CardTitle>
          </CardHeader>

          <CardContent className="px-4 pb-4">
            <div className="divide-y rounded-xl border">

              {domains.map(
                (domain) => {
                  const rating =
                    ratingMap.get(
                      domain.id,
                    );

                  const ratingValue =
                    rating
                      ? Math.round(
                          Number(
                            rating.rating,
                          ),
                        )
                      : null;

                  const progress =
                    ratingValue !==
                    null
                      ? Math.min(
                          100,
                          Math.max(
                            0,
                            ratingValue /
                              10,
                          ),
                        )
                      : 0;

                  return (
                    <div
                      key={
                        domain.id
                      }
                      className="p-3"
                      style={{ "--domain-color": `var(--domain-${domainSlugFromNameV1(domain.name)})` } as CSSProperties}
                    >
                      <div className="flex items-center gap-3">
                        <DomainNameIconV1 name={domain.name} />
                        <div className="min-w-0 flex-1">
                          <p className="break-words font-semibold">
                            {
                              domain.name
                            }
                          </p>

                          <p className="text-xs text-muted-foreground">
                            {rating
                              ? getStatusLabel(
                                  rating.estimate_status as
                                    | "initial_estimate"
                                    | "established",
                                )
                              : "Pas encore estimé"}
                          </p>
                        </div>

                        <p className="shrink-0 text-xl font-bold tabular-nums">
                          {ratingValue ??
                            "—"}
                        </p>
                      </div>

                      {ratingValue !==
                        null && (
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full bg-[var(--domain-color)] transition-[width] [transition-duration:var(--motion-normal)] motion-reduce:transition-none"
                            style={{
                              width:
                                `${progress}%`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                },
              )}

            </div>
          </CardContent>
        </Card>

        {/* Strength + progression */}

        {(strongestDomain ||
          weakestDomain) && (
          <div className="grid gap-4 sm:grid-cols-2">

            {strongestDomain && (
              <Card>
                <CardHeader className="p-4">
                  <p className="text-sm text-muted-foreground">
                    <TrendingUp aria-hidden="true" className="mr-1 inline size-4 text-brand-link" /> Point fort
                  </p>

                  <CardTitle>
                    {
                      strongestDomain.name
                    }
                  </CardTitle>
                </CardHeader>

                <CardContent className="px-4 pb-4">
                  <p className="text-3xl font-bold">
                    {
                      strongestDomain.rating
                    }
                  </p>

                  <p className="mt-2 text-sm text-muted-foreground">
                    C’est actuellement le
                    domaine où ton estimation
                    est la plus élevée.
                  </p>
                </CardContent>
              </Card>
            )}

            {weakestDomain && (
              <Card>
                <CardHeader className="p-4">
                  <p className="text-sm text-muted-foreground">
                    <Target aria-hidden="true" className="mr-1 inline size-4 text-brand-link" /> Axe de progression
                  </p>

                  <CardTitle>
                    {
                      weakestDomain.name
                    }
                  </CardTitle>
                </CardHeader>

                <CardContent className="px-4 pb-4">
                  <p className="text-3xl font-bold">
                    {
                      weakestDomain.rating
                    }
                  </p>

                  <p className="mt-2 text-sm text-muted-foreground">
                    {APP_NAME} pourra
                    progressivement renforcer
                    ce domaine dans tes
                    futures sessions.
                  </p>
                </CardContent>
              </Card>
            )}

          </div>
        )}

        {/* Explanation */}

        <Card>
          <CardContent className="p-4">
            <p className="font-semibold">
              Ce n’est que le début.
            </p>

            <p className="mt-2 text-sm text-muted-foreground">
              Ton Knowledge Rating n’est pas
              un simple score de quiz. Il
              évoluera avec les connaissances
              que tu maîtrises, leur
              difficulté et la confiance que
              {APP_NAME} possède dans
              cette estimation.
            </p>
          </CardContent>
        </Card>

        {/* CTA */}

        <Button
          asChild
          size="lg"
          className="w-full"
        >
          <Link
            href="/start"
          >
            Commencer à progresser
          </Link>
        </Button>

      </div>
    </main>
  );
}

export default function DiagnosticResultPage() {
  return (
    <Suspense
      fallback={
        <ResultLoading />
      }
    >
      <DiagnosticResultContent />
    </Suspense>
  );
}