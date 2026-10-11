import type { Metadata } from "next";
import Link from "next/link";
import { PublicLegalShell } from "@/components/public/public-shell";
import { PUBLICATION_DRAFT } from "@/lib/legal/publication-draft";

export const metadata: Metadata = { title: "Mentions légales — Eurésia", description: "Édition et hébergement du site Eurésia.", robots: { index: false, follow: true } };
const heading = "text-xl font-bold tracking-tight sm:text-2xl";

export default function LegalNoticesPage() {
  return <PublicLegalShell title="Mentions légales" description="Les informations relatives à l'édition et à l'hébergement du site Eurésia.">
    <section aria-labelledby="edition" className="space-y-3">
      <h2 id="edition" className={heading}>1. Édition et contact</h2>
      <p>Eurésia est un site de culture générale accessible à <Link className="underline underline-offset-4" href="https://euresia.vercel.app">euresia.vercel.app</Link>.</p>
      <dl className="grid gap-x-4 gap-y-3 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[190px_1fr]">
        <dt className="font-semibold">Éditeur</dt><dd className="text-muted-foreground">{PUBLICATION_DRAFT.publisherIdentity}</dd>
        <dt className="font-semibold">Statut</dt><dd className="text-muted-foreground">{PUBLICATION_DRAFT.publisherStatus}</dd>
        <dt className="font-semibold">Coordonnées privées</dt><dd className="text-muted-foreground">{PUBLICATION_DRAFT.publisherAddress}</dd>
        <dt className="font-semibold">Contact</dt><dd><a href={"mailto:" + PUBLICATION_DRAFT.publisherContact} className="font-semibold text-brand-link underline underline-offset-4">{PUBLICATION_DRAFT.publisherContact}</a></dd>
        <dt className="font-semibold">Directeur de la publication</dt><dd className="text-muted-foreground">{PUBLICATION_DRAFT.publicationDirector}</dd>
      </dl>
      <p className="text-sm text-muted-foreground">Les coéditeurs publient aujourd&apos;hui Eurésia à titre personnel, sans monétisation actuelle. Ils souhaitent préserver leurs adresses et numéros de téléphone privés. L&apos;article 1-1 II de la LCEN prévoit cette possibilité pour une édition à titre non professionnel <strong>sous réserve que les éléments d&apos;identification personnelle requis aient été communiqués à l&apos;hébergeur</strong>. Cette formalité reste à vérifier ; le régime de publication devra être réexaminé si le projet devient commercial.</p>
    </section>
    <section aria-labelledby="hebergement" className="space-y-3">
      <h2 id="hebergement" className={heading}>2. Hébergement et données</h2>
      <p>Le site est hébergé par <strong>Vercel Inc.</strong>, 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis. Site : <Link className="underline underline-offset-4" href="https://vercel.com">vercel.com</Link>. Téléphone : {PUBLICATION_DRAFT.hostingPhone}.</p>
      <p>Les comptes et la base de données utilisent <strong>Supabase</strong>, projet configuré dans la région <strong>eu-west-1 (Irlande)</strong>. Cette région ne garantit pas la localisation européenne de tous les traitements techniques. Les coordonnées complètes du prestataire de stockage restent à vérifier au regard des obligations de publication.</p>
    </section>
    <section aria-labelledby="contenus" className="space-y-3">
      <h2 id="contenus" className={heading}>3. Contenus et droits</h2>
      <p>L&apos;interface et les contenus d&apos;Eurésia peuvent être protégés par la propriété intellectuelle. Les éléments de tiers restent soumis aux droits de leurs titulaires. Un signalement peut être adressé aux coéditeurs à l&apos;adresse email indiquée ci-dessus.</p>
      <p>Les fiches et questions ont une finalité pédagogique. Malgré les vérifications effectuées, des erreurs peuvent subsister ; elles ne remplacent pas les conseils d&apos;un professionnel dans un domaine spécialisé.</p>
    </section>
    <section aria-labelledby="vie-privee" className="space-y-3">
      <h2 id="vie-privee" className={heading}>4. Données personnelles</h2>
      <p>Consulte la <Link href="/confidentialite" className="font-semibold text-brand-link underline underline-offset-4">politique de confidentialité</Link> pour comprendre quelles informations sont traitées et comment exercer tes droits.</p>
    </section>
    <p className="border-t border-border pt-5 text-xs text-muted-foreground">Document préparatoire — 11 octobre 2026. À valider par l&apos;éditeur avant diffusion publique.</p>
  </PublicLegalShell>;
}
