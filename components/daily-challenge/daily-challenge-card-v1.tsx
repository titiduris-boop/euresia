import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
export function DailyChallengeCardV1({ status = "available", score, medal }: { status?: string; score?: number; medal?: string | null }) {
 const label = status === "unavailable" ? "Indisponible" : status === "completed" ? "Terminé" : status === "active" ? "En cours" : "Disponible";
 const cta = status === "unavailable" ? "Réessayer" : status === "completed" ? "Voir le résultat" : status === "active" ? "Reprendre" : "Jouer";
 const summary = status === "unavailable" ? "Le défi ne peut pas être chargé pour le moment." : status === "completed" ? `Score : ${score ?? "—"}${medal ? ` · ${medal}` : ""}` : "Une seule tentative, à ton rythme.";
 return <Card className="flex flex-col items-stretch justify-between gap-2 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4" aria-label="Défi du jour"><div className="min-w-0"><p className="euresia-eyebrow text-xs">DÉFI DU JOUR</p><h2 className="mt-1 text-base font-bold sm:text-lg">7 questions, 7 domaines</h2><p className={`${status === "completed" ? "" : "hidden lg:block"} text-sm text-muted-foreground`}>{summary}</p></div><div className="flex shrink-0 items-center justify-between gap-2 sm:gap-3"><span className="text-sm font-semibold">{label}</span><Button asChild variant="secondary" className="min-h-11 px-4"><Link href="/protected/daily-challenge">{cta}</Link></Button></div></Card>;
}
