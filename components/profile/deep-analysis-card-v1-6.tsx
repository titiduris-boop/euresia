import Link from "next/link";
import { Brain, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export type DeepAnalysisStatusV17 =
  | "not_started" | "in_progress" | "completed" | "unavailable"
  | "available" | "cooldown";

export function DeepAnalysisCardV1_6({status,nextEligibleAt=null}:{
  status:DeepAnalysisStatusV17;
  nextEligibleAt?:string|null;
}) {
  const statuses:Record<DeepAnalysisStatusV17,string>={
    not_started:"À réaliser",in_progress:"En cours",completed:"Terminée",
    unavailable:"Indisponible",available:"Disponible",cooldown:"En attente",
  };
  const date = nextEligibleAt && Number.isFinite(Date.parse(nextEligibleAt))
    ? new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Paris"})
      .format(new Date(nextEligibleAt)) : null;
  const canStart=status==="not_started" || status==="available" || status==="in_progress";
  const cta=status==="in_progress"?"Reprendre"
    :status==="available"?"Refaire mon analyse":"Lancer";
  return <section aria-labelledby="deep-analysis-title" className="my-6 min-w-0 rounded-card border border-brand-link/30 bg-card p-4 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="rounded-xl bg-brand-link/10 p-3 text-brand-link"><Brain aria-hidden="true" className="size-6" /></span>
      <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{statuses[status]}</span>
    </div>
    <h2 id="deep-analysis-title" className="mt-4 text-xl font-bold">Analyse approfondie</h2>
    <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
      30 nouvelles questions, en réponses libres, dans les sept domaines. Facultative, ton analyse peut être reprise si tu fais une pause.
    </p>
    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
      Elle donne un repère complémentaire. Le score V4 officiel provient des nouvelles réponses de mission vérifiées, pas directement de cette analyse.
    </p>
    {status==="cooldown"&&<p role="status" className="mt-3 text-sm text-muted-foreground">
      Tu pourras refaire cette analyse après sept jours{date?` : à partir du ${date}`:""}.
      Tes précédents résultats restent disponibles.
    </p>}
    {status==="available"&&<p className="mt-3 text-sm text-muted-foreground">Nouvelle analyse disponible : le jeu évitera les connaissances déjà utilisées.</p>}
    {status==="unavailable"
      ? <p role="status" className="mt-4 text-sm text-muted-foreground">L’analyse est temporairement indisponible. Tes résultats restent conservés.</p>
      : <div className="mt-4 flex flex-wrap items-center gap-3">
          {canStart&&<Button asChild className="h-auto min-h-11 max-w-full whitespace-normal"><Link href="/jeu/profil/analyse">{cta}<ArrowRight aria-hidden="true" className="ml-2 size-4 shrink-0"/></Link></Button>}
          {(status==="completed"||status==="cooldown"||status==="available")&&
            <Button asChild variant={canStart?"outline":"default"} className="min-h-11 max-w-full whitespace-normal">
              <Link href="/jeu/profil/analyse/resultat">Voir mon dernier résultat</Link>
            </Button>}
        </div>}
  </section>;
}
