import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BookOpenText, BrainCircuit, CheckCircle2,
  ChevronRight, CircleHelp, Flame, Globe2, Medal, Sparkles, Swords,
  Target, Trophy, Users, Zap,
} from "lucide-react";
import { PublicSiteFooter, PublicSiteHeader } from "@/components/public/public-shell";

export const metadata: Metadata = {
  title: "Eurésia — La culture générale devient un jeu",
  description: "Découvre 300 connaissances, réponds à 900 questions et développe ta culture générale à travers des missions, des défis quotidiens et des duels.",
  alternates: { canonical: "https://euresia.vercel.app/" },
  openGraph: {
    type: "website",
    url: "https://euresia.vercel.app/",
    title: "Eurésia — La culture générale devient un jeu",
    description: "300 connaissances. 900 questions. Un nouveau réflexe de curiosité.",
  },
};

const domains = [
  { title: "Histoire", desc: "Hier éclaire aujourd’hui.", src: "/brand/pictos/history.webp", tint: "from-rose-500/15 to-rose-500/5", border: "hover:border-rose-400/45" },
  { title: "Géographie", desc: "Un monde à parcourir.", src: "/brand/pictos/geography.webp", tint: "from-blue-500/15 to-blue-500/5", border: "hover:border-blue-400/45" },
  { title: "Sciences", desc: "La curiosité en action.", src: "/brand/pictos/science.webp", tint: "from-emerald-500/15 to-emerald-500/5", border: "hover:border-emerald-400/45" },
  { title: "Arts & culture", desc: "Des idées qui traversent le temps.", src: "/brand/pictos/arts-culture.webp", tint: "from-pink-500/15 to-pink-500/5", border: "hover:border-pink-400/45" },
  { title: "Économie", desc: "Décoder ce qui nous entoure.", src: "/brand/pictos/economy.webp", tint: "from-orange-500/15 to-orange-500/5", border: "hover:border-orange-400/45" },
  { title: "Politique & institutions", desc: "Comprendre les règles du jeu.", src: "/brand/pictos/politics-institutions.webp", tint: "from-yellow-500/15 to-yellow-500/5", border: "hover:border-yellow-400/45" },
  { title: "Sport", desc: "Au-delà des records.", src: "/brand/pictos/sport.webp", tint: "from-cyan-500/15 to-cyan-500/5", border: "hover:border-cyan-400/45" },
] as const;

const learningSteps = [
  { index: "01", icon: BookOpenText, title: "Découvre", detail: "Une notion, une histoire, une idée nouvelle. Commence par comprendre." },
  { index: "02", icon: Target, title: "Teste-toi", detail: "Transforme la découverte en questions. En quelques minutes, ton cerveau travaille." },
  { index: "03", icon: BrainCircuit, title: "Progresse", detail: "Retrouve tes acquis et les domaines que tu as encore envie d’explorer." },
] as const;

const primaryButton = "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-500 to-blue-500 px-7 py-3 text-base font-bold text-white shadow-[0_16px_42px_-14px_rgba(95,83,255,0.75)] transition duration-200 hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-[#080e20] motion-reduce:transform-none";

export default function PublicHomePage() {
  return (
    <div className="min-h-svh">
      <PublicSiteHeader premium />
      <main>
        <section className="relative isolate overflow-hidden bg-[#070c1c] text-white">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_76%_32%,rgba(91,61,255,0.22),transparent_42%),radial-gradient(ellipse_at_21%_85%,rgba(40,102,228,0.13),transparent_38%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.11] [background-image:linear-gradient(rgba(178,197,255,0.24)_1px,transparent_1px),linear-gradient(90deg,rgba(178,197,255,0.24)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
          <div className="relative mx-auto grid w-full max-w-[1200px] items-center gap-8 px-4 pb-14 pt-14 sm:px-6 sm:pb-24 sm:pt-20 lg:min-h-[690px] lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 lg:pb-24 lg:pt-20">
            <div className="relative z-10">
              <p className="inline-flex items-center gap-2.5 rounded-full border border-violet-300/20 bg-violet-300/[0.08] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-violet-200 sm:text-xs">
                <span aria-hidden="true" className="size-2 rounded-full bg-cyan-300 shadow-[0_0_15px_rgba(91,231,255,0.9)]" />
                À chaque question, une découverte
              </p>
              <h1 className="mt-7 max-w-[750px] text-[clamp(3.15rem,6vw,5.9rem)] font-extrabold leading-[1.04] tracking-[-0.065em]">
                Ta curiosité mérite <span className="bg-gradient-to-r from-violet-300 via-blue-300 to-cyan-200 bg-clip-text text-transparent">de grandir.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
                La culture générale, version jeu. Des missions courtes, des défis qui donnent envie de revenir et des connaissances qui restent.
              </p>
              <div className="mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                <Link href="/start" className={primaryButton}>Commencer à jouer <ArrowRight aria-hidden="true" className="size-5" /></Link>
                <Link href="#comment-ca-marche" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/[0.05] px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">Découvrir Eurésia <ChevronRight aria-hidden="true" className="size-4" /></Link>
              </div>
              <Link href="/auth/login" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-slate-300 underline underline-offset-4">J&apos;ai déjà un compte</Link>
              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-white/10 pt-7">
                <div><strong className="block text-[26px] font-extrabold tracking-tight">300</strong><span className="text-xs font-medium text-slate-400">connaissances</span></div>
                <div className="h-9 w-px bg-white/15" aria-hidden="true" />
                <div><strong className="block text-[26px] font-extrabold tracking-tight">900</strong><span className="text-xs font-medium text-slate-400">questions</span></div>
                <div className="h-9 w-px bg-white/15" aria-hidden="true" />
                <div><strong className="block text-[26px] font-extrabold tracking-tight">7</strong><span className="text-xs font-medium text-slate-400">domaines</span></div>
              </div>
            </div>

            <div aria-label="Illustration de l’univers Eurésia" className="relative mx-auto aspect-square w-full max-w-[560px]">
              <div aria-hidden="true" className="absolute inset-[8%] rounded-full border border-violet-300/15 shadow-[0_0_90px_10px_rgba(86,68,255,0.16),inset_0_0_70px_rgba(40,162,240,0.06)]" />
              <div aria-hidden="true" className="absolute inset-[19%] rounded-full border border-dashed border-blue-300/15" />
              <div aria-hidden="true" className="absolute left-[9%] top-[14%] size-2 rounded-full bg-blue-300 shadow-[0_0_24px_6px_rgba(94,173,255,0.55)]" />
              <div aria-hidden="true" className="absolute bottom-[13%] right-[10%] size-2 rounded-full bg-violet-300 shadow-[0_0_24px_6px_rgba(145,90,255,0.55)]" />
              <Image src="/brand/brain/brain-global.webp" alt="Cerveau 3D multicolore, symbole des sept domaines de connaissances d’Eurésia" width={1254} height={1254} sizes="(max-width: 640px) 95vw, (max-width: 1024px) 540px, 520px" priority className="relative z-10 h-full w-full object-contain drop-shadow-[0_35px_80px_rgba(56,67,215,0.4)]" />
              <div className="absolute left-[1%] top-[16%] z-20 max-w-[47%] rounded-2xl border border-white/15 bg-[#16213a]/85 px-3 py-3 shadow-2xl backdrop-blur-xl sm:left-[0%] sm:px-4 sm:py-3.5">
                <p className="flex items-center gap-2 text-[11px] font-bold text-cyan-200 sm:text-xs"><Zap aria-hidden="true" className="size-4" /> MISSION EXPRESS</p>
                <p className="mt-1 text-xs font-semibold text-white sm:text-sm">Quelques minutes pour apprendre</p>
              </div>
              <div className="absolute bottom-[14%] right-[0%] z-20 max-w-[49%] rounded-2xl border border-white/15 bg-[#17213d]/90 px-3 py-3 shadow-2xl backdrop-blur-xl sm:px-4 sm:py-3.5">
                <p className="flex items-center gap-2 text-[11px] font-bold text-violet-200 sm:text-xs"><Trophy aria-hidden="true" className="size-4 text-amber-300" /> DÉFI DU JOUR</p>
                <p className="mt-1 text-xs font-semibold text-white sm:text-sm">À toi de jouer</p>
              </div>
              <p className="sr-only">Illustration de produit non interactive.</p>
            </div>
          </div>
          <div className="relative border-t border-white/[0.08] bg-white/[0.025]">
            <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-center gap-x-10 gap-y-3 px-4 py-5 text-xs font-semibold text-slate-400 sm:px-6 sm:text-sm">
              <span className="inline-flex items-center gap-2"><Sparkles aria-hidden="true" className="size-4 text-violet-300" /> Découvrir</span>
              <span className="inline-flex items-center gap-2"><CircleHelp aria-hidden="true" className="size-4 text-blue-300" /> Comprendre</span>
              <span className="inline-flex items-center gap-2"><Flame aria-hidden="true" className="size-4 text-amber-300" /> Retenir</span>
              <span className="inline-flex items-center gap-2"><Users aria-hidden="true" className="size-4 text-cyan-300" /> Défier ses amis</span>
            </div>
          </div>
        </section>

        <section id="comment-ca-marche" className="scroll-mt-10 bg-background py-20 sm:py-28">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-link">Apprendre sans s’en rendre compte</p>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-[44px]">Quelques minutes. Une idée de plus.</h2>
              <p className="mt-5 max-w-xl text-base leading-8 text-muted-foreground">Pas besoin de réviser des heures. Eurésia transforme l’envie de savoir en un réflexe aussi simple que de jouer.</p>
            </div>
            <div className="mt-12 grid gap-4 lg:grid-cols-3">
              {learningSteps.map(step => {
                const Icon = step.icon;
                return <article key={step.index} className="group relative overflow-hidden rounded-[28px] border border-border bg-card p-7 shadow-[var(--shadow-card)] transition duration-200 hover:-translate-y-1 hover:shadow-xl motion-reduce:transform-none sm:p-8">
                  <div className="absolute right-6 top-5 text-[70px] font-black leading-none tracking-[-0.1em] text-foreground/[0.04]" aria-hidden="true">{step.index}</div>
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-violet-500/10 text-brand-link"><Icon aria-hidden="true" className="size-7" /></div>
                  <p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">Étape {step.index}</p>
                  <h3 className="mt-2 text-2xl font-extrabold tracking-tight">{step.title}</h3>
                  <p className="mt-3 max-w-xs text-sm leading-7 text-muted-foreground">{step.detail}</p>
                </article>;
              })}
            </div>
          </div>
        </section>

        <section id="defis" className="scroll-mt-10 border-y border-border/70 bg-card/50 py-20 sm:py-28">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-link">À chacun sa façon de jouer</p>
                <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-[44px]">Se dépasser, sans se prendre au sérieux.</h2>
              </div>
              <Link href="/start" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-link underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Découvrir les défis <ArrowUpRight aria-hidden="true" className="size-4" /></Link>
            </div>
            <div className="mt-11 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
              <article className="relative flex min-h-[350px] flex-col justify-between overflow-hidden rounded-[32px] bg-[#111737] p-7 text-white shadow-xl sm:p-9">
                <div aria-hidden="true" className="absolute -right-28 -top-24 size-[400px] rounded-full bg-violet-600/25 blur-3xl" />
                <div aria-hidden="true" className="absolute bottom-0 right-0 h-[160px] w-[290px] rounded-full bg-cyan-400/10 blur-3xl" />
                <div className="relative z-10">
                  <div className="flex size-14 items-center justify-center rounded-2xl border border-violet-300/25 bg-violet-300/15"><Trophy aria-hidden="true" className="size-7 text-amber-300" /></div>
                  <p className="mt-9 text-xs font-bold uppercase tracking-[0.18em] text-violet-200">Défi quotidien</p>
                  <h3 className="mt-3 max-w-md text-[31px] font-extrabold leading-tight tracking-tight sm:text-[38px]">Une petite victoire à portée de question.</h3>
                  <p className="mt-4 max-w-sm text-sm leading-7 text-slate-300">Chaque jour, une nouvelle chance de tester ta culture générale et de grimper dans le classement.</p>
                </div>
                <div className="relative z-10 mt-8 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
                  <span className="flex items-center gap-2 text-sm font-bold"><Medal aria-hidden="true" className="size-5 text-amber-300" /> Le défi du jour</span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-violet-100">Tous les jours</span>
                </div>
              </article>
              <div className="grid gap-5">
                <article className="relative overflow-hidden rounded-[28px] border border-border bg-card p-7 shadow-sm sm:p-8">
                  <div className="flex items-center justify-between gap-4">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-300"><Swords aria-hidden="true" className="size-6" /></span>
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-muted-foreground">Entre amis</span>
                  </div>
                  <h3 className="mt-6 text-2xl font-extrabold tracking-tight">À deux, c’est encore mieux.</h3>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">Retrouve tes amis, lance un duel et vois qui aura le dernier mot.</p>
                </article>
                <article className="relative overflow-hidden rounded-[28px] border border-border bg-card p-7 shadow-sm sm:p-8">
                  <div className="flex items-center justify-between gap-4">
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-300"><BrainCircuit aria-hidden="true" className="size-6" /></span>
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-muted-foreground">Ta progression</span>
                  </div>
                  <h3 className="mt-6 text-2xl font-extrabold tracking-tight">Ton cerveau, ton parcours.</h3>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">Découvre où tu progresses et les savoirs que tu as envie de renforcer.</p>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section id="univers" className="scroll-mt-10 bg-background py-20 sm:py-28">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-violet-500/10 text-brand-link"><Globe2 aria-hidden="true" className="size-7" /></div>
              <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-brand-link">Tout un monde de questions</p>
              <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight sm:text-[44px]">Sept domaines. Une infinité de curiosités.</h2>
              <p className="mt-5 text-base leading-8 text-muted-foreground">De l’Histoire aux Sciences, explore ce qui te passionne et laisse-toi surprendre par le reste.</p>
            </div>
            <div className="mx-auto mt-11 grid max-w-[1060px] grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {domains.map(domain => <article key={domain.title} className={"group relative flex min-h-[180px] flex-col items-start overflow-hidden rounded-[25px] border border-border bg-gradient-to-br " + domain.tint + " p-4 transition duration-200 hover:-translate-y-1 hover:shadow-lg motion-reduce:transform-none sm:min-h-[205px] sm:p-6 " + domain.border}>
                <Image src={domain.src} alt="" width={68} height={68} sizes="68px" className="size-[62px] object-contain drop-shadow-md" loading="lazy" />
                <h3 className="mt-auto pt-4 text-base font-extrabold leading-snug tracking-tight sm:text-lg">{domain.title}</h3>
                <p className="mt-1 text-xs leading-5 text-muted-foreground sm:text-sm">{domain.desc}</p>
              </article>)}
              <div className="flex min-h-[180px] flex-col items-start justify-between rounded-[25px] border border-violet-500/25 bg-violet-500/10 p-4 sm:min-h-[205px] sm:p-6">
                <Sparkles aria-hidden="true" className="size-9 text-brand-link" />
                <div><p className="text-lg font-extrabold tracking-tight">Et plein de choses à découvrir.</p><p className="mt-2 text-sm text-muted-foreground">La curiosité n’a pas de limites.</p></div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-background px-4 pb-20 sm:px-6 sm:pb-28">
          <div className="relative mx-auto max-w-[1160px] overflow-hidden rounded-[34px] bg-[#0b1230] px-6 py-14 text-center text-white shadow-[0_32px_80px_-28px_rgba(32,34,111,0.45)] sm:px-12 sm:py-20">
            <div aria-hidden="true" className="pointer-events-none absolute -left-16 -top-36 size-[380px] rounded-full bg-violet-600/25 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-44 -right-8 size-[440px] rounded-full bg-blue-500/20 blur-3xl" />
            <div className="relative z-10">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10"><Sparkles aria-hidden="true" className="size-7 text-violet-200" /></div>
              <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-violet-200">Ça commence ici</p>
              <h2 className="mx-auto mt-4 max-w-[700px] text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">Ta prochaine découverte t’attend.</h2>
              <p className="mx-auto mt-5 max-w-lg text-base leading-8 text-slate-300">Crée ton profil. Lance ta première mission. Et vois jusqu’où ta curiosité peut t’emmener.</p>
              <Link href="/start" className={primaryButton + " mt-8"}>Commencer à jouer <ArrowRight aria-hidden="true" className="size-5" /></Link>
              <p className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-400"><CheckCircle2 aria-hidden="true" className="size-4" /> Quelques minutes suffisent pour commencer</p>
            </div>
          </div>
        </section>
      </main>
      <PublicSiteFooter premium />
    </div>
  );
}
