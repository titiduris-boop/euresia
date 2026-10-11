import type { ReactNode } from "react";
import Link from "next/link";
import { EuresiaBrand } from "@/components/brand/euresia-brand";

export function PublicSiteHeader() {
  return <header className="border-b border-border/70 bg-background/90">
    <nav aria-label="Navigation publique" className="mx-auto flex max-w-[1180px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
      <Link href="/" aria-label="Eurésia — accueil" className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><EuresiaBrand variant="compact" eager /></Link>
      <div className="flex items-center gap-2">
        <Link href="/auth/continue" className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Se connecter</Link>
        <Link href="/auth/sign-up" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Commencer</Link>
      </div>
    </nav>
  </header>;
}

export function PublicSiteFooter({ compact = false }: { compact?: boolean }) {
  return <footer className="border-t border-border/70">
    <div className={compact ? "mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-6 px-4 py-3 text-xs text-muted-foreground" : "mx-auto flex max-w-[1180px] flex-col justify-between gap-3 px-4 py-7 text-sm text-muted-foreground sm:flex-row sm:items-center sm:px-6"}>
      {!compact && <span>Eurésia · La culture générale comme un jeu.</span>}
      <nav aria-label="Informations juridiques" className="flex flex-wrap items-center gap-x-5">
        <Link href="/mentions-legales" className="inline-flex min-h-11 items-center rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Mentions légales</Link>
        <Link href="/confidentialite" className="inline-flex min-h-11 items-center rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Confidentialité</Link>
      </nav>
    </div>
  </footer>;
}

export function PublicLegalShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <div className="flex min-h-svh flex-col">
    <PublicSiteHeader />
    <main className="mx-auto w-full max-w-[840px] flex-1 px-4 pb-16 pt-10 sm:px-6 sm:pt-16">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-link">Informations sur Eurésia</p>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-4 text-base leading-7 text-muted-foreground">{description}</p>
      <div role="note" className="mt-8 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm leading-6">
        <strong>Brouillon — à valider avant publication.</strong> Les coéditeurs et leur contact sont identifiés. Les coordonnées légalement requises, la direction de publication et l&apos;application effective de la conservation d&apos;un an restent à valider avant diffusion définitive.
      </div>
      <article className="mt-10 space-y-9 text-sm leading-7 sm:text-base">{children}</article>
    </main>
    <PublicSiteFooter />
  </div>;
}
