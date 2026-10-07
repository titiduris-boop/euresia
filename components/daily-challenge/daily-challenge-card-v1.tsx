import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
export function DailyChallengeCardV1({ status = "available", score, medal }: { status?: string; score?: number; medal?: string | null }) {
 const label = status === "unavailable" ? "Indisponible" : status === "completed" ? "Terminé" : status === "active" ? "En cours" : "Disponible";
 const cta = status === "unavailable" ? "Réessayer" : status === "completed" ? "Voir le résultat" : status === "active" ? "Reprendre" : "Jouer";
 const summary = status === "unavailable" ? "Le défi ne peut pas être chargé pour le moment." : status === "completed" ? `Score : ${score ?? "—"}${medal ? ` · ${medal}` : ""}` : "Une seule tentative, à ton rythme.";
 return <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between" aria-label="Défi du jour"><div><p className="euresia-eyebrow text-xs">DÉFI DU JOUR</p><h2 className="mt-1 text-lg font-bold">7 questions, 7 domaines</h2><p className="text-sm text-muted-foreground">{summary}</p></div><div className="flex items-center gap-3"><span className="text-sm font-semibold">{label}</span><Button asChild variant="secondary" className="min-h-11"><Link href="/protected/daily-challenge">{cta}</Link></Button></div></Card>;
}
