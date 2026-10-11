import type { ReactNode } from "react";
import Link from "next/link";
import { EuresiaBrand } from "@/components/brand/euresia-brand";

export function PublicSiteHeader({ premium = false }: { premium?: boolean }) {
  return (
    <header className={premium
      ? "relative z-30 border-b border-white/10 bg-[#070c1c] text-white"
      : "relative z-30 border-b border-border/70 bg-background/95"}>
      <nav aria-label="Navigation publique" className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:py-4">
        <Link href="/" aria-label="Eurésia — accueil" className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">
          <EuresiaBrand variant="compact" eager />
        </Link>
        {premium ? <div className="hidden items-center gap-8 text-sm font-medium text-slate-300 lg:flex">
          <Link href="/#comment-ca-marche" className="rounded-sm py-2 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">Comment ça marche</Link>
          <Link href="/#univers" className="rounded-sm py-2 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">Les domaines</Link>
          <Link href="/#defis" className="rounded-sm py-2 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">Les défis</Link>
        </div> : null}
        <div className="flex items-center gap-1.5 sm:gap-3">
          <Link href="/auth/continue" className={premium
            ? "inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
            : "inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"}>Connexion</Link>
          <Link href="/auth/sign-up" className={premium
            ? "inline-flex min-h-11 items-center justify-center rounded-xl bg-white px-4 text-sm font-bold text-[#11163d] transition hover:bg-violet-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:px-5"
            : "inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-5"}>Commencer</Link>
        </div>
      </nav>
    </header>
  );
}

export function PublicSiteFooter({ compact = false, premium = false }: { compact?: boolean; premium?: boolean }) {
  return (
    <footer className={premium ? "border-t border-white/10 bg-[#070c1c] text-slate-400" : "border-t border-border/70"}>
      <div className={compact
        ? "mx-auto flex w-full max-w-4xl flex-wrap items-center justify-center gap-x-7 gap-y-1 px-4 py-4 text-xs text-muted-foreground"
        : "mx-auto flex w-full max-w-[1200px] flex-col items-start justify-between gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:px-6"}>
        {!compact ? <span>Eurésia © 2026 · Cultive ta curiosité.</span> : null}
        <nav aria-label="Informations juridiques" className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <Link href="/mentions-legales" className="inline-flex min-h-11 items-center rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">Mentions légales</Link>
          <Link href="/confidentialite" className="inline-flex min-h-11 items-center rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">Confidentialité</Link>
          {!compact ? <Link href="mailto:euresia_projet@gmail.com" className="inline-flex min-h-11 items-center rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">Contact</Link> : null}
        </nav>
      </div>
    </footer>
  );
}

export function PublicLegalShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <PublicSiteHeader />
      <main className="mx-auto w-full max-w-[840px] flex-1 px-4 pb-16 pt-10 sm:px-6 sm:pt-16">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-link">Informations sur Eurésia</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-4 text-base leading-7 text-muted-foreground">{description}</p>
        <div role="note" className="mt-8 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm leading-6">
          <strong>Brouillon — à valider avant publication.</strong> Les coéditeurs et leur contact sont identifiés. Les coordonnées légalement requises, la direction de publication et l’application effective de la conservation d’un an restent à valider avant diffusion définitive.
        </div>
        <article className="mt-10 space-y-9 text-sm leading-7 sm:text-base">{children}</article>
      </main>
      <PublicSiteFooter />
    </div>
  );
}
