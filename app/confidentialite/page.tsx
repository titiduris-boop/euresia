import type { Metadata } from "next";
import Link from "next/link";
import { PublicLegalShell } from "@/components/public/public-shell";
import { PUBLICATION_DRAFT } from "@/lib/legal/publication-draft";

export const metadata: Metadata = { title: "Confidentialité — Eurésia", description: "Comprendre comment Eurésia utilise les données des joueurs.", robots: { index: false, follow: true } };
const heading = "text-xl font-bold tracking-tight sm:text-2xl";

export default function PrivacyPolicyPage() {
  return <PublicLegalShell title="Confidentialité" description="Le fonctionnement des comptes, de la progression et des fonctionnalités sociales d'Eurésia.">
    <section aria-labelledby="responsable" className="space-y-3">
      <h2 id="responsable" className={heading}>1. Responsable et contact</h2>
      <p>Responsables conjoints du traitement : <strong>{PUBLICATION_DRAFT.dataController}</strong>. Les deux coéditeurs déterminent ensemble les finalités et les moyens des traitements liés au service.</p>
      <p>Une répartition écrite de leurs obligations respectives (information des joueurs, sécurité, demandes de droits et incidents) doit encore être formalisée conformément à l&apos;article 26 du RGPD, puis ses grandes lignes mises à disposition des joueurs. Tu peux exercer tes droits auprès de chacun des responsables conjoints.</p>
      <p>Contact pour exercer tes droits : <a href={"mailto:" + PUBLICATION_DRAFT.dataContact} className="font-semibold text-brand-link underline underline-offset-4">{PUBLICATION_DRAFT.dataContact}</a>. Les coéditeurs peuvent être contactés à cette adresse.</p>
    </section>
    <section aria-labelledby="collecte" className="space-y-3">
      <h2 id="collecte" className={heading}>2. Quelles données et pourquoi ?</h2>
      <div className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-5"><h3 className="font-bold">Compte et connexion</h3><p className="mt-2">Adresse email, identifiant de compte et données techniques d&apos;authentification. Supabase Auth gère les inscriptions, les connexions et la confirmation des emails.</p></div>
        <div className="rounded-2xl border border-border bg-card p-5"><h3 className="font-bold">Jeu et progression</h3><p className="mt-2">Pseudonyme, onboarding, réponses, missions, diagnostics, scores, niveaux de maîtrise et récompenses, pour enregistrer le parcours et retrouver ses progrès.</p></div>
        <div className="rounded-2xl border border-border bg-card p-5"><h3 className="font-bold">Amis, duels et classements</h3><p className="mt-2">Relations entre joueurs, invitations, résultats, classements et badges. Le pseudonyme et certaines performances peuvent être visibles par d&apos;autres joueurs selon les fonctionnalités et leurs réglages. L&apos;email n&apos;a pas vocation à apparaître dans les classements.</p></div>
        <div className="rounded-2xl border border-border bg-card p-5"><h3 className="font-bold">Fonctionnement technique</h3><p className="mt-2">Sessions, identifiants techniques et journaux de requêtes pouvant contenir l&apos;adresse IP et des données de navigateur pour assurer le fonctionnement et la sécurité.</p></div>
      </div>
      <p>Lorsque le mode « Jouer avec un pseudo » est proposé, aucun e-mail ni mot de passe n&apos;est nécessaire pour commencer. Supabase crée un identifiant technique unique et une session conservée dans les cookies du navigateur. Les données de jeu sont enregistrées sous cet identifiant, comme pour un compte classique. Le pseudo constitue une identité publique ; il ne donne pas accès à un autre compte.</p>
      <p>L&apos;association d&apos;une adresse e-mail est facultative et demande une vérification. Elle conserve le même profil et sa progression. Sans adresse vérifiée, une perte de session, une déconnexion ou un changement de navigateur peut empêcher de retrouver le profil ; saisir le pseudo ne permet pas de le récupérer. Aucun transfert ou fusion automatique n&apos;est effectué lors d&apos;une connexion à un compte existant. Les fonctionnalités sociales sont facultatives.</p>
    </section>
    <section aria-labelledby="fondement" className="space-y-3">
      <h2 id="fondement" className={heading}>3. Fondements du traitement</h2>
      <p>La gestion du compte et de la progression est nécessaire pour fournir le service demandé (article 6.1.b du RGPD). Les opérations techniques de sécurisation et de prévention des abus peuvent reposer sur l&apos;intérêt légitime du responsable (article 6.1.f), sous réserve de la validation définitive de cette analyse.</p>
      <p>Aucun système de publicité ciblée n&apos;a été identifié dans le code examiné.</p>
    </section>
    <section aria-labelledby="prestataires" className="space-y-3">
      <h2 id="prestataires" className={heading}>4. Prestataires et localisation</h2>
      <p><strong>Supabase</strong> fournit l&apos;authentification et la base de données. Le projet principal est configuré en région <strong>eu-west-1 (Irlande)</strong>.</p>
      <p><strong>Vercel</strong> héberge le site et assure des fonctions de réseau et de diffusion. Des données techniques peuvent être traitées hors de l&apos;Espace économique européen. Les garanties de transferts et accords de sous-traitance applicables doivent être vérifiés avant la publication définitive.</p>
      <p className="text-sm text-muted-foreground">Informations officielles : <Link href="https://supabase.com/legal" className="underline underline-offset-4">Supabase</Link> et <Link href="https://vercel.com/legal" className="underline underline-offset-4">Vercel</Link>.</p>
    </section>
    <section aria-labelledby="duree" className="space-y-3">
      <h2 id="duree" className={heading}>5. Conservation et suppression</h2>
      <p>Les coéditeurs ont retenu comme <strong>objectif de conservation</strong> des données personnelles du compte et du jeu : <strong>{PUBLICATION_DRAFT.retentionPolicy}</strong>. Une connexion ou une action volontaire avec un compte authentifié compte comme une activité ; un renouvellement automatique de session ne compte pas. <strong>Cette politique n&apos;est pas encore appliquée par une suppression automatique</strong> : le suivi fiable de l&apos;activité et le dispositif d&apos;effacement restent à développer et à vérifier. Les durées propres aux sauvegardes et aux journaux techniques doivent aussi être précisées.</p>
      <p>Tu peux demander l&apos;effacement des informations te concernant dans les conditions prévues par la réglementation. Cette version de préparation ne prétend pas qu&apos;un effacement automatique est déjà disponible.</p>
    </section>
    <section aria-labelledby="traceurs" className="space-y-3">
      <h2 id="traceurs" className={heading}>6. Cookies et traceurs</h2>
      <p>Des mécanismes de session nécessaires à la connexion et des préférences d&apos;affichage (comme le thème) peuvent être conservés sur ton appareil. Aucun traceur publicitaire n&apos;a été repéré dans le code inspecté.</p>
      <p>Un contrôle final des services chargés en production est nécessaire pour confirmer l&apos;inventaire des traceurs et, le cas échéant, recueillir le consentement pour ceux qui ne sont pas strictement nécessaires.</p>
    </section>
    <section aria-labelledby="droits" className="space-y-3">
      <h2 id="droits" className={heading}>7. Tes droits</h2>
      <p>Tu peux, selon ta situation, demander l&apos;accès, la rectification, l&apos;effacement, la limitation, la portabilité et exercer ton droit d&apos;opposition lorsqu&apos;il est applicable. Ces demandes peuvent être adressées à l&apos;email de contact indiqué dans la première section.</p>
      <p>Tu peux également déposer une plainte auprès de la <Link href="https://www.cnil.fr/fr/plaintes" className="font-semibold text-brand-link underline underline-offset-4">CNIL</Link>.</p>
    </section>
    <section aria-labelledby="mineurs" className="space-y-3">
      <h2 id="mineurs" className={heading}>8. Mineurs</h2>
      <p>Eurésia a vocation à être accessible à tous les âges. À ce stade, aucun contrôle d&apos;âge ni mécanisme vérifié de recueil de l&apos;accord parental n&apos;est mis en œuvre. En France, lorsque le traitement de données d&apos;un enfant de moins de 15 ans dans le cadre d&apos;un service en ligne est fondé sur son consentement, l&apos;accord conjoint de l&apos;enfant et d&apos;un titulaire de l&apos;autorité parentale est en principe requis. Les modalités d&apos;inscription, les éventuels traitements reposant sur le consentement et la protection des fonctionnalités sociales doivent être clarifiés avant une ouverture générale à ce public.</p>
    </section>
    <p className="border-t border-border pt-5 text-xs text-muted-foreground">Document préparatoire — 11 octobre 2026. À compléter et approuver avant publication.</p>
  </PublicLegalShell>;
}
