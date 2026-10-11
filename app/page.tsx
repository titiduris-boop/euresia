import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, BrainCircuit, CheckCircle2, Compass, Sparkles, Trophy, Users, Zap } from "lucide-react";
import { PublicSiteFooter, PublicSiteHeader } from "@/components/public/public-shell";

export const metadata: Metadata = {
  title: "Eurésia — Fais monter ton niveau de culture générale",
  description: "Apprends en jouant : des missions courtes, des défis quotidiens, des duels et ta progression. 300 connaissances et 900 questions à explorer.",
  alternates: { canonical: "https://euresia.vercel.app/" },
  openGraph: {
    type: "website", url: "https://euresia.vercel.app/",
    title: "Eurésia — La culture générale devient un jeu",
    description: "300 connaissances, 900 questions et une bonne raison d'être curieux chaque jour.",
  },
};

const features = [
  { icon: BookOpen, title: "Apprends en jouant", copy: "Des questions et des découvertes dans sept grands domaines de culture générale.", color: "text-violet-600 dark:text-violet-300", bg: "bg-violet-500/10" },
  { icon: Trophy, title: "Relève le défi du jour", copy: "Une nouvelle occasion de te tester et de suivre tes résultats.", color: "text-amber-600 dark:text-amber-300", bg: "bg-amber-500/10" },
  { icon: Users, title: "Retrouve tes amis", copy: "Lance des duels et partage le plaisir de progresser ensemble.", color: "text-cyan-700 dark:text-cyan-300", bg: "bg-cyan-500/10" },
] as const;

export default function PublicHomePage() {
  return <div className="flex min-h-svh flex-col overflow-x-hidden">
    <PublicSiteHeader />
    <main className="flex-1">
      <section className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 -z-10 size-[480px] rounded-full bg-violet-500/10 blur-3xl" />
        <div className="mx-auto grid w-full max-w-[1180px] items-center gap-12 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1.5 text-xs font-bold text-brand-link sm:text-sm"><Sparkles aria-hidden="true" className="size-4" /> Un peu de curiosité, chaque jour</p>
            <h1 className="mt-6 text-[43px] font-extrabold leading-[1.08] tracking-tight sm:text-[58px] lg:text-[64px]">Ta culture générale mérite <span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent dark:from-violet-300 dark:to-cyan-300">de passer au niveau supérieur.</span></h1>
            <p className="mt-6 max-w-[550px] text-base leading-8 text-muted-foreground sm:text-lg">Avec Eurésia, découvre des connaissances, relève de nouveaux défis et progresse à ton rythme. Quelques minutes suffisent pour apprendre quelque chose de nouveau.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/auth/sign-up" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3 font-bold text-primary-foreground shadow-lg shadow-violet-500/15 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Créer mon compte <ArrowRight aria-hidden="true" className="size-5" /></Link>
              <Link href="/auth/continue" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-card px-7 py-3 font-semibold hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">J&apos;ai déjà un compte</Link>
            </div>
            <div className="mt-10 grid max-w-[480px] grid-cols-3 gap-3 border-t border-border/70 pt-6">
              <div><p className="text-3xl font-extrabold">300</p><p className="mt-1 text-xs text-muted-foreground sm:text-sm">connaissances</p></div>
              <div><p className="text-3xl font-extrabold">900</p><p className="mt-1 text-xs text-muted-foreground sm:text-sm">questions</p></div>
              <div><p className="text-3xl font-extrabold">7</p><p className="mt-1 text-xs text-muted-foreground sm:text-sm">domaines</p></div>
            </div>
          </div>
          <div aria-label="Illustration d'une question Eurésia" className="relative mx-auto w-full max-w-[500px]">
            <div aria-hidden="true" className="absolute -inset-4 rounded-[38px] bg-gradient-to-br from-violet-500/20 via-blue-500/10 to-cyan-400/20 blur-xl" />
            <div className="relative rounded-[30px] border border-violet-300/20 bg-[#10162E] p-5 text-white shadow-2xl shadow-violet-950/20 sm:p-8">
              <div className="flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs font-semibold text-violet-100"><Zap aria-hidden="true" className="size-4 text-amber-300" /> Aperçu du jeu</span><span className="text-xs text-slate-300">Sciences</span></div>
              <div className="mt-8 flex items-center gap-2 text-sm font-semibold text-slate-300"><span className="flex size-10 items-center justify-center rounded-2xl bg-violet-400/15"><BrainCircuit aria-hidden="true" className="size-5 text-violet-200" /></span> Question de culture générale</div>
              <h2 className="mt-5 text-2xl font-bold leading-snug sm:text-[28px]">Quel indicateur mesure l&apos;acidité d&apos;une solution aqueuse ?</h2>
              <div className="mt-7 space-y-2.5" aria-label="Réponses d'exemple non interactives">
                <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">La température</div>
                <div className="flex items-center justify-between rounded-xl border border-emerald-400/60 bg-emerald-400/15 px-4 py-3 text-sm font-semibold text-emerald-100">Le pH <CheckCircle2 aria-hidden="true" className="size-5 text-emerald-300" /></div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">La masse volumique</div>
              </div>
              <p className="mt-7 flex items-center gap-2 border-t border-white/10 pt-5 text-sm text-violet-200"><Sparkles aria-hidden="true" className="size-4" /> Une connaissance de plus !</p>
            </div>
            <span aria-hidden="true" className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-bold shadow-xl sm:flex"><Compass className="size-5 text-brand-link" /> À ton rythme</span>
          </div>
        </div>
      </section>
      <section className="border-t border-border/70 bg-card/50 py-20">
        <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-link">Le plaisir d&apos;apprendre</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">Un jeu qui nourrit ta curiosité.</h2>
          <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">Pas besoin d&apos;être expert : découvre, entraîne-toi et vois tes connaissances évoluer, question après question.</p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">{features.map(feature => {
            const Icon = feature.icon;
            return <div key={feature.title} className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
              <span className={"inline-flex size-12 items-center justify-center rounded-2xl " + feature.bg + " " + feature.color}><Icon aria-hidden="true" className="size-6" /></span>
              <h3 className="mt-6 text-xl font-bold">{feature.title}</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{feature.copy}</p>
            </div>;
          })}</div>
        </div>
      </section>
      <section className="mx-auto grid max-w-[1180px] items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-300"><BrainCircuit aria-hidden="true" className="size-6" /></span>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">Visualise ce que tu sais. Découvre ce qu&apos;il te reste à explorer.</h2>
          <p className="mt-5 leading-8 text-muted-foreground">Retrouve tes progrès, tes domaines de prédilection et ceux qui méritent un petit entraînement.</p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <h3 className="text-lg font-bold">Sept façons d&apos;être curieux</h3>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">{[
            ["Histoire", "bg-rose-500/10 text-rose-700 dark:text-rose-300"],
            ["Géographie", "bg-blue-500/10 text-blue-700 dark:text-blue-300"],
            ["Sciences", "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"],
            ["Arts & culture", "bg-pink-500/10 text-pink-700 dark:text-pink-300"],
            ["Économie", "bg-orange-500/10 text-orange-700 dark:text-orange-300"],
            ["Politique", "bg-yellow-500/10 text-yellow-700 dark:text-yellow-300"],
            ["Sport", "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300"],
          ].map(([label,color]) => <div key={label} className={"flex min-h-20 items-center justify-center rounded-2xl p-3 text-center text-sm font-semibold "+color}>{label}</div>)}</div>
        </div>
      </section>
      <section className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-[1132px] rounded-[30px] bg-gradient-to-r from-violet-700 via-indigo-700 to-blue-700 px-6 py-12 text-center text-white sm:px-12 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-100">Prêt à jouer ?</p>
          <h2 className="mx-auto mt-3 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">La prochaine chose que tu apprendras est à une question de toi.</h2>
          <p className="mx-auto mt-4 max-w-xl leading-7 text-violet-100">Crée ton profil et lance ta première mission.</p>
          <Link href="/auth/sign-up" className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-7 py-3 font-bold text-indigo-800 hover:bg-violet-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">Je commence <ArrowRight aria-hidden="true" className="size-5" /></Link>
        </div>
      </section>
    </main>
    <PublicSiteFooter />
  </div>;
}
