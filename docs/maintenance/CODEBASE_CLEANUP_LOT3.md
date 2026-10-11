# Eurésia — Lot 3 : audit du code et des dépendances

**Début : 11 octobre 2026 — base `main` `db750e244f248201f209f6307693e71945657ea2` (PR #60).**

## Objectif et limites

Réduire la dette technique sans dégrader le site en production : composants React, modules TypeScript, tests, scripts de maintenance, dépendances Next.js/Supabase et taille des assets. Ce premier lot **ne supprime aucun code applicatif, aucun script existant et aucune donnée**.

La PR est laissée en **Draft**. L'analyse d'imports est un outil de triage, **pas une preuve qu'un fichier peut être supprimé** : Next.js peut charger des modules via conventions de nommage, les scripts peuvent être déclenchés manuellement, et certaines importations sont dynamiques.

## Inventaire initial vérifié sur `main`

| Catégorie | Total approximatif | Observation |
| --- | ---: | --- |
| Sources `app/` TS/TSX | 73 | Pages, routes et actions Next.js |
| Sources `components/` TSX | 67 | Interfaces React |
| Sources `lib/` TS | 73 | Logique métier, calculs et accès aux données |
| Sources `scripts/` JS/TS | 120 | Validation, audits, import et tests |
| Connaissances `content/nodes/` | 300 JSON | À préserver |
| Migrations `supabase/migrations/` | 38 SQL | À préserver et ne jamais réécrire |

## Auditeur statique ajouté

- `scripts/audit-code-reachability.mjs` — lecture seule, fondée sur le parseur TypeScript déjà installé.
- `npm run audit:code-reachability` (ou `npm run audit:code-reachability -- --json`).
- Détecte les imports/exports statiques, `require()` et `import()` littéraux ; suit les alias `@/` et les chemins relatifs.
- Prend les routes Next.js, `proxy.ts` et `next.config.ts` comme points d'entrée applicatifs.
- Intègre les scripts CLI comme points d'entrée supplémentaires et distingue les utilisations applicatives des utilisations de maintenance.
- Recense les modules sans chemin d'accès statique, scripts non déclarés dans `package.json` ou GitHub Actions, imports relatifs non résolus et imports dynamiques non littéraux.
- **Ne supprime rien et ne modifie aucun fichier.** Les résultats devront être recoupés avec le code de production, les tests et les pratiques opérationnelles.

## Constats techniques à traiter dans des PR distinctes

1. **Dépendances `latest` :** `next`, `@supabase/ssr` et `@supabase/supabase-js` sont laissés en `latest` dans `package.json`. Le lockfile résout actuellement respectivement `16.3.6`, `0.12.7` et `2.117.2`. Fixer les versions de manière cohérente avec le lockfile après tests.
2. **Écart de version ESLint :** `next` est résolu en `16.3.6` mais `eslint-config-next` en `15.3.1`. Évaluer la montée du paquet de lint dans un commit séparé, avec lockfile régénéré et `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build` validés.
3. **Scripts de tests :** plusieurs scripts de test ne figurent ni dans les commandes npm ni dans les workflows connus. Ce n'est pas une raison suffisante pour les supprimer : certains sont exécutés indirectement ou manuellement.
4. **Composants V1/V2 :** vérifier les wrappers de compatibilité, les imports dynamiques et la conservation des redirections `/protected` → `/jeu` avant toute fusion ou suppression.
5. **Images :** les visuels du cerveau et leurs calques servent au rendu courant. Toute optimisation WebP/PNG nécessite une mesure de qualité et un test de rendu avant/après.

## Barrières de validation

- Vérifier la liste des candidats en **revue humaine**, confirmer l'absence d'usage dans les tests et dans les scripts opérationnels.
- Conserver tous les contenus approuvés et les 20 connaissances historiques nécessaires à la progression.
- Ne pas modifier le schéma, les migrations, l'authentification, les profils, les défis, les duels ou les historiques joueurs.
- Exécuter les contrôles npm/TypeScript et les tests ciblés sur une prévisualisation Vercel avant de proposer toute suppression.
- Aucun merge en production de la PR de nettoyage du code sans validation explicite.

## État de l'exécution

- [x] Branche `chore/codebase-audit-v1` créée à partir de `main` après PR #60.
- [x] Audit en lecture seule et commande npm ajoutés.
- [x] Workflow CI de contrôle de l'auditeur créé (pas de mutation Supabase).
- [ ] Examiner les résultats du workflow pour sélectionner des candidats concrets.
- [ ] Isoler les corrections de dépendances et les suppressions dans des changements révisables.
- [ ] Exécuter une recette applicative avant fusion.
