import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { EuresiaBrand } from "@/components/brand/euresia-brand";
import { getCurrentPublicIdentityV1 } from "@/lib/auth/public-identity-v1";

type PublicHeaderActionsProps = { premium: boolean };

function PublicHeaderGuestActions({ premium }: PublicHeaderActionsProps) {
  return (
        <div className="flex items-center gap-1.5 sm:gap-3">
          <Link href="/auth/continue" className={premium
            ? "inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
            : "inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"}>Connexion</Link>
          <Link href="/auth/sign-up" className={premium
            ? "inline-flex min-h-11 items-center justify-center rounded-xl bg-white px-4 text-sm font-bold text-[#11163d] transition hover:bg-violet-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:px-5"
            : "inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-5"}>Commencer</Link>
        </div>
  );
}

async function PublicHeaderSessionActions({ premium }: PublicHeaderActionsProps) {
  // Read the validated current player identity for this request, never shared across visitors.
  const identity = await getCurrentPublicIdentityV1().catch(() => null);
  if (!identity) return <PublicHeaderGuestActions premium={premium} />;

  const username = identity.username?.trim() || "Profil à compléter";
  return (
    <Link
      href="/jeu"
      aria-label={identity.username ? `Connecté en tant que ${username}. Accéder au jeu.` : "Connecté. Terminer mon profil."}
      className={premium
        ? "group inline-flex min-h-11 max-w-[260px] items-center gap-2 rounded-xl border border-emerald-300/25 bg-white/[0.07] px-3 py-2 text-slate-100 transition hover:border-emerald-300/50 hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 sm:max-w-[370px] sm:gap-2.5 sm:px-4"
        : "group inline-flex min-h-11 max-w-[260px] items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-foreground transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:max-w-[370px] sm:gap-2.5 sm:px-4"}
    >
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.55)]" />
      <span className={premium
        ? "hidden text-xs font-bold text-emerald-200 sm:inline"
        : "hidden text-xs font-bold text-emerald-700 dark:text-emerald-400 sm:inline"}>Connecté</span>
      <span className="max-w-[82px] truncate text-xs font-extrabold sm:max-w-[150px] sm:text-sm">{username}</span>
      <span aria-hidden="true" className="hidden h-5 w-px bg-current opacity-20 lg:block" />
      <span className="hidden whitespace-nowrap text-xs font-bold lg:inline">Mon espace</span>
      <ArrowUpRight aria-hidden="true" className="hidden size-4 shrink-0 opacity-80 lg:block" />
    </Link>
  );
}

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
        <Suspense fallback={<PublicHeaderGuestActions premium={premium} />}>
          <PublicHeaderSessionActions premium={premium} />
        </Suspense>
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
          {!compact ? <Link href="mailto:euresia.projet@gmail.com" className="inline-flex min-h-11 items-center rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400">Contact</Link> : null}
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
          <strong>Version de préparation — à valider avant publication.</strong> Les coéditeurs et le contact public sont renseignés. Il reste à confirmer les formalités d’identification auprès de l’hébergeur, la direction légale de publication, les modalités d’accueil des mineurs et la mise en œuvre des engagements relatifs aux données.
        </div>
        <article className="mt-10 space-y-9 text-sm leading-7 sm:text-base">{children}</article>
      </main>
      <PublicSiteFooter />
    </div>
  );
}
