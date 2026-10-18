import Link from "next/link";
import { ArrowRight, Check, Medal, Sparkles, Info } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type DailyChallengeStatus = "available" | "active" | "completed" | "unavailable";

export function DailyChallengeCardV1({ status = "available", score, medal, embedded = false }: { status?: string; score?: number; medal?: string | null; embedded?: boolean }) {
  const normalizedStatus: DailyChallengeStatus = ["available", "active", "completed", "unavailable"].includes(status)
    ? status as DailyChallengeStatus
    : "available";
  const label = {
    available: "Disponible",
    active: "En cours",
    completed: "Terminé",
    unavailable: "Indisponible",
  }[normalizedStatus];
  const cta = normalizedStatus === "unavailable" ? "Réessayer" : normalizedStatus === "completed" ? "Voir le résultat" : normalizedStatus === "active" ? "Reprendre" : "Jouer";
  const rewardMedal = normalizedStatus === "completed" && ["Or", "Argent", "Bronze"].includes(medal ?? "") ? medal : null;
  const medalTone = rewardMedal === "Or" ? "gold" : rewardMedal === "Argent" ? "silver" : rewardMedal === "Bronze" ? "bronze" : null;
  const isUnavailable = normalizedStatus === "unavailable";
  const Container = embedded ? "section" : Card;

  return (
    <Container
      className={`${embedded ? "home-daily-challenge-header p-4 sm:p-5" : "daily-challenge-card-v2 p-3 sm:p-4"} flex flex-col gap-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-x-5 sm:gap-y-2 ${!embedded && isUnavailable ? "daily-challenge-card-unavailable" : ""} ${embedded ? "" : normalizedStatus === "completed" ? "daily-challenge-card-completed" : normalizedStatus === "active" ? "daily-challenge-card-active" : normalizedStatus === "available" ? "daily-challenge-card-available" : ""}`}
      aria-label="Défi du jour"
    >
      <div className="flex min-w-0 flex-col gap-2 sm:col-start-1 sm:row-span-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="euresia-eyebrow text-xs">DÉFI DU JOUR</p>
            <p className="mt-1 text-base font-bold sm:text-lg">7 questions, 7 domaines</p>
          </div>
          {normalizedStatus !== "completed" && (
            <span className="daily-challenge-status-pill" data-status={normalizedStatus}>{normalizedStatus === "available" ? <Sparkles className="daily-challenge-status-sparkle size-3.5" aria-hidden="true" strokeWidth={2.4} /> : null}{label}</span>
          )}
        </div>

        {isUnavailable ? (
          <p className="text-sm text-muted-foreground">Le défi ne peut pas être chargé pour le moment.</p>
        ) : normalizedStatus !== "completed" ? (
          <p className="hidden text-sm text-muted-foreground lg:block">Une seule tentative, à ton rythme.</p>
        ) : null}
      </div>

      {normalizedStatus === "completed" && (
        <div className="daily-challenge-reward flex min-h-14 items-center gap-3 sm:col-start-1 sm:row-start-3" aria-label="Résultat du défi">
          <details className="daily-challenge-medal-details min-w-0">
            <summary className="daily-challenge-medal-trigger flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring" aria-label="Comprendre les conditions des médailles">
              {rewardMedal && medalTone
                ? <span className={`daily-challenge-medallion daily-challenge-medallion-${medalTone}`} aria-label={`Médaille ${rewardMedal}`}>
                    <span className="daily-challenge-medallion-face"><Medal className="size-5" strokeWidth={2.25} aria-hidden="true" /></span>
                    <span className="daily-challenge-medallion-label">{rewardMedal}</span>
                  </span>
                : <span className="text-xs font-semibold">Médailles</span>}
              <Info className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </summary>
            <p className="daily-challenge-medal-guide mt-2 text-xs leading-relaxed text-muted-foreground">
              Or : 7 bonnes réponses ; Argent : 6 ; Bronze : 4 ou 5. De 0 à 3 : pas de médaille.
              Les points dépendent aussi des séries de bonnes réponses. Le classement utilise le nombre de bonnes réponses.
            </p>
          </details>
          <span className="daily-challenge-score">{score ?? "—"}<span>pts</span></span>
        </div>
      )}

      {normalizedStatus!=="completed"&&<details className="daily-challenge-medal-details sm:col-start-1">
        <summary className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-xs font-semibold text-brand-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
          <Medal className="size-4" aria-hidden="true"/> Comment gagner une médaille ? <Info className="size-4" aria-hidden="true"/>
        </summary>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Or : 7 bonnes réponses ; Argent : 6 ; Bronze : 4 ou 5. De 0 à 3 : pas de médaille.</p>
      </details>}
      <div className="daily-challenge-actions sm:col-start-2 sm:row-span-3 sm:row-start-1">
        {normalizedStatus === "completed" && (
          <span className="daily-challenge-status-completed">
            <Check className="size-4" aria-hidden="true" />
            <span>{label}</span>
          </span>
        )}
        <Button
          asChild
          variant="secondary"
          className={`daily-challenge-cta min-h-11 w-full shrink-0 px-4 sm:w-auto ${normalizedStatus === "available" || normalizedStatus === "active" ? "daily-challenge-cta-accent" : ""}`}
        >
          <Link href="/jeu/defi-du-jour">{cta}<ArrowRight className="ml-1 size-4" aria-hidden="true" /></Link>
        </Button>
      </div>
    </Container>
  );
}
