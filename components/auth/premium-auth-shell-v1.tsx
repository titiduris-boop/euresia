import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BookOpenCheck, CheckCircle2, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import { EuresiaBrand } from "@/components/brand/euresia-brand";

type PremiumAuthShellProps = {
  variant: "start" | "secure";
  children: ReactNode;
};

const themes = {
  start: {
    eyebrow: "UNE NOUVELLE FAÇON D'APPRENDRE",
    first: "Ta curiosité.",
    second: "Ton terrain de jeu.",
    description: "La culture générale se découvre à ton rythme. Quelques minutes suffisent pour apprendre quelque chose de nouveau.",
    highlights: [
      { title: "300 connaissances", detail: "Pour explorer sept univers", icon: BookOpenCheck },
      { title: "900 questions", detail: "Pour transformer tes découvertes en acquis", icon: Sparkles },
      { title: "Une progression qui t'appartient", detail: "Du premier défi à tes prochains badges", icon: Trophy },
    ],
  },
  secure: {
    eyebrow: "TON AVENTURE SE POURSUIT",
    first: "Ta progression.",
    second: "Partout avec toi.",
    description: "Tu as commencé sans créer de compte. Un e-mail vérifié suffit maintenant pour garder le même profil sur tes appareils.",
    highlights: [
      { title: "Même pseudo", detail: "Ton identité de joueur ne change pas", icon: CheckCircle2 },
      { title: "Même progression", detail: "Tes XP, tes badges et tes résultats restent là", icon: Trophy },
      { title: "Accès sur tes appareils", detail: "Après validation de ton adresse e-mail", icon: ShieldCheck },
    ],
  },
} as const;

export function PremiumAuthShellV1({ variant, children }: PremiumAuthShellProps) {
  const theme = themes[variant];

  return (
    <main className="relative isolate min-h-svh overflow-hidden bg-[#070D1D] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_16%,rgba(96,64,248,0.19),transparent_39%),radial-gradient(ellipse_at_13%_88%,rgba(30,89,230,0.14),transparent_43%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.09] [background-image:linear-gradient(rgba(202,214,255,0.3)_1px,transparent_1px),linear-gradient(90deg,rgba(202,214,255,0.3)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:linear-gradient(to_bottom,black,transparent_90%)]" />
      <div className="pointer-events-none absolute -right-36 top-12 h-[420px] w-[420px] rounded-full bg-violet-600/10 blur-[110px]" aria-hidden="true" />

      <div className="relative mx-auto grid min-h-svh w-full max-w-[1180px] items-center gap-10 px-4 py-8 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14 lg:py-16">
        <section aria-label="Découvrir Eurésia" className="hidden h-full min-h-[600px] flex-col justify-between py-3 lg:flex">
          <Link href="/" aria-label="Retour à l'accueil Eurésia" className="inline-flex w-fit items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
            <EuresiaBrand variant="compact" className="text-white" eager />
          </Link>

          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/10 px-3.5 py-2 text-[11px] font-bold tracking-[0.14em] text-violet-200">
              <Sparkles size={15} aria-hidden="true" />
              {theme.eyebrow}
            </span>
            <h2 className="mt-7 max-w-[560px] text-[clamp(3rem,4.15vw,4.7rem)] font-extrabold leading-[1.09] tracking-[-0.065em]">
              {theme.first}<br />
              <span className="bg-gradient-to-r from-violet-300 via-blue-300 to-cyan-200 bg-clip-text text-transparent">{theme.second}</span>
            </h2>
            <p className="mt-5 max-w-md text-base leading-8 text-slate-300">{theme.description}</p>
            <div className="mt-9 space-y-4">
              {theme.highlights.map(({ title, detail, icon: Icon }) => (
                <div key={title} className="flex items-start gap-3.5">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-violet-200">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <div className="pt-0.5">
                    <p className="text-sm font-bold text-white">{title}</p>
                    <p className="mt-0.5 text-xs leading-6 text-slate-400">{detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Link href="/" className="inline-flex w-fit items-center gap-2 text-sm font-medium text-slate-400 transition hover:text-white focus-visible:outline-none focus-visible:underline">
            <ArrowLeft size={16} aria-hidden="true" /> Retour à la présentation
          </Link>
        </section>

        <div className="mx-auto w-full max-w-[570px]">
          <div className="mb-7 flex items-center justify-between lg:hidden">
            <Link href="/" aria-label="Retour à l'accueil Eurésia" className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
              <EuresiaBrand variant="compact" className="text-white" eager />
            </Link>
            <Link href="/" aria-label="Retour à la présentation" className="inline-flex size-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
              <ArrowUpRight size={19} aria-hidden="true" />
            </Link>
          </div>
          {children}
          <p className="mt-6 text-center text-xs leading-6 text-slate-400">
            Eurésia · Apprendre, progresser, recommencer.
          </p>
        </div>
      </div>
    </main>
  );
}
