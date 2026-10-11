# Eurésia — Audit de nettoyage du dépôt Git

**Date :** 11 octobre 2026  
**État analysé :** `main` au commit `2908db8b0749a06c19f4ee597553ea812304d7ed` (PR #59, en production)  
**Statut :** audit et planification uniquement. Aucune suppression, migration ou modification applicative autorisée par ce document.

## 1. Méthode et limites

- Lecture de l'arborescence Git complète (`git/trees/main?recursive=1`), non tronquée : 966 entrées dont 833 fichiers.
- Analyse des 66 références de branches et des 59 PR du dépôt, avec comparaison des SHA entre les références et les têtes des PR fusionnées.
- Lecture ciblée des manifests, workflows, composants visuels, scripts de validation, rapports et documents éditoriaux.
- L'état réel du site en production a été confirmé par le porteur du projet avant l'audit.
- **Limites** : aucun clone local exploitable, analyse exhaustive des imports non effectuée, pas d'exécution locale des tests et aucun audit de contenu des archives ZIP binaires. Ne pas qualifier un fichier d'inutilisé sur sa seule ancienneté.

## 2. Inventaire

| Périmètre | Résultat |
| --- | ---: |
| Branches distantes | 66 |
| PR fusionnées dont la branche existe encore | 59 |
| Arborescence Git | 966 entrées / 833 fichiers |
| Taille des blobs dans la version courante | 27 026 091 octets, ~25,8 Mio (hors historique Git) |
| `public/brand/` | 54 fichiers / ~17,6 Mio |
| `scripts/` | 135 fichiers / ~1,94 Mio |
| `docs/` | 43 fichiers / ~1,84 Mio |
| `content/` | 304 fichiers / ~1,38 Mio |
| `reports/` | 20 fichiers / ~1,31 Mio |
| Fiches dans `content/nodes/` | 300 JSON |
| Migrations dans `supabase/migrations/` | 38 SQL |
| Workflows GitHub | 5 |

**Attention** : la taille déclarée par GitHub pour le dépôt (~36,6 Mo) et le volume des fichiers de `main` n'ont pas le même périmètre. Supprimer une branche ou un fichier ne supprime pas ses anciens commits, et ne garantit aucune baisse mesurable de l'historique Git.

## 3. Branches : classement recommandé

### A — Candidates à la suppression, après validation

- **59 branches de PR fusionnées** : leur SHA de branche actuel est strictement identique au `head_sha` de leur PR déjà fusionnée. Aucune n'a été modifiée depuis sa fusion ; les PR et commits restent consultables dans GitHub.
- `fix/knowledge-show-all-trainable-v1` : aucun commit en avance sur `main` (`ahead=0`, `behind=73`) et aucune PR associée trouvée. Confirmer simplement qu'aucun usage externe n'en dépend avant suppression.
- La configuration du dépôt indique `delete_branch_on_merge=false` : activer ensuite la suppression automatique des branches après fusion.
- Attention à d'éventuelles URLs de previews Vercel ou comptes de travail faisant encore référence à d'anciennes branches.

### B — À conserver / réconcilier, non fusionnées

| Branche | Écart observé par rapport à `main` | Décision |
| --- | --- | --- |
| `chore/catalog-supabase-alignment-v1` | 1 commit, ajout d'un audit de rapprochement du catalogue | Conserver et lire le rapport |
| `content/knowledge-batch-001` | 3 commits, 3 connaissances d'architecture | Faire statuer l'équipe éditoriale sur les 3 fiches |
| `content/mathis-300-arts-evidence-batch-20261010` | 3 commits, revue/modification de 14 fichiers | Conserver pour revue avec Mathis |
| `content/mathis-300-geographie-evidence-batch-20261010` | 1 commit, revue/modification de 11 fichiers | Conserver pour revue avec Mathis |
| `content/mathis-300-institutions-depth-review-20261010` | 1 commit, revue/modification de 11 fichiers | Conserver pour revue avec Mathis |

Le comptage de commits en avance n'établit pas, à lui seul, que les modifications sont inédites dans le contenu final (en particulier après des fusions par squash). La comparaison de contenu et la décision éditoriale sont nécessaires.

## 4. Fichiers et dossiers : triage

### A — Bons candidats au rangement / archivage (NON supprimés)

1. Les deux ZIP historiques à la racine : `Euresia_progression_195_connaissances.zip` (~318 Kio) et `euresia_nodes.zip` (~7 Kio). Vérifier leur fonction de sauvegarde/source avant de les retirer de la racine ou de les externaliser.
2. `reports/learning-v3-labels/` : 17 fichiers, dont 16 captures PNG et `checks.json`. Les 8 paires `editorial` / `persisted` ont des blobs Git exactement identiques, ce qui suggère un doublon volontaire de sortie de recette. Archiver seulement après vérification de leur usage comme preuves de QA.
3. `reports/editorial-review-report.md` : fait référence à **50** fiches (état historique), alors que `main` en possède maintenant 300. Déplacer dans des archives datées ou régénérer avant de le présenter comme rapport courant.
4. `content/catalog-scale-plan-v2.json` : instantané d'octobre au stade **60** fiches ; ne correspond plus à l'état présent. À ranger avec le suivi historique, si aucun script actif n'en dépend.
5. `docs/editorial/QUESTIONS_CLAIRES_LOT_01.html`, `LOT_02.html` et `QUESTIONS_CLAIRES_RESTANTES_230.html` : exports HTML éditoriaux (~421 Kio cumulés). Garder les sources et vérifier si les exports sont encore nécessaires.
6. `scripts/audits/mathis-195-v1.json` (~848 Kio) et `docs/editorial/QUESTIONS_CLAIRES_SYNC_MANIFEST_V1.json` (~668 Kio) : volumineux mais potentiellement nécessaires à la traçabilité et à la reproductibilité ; **conserver jusqu'à validation éditoriale**.

### B — À conserver explicitement

- **Les 300 JSON** sous `content/nodes/` et `content/trainable-knowledge-catalog-v1.json` : sources du catalogue et synchronisation contrôlée avec les données jouables.
- **Les 38 migrations** `supabase/migrations/*.sql`, la configuration Supabase et les tests SQL associés. Ne jamais réécrire une migration déjà appliquée ni effacer des données joueurs au titre du nettoyage.
- Les scripts d'import/synchronisation du contenu et des missions, même s'ils ne sont pas appelés par un script npm : ce sont des outils opérationnels distincts ; vérifier leur mode de fonctionnement et ne jamais lancer `--sync` dans cet audit.
- Les anciennes routes physiques `app/protected/**` et les alias de `next.config.ts` : les nouvelles URL `/jeu/...` s'appuient toujours sur les réécritures Next.js et les redirections des favoris historiques.
- Les huit images principales `public/brand/brain/brain-*.webp` et les huit fichiers de couches `public/brand/brain/layers/*` : **tous les deux ensembles sont utilisés** (mapping dans `lib/brand/brain-assets-v1.ts` et calques dynamiques dans `components/brain/brain-visual-v2.tsx`).
- Les badges, récompenses, logos, pictogrammes, scripts de tests de progression, de duels, de défis, d'authentification et de sécurité.
- La page `app/dev/design-system/` est explicitement indisponible en production via `notFound()` ; peut rester comme outil local tant que son intérêt est confirmé.

### C — À vérifier avec une analyse statique complète

- `scripts/` contient 135 fichiers, dont 89 scripts `test-*.mjs/mts` et 56 commandes dans `package.json` au total (commandes de lancement et de validation comprises).
- Parmi les 89 scripts de test, 54 sont cités directement dans le package ou les workflows, 8 autres via les wrappers connus `test-*-all-v1.mjs`, et 27 ne sont pas cités dans ces points d'entrée. **Cela ne signifie pas qu'ils soient morts** : certains sont importés par d'autres scripts/tests ou invoqués manuellement.
- Les composants V1/V2 et les fonctions de compatibilité (`BrainVisualV1` notamment) : n'enlever que si un graphe d'import complet ne révèle plus d'utilisateur.
- Deux layouts sont identiques à l'octet : `app/express/layout.tsx` et `app/play/layout.tsx`. Mutualisation éventuelle, sans intérêt prioritaire et sans changement fonctionnel.

## 5. Dette technique et documentation

1. **Compatibilité des dépendances :** dans `package-lock.json`, `next` est résolu en `16.3.6` mais `eslint-config-next` est en `15.3.1`. Aligner les majors et tester. Les commandes de lint passées au moment de la PR #59 ne prouvent pas la compatibilité future.
2. `next`, `@supabase/ssr` et `@supabase/supabase-js` sont déclarés `latest` dans `package.json`. `npm ci` utilise le lockfile, mais une future résolution des dépendances peut modifier les versions. Épingler des plages/versions réfléchies en conservant le lockfile cohérent.
3. `README.md` documente surtout les fondations V1 et ne reflète pas la vitrine, les 300 connaissances, les URL `/jeu`, les classements ni la procédure récente de publication.
4. Certaines pièces de `docs/content/` décrivent une phase intermédiaire de 195 fiches `pending`, alors que la publication a été finalisée ensuite. Rendre explicite leur statut historique ; ne pas supprimer les décisions et preuves éditoriales.
5. Les 5 workflows GitHub filtrent les changements selon leurs chemins ; il n'existe pas dans l'inventaire de contrôle central qui exécute toute la matrice sur chaque PR. À discuter selon le coût des minutes CI.
6. `public/brand/` représente ~17,6 Mio du checkout. Les modèles de cerveau (~1,3–1,4 Mio chacun) et récompenses PNG (>1 Mio) offrent un potentiel d'optimisation, **sans supprimer ni modifier les visuels avant comparaison de rendu**. L'existence d'assets volumineux ne signifie pas que tous sont téléchargés ensemble par le navigateur.
7. La checklist `docs/release/PUBLIC_LANDING_LEGAL_V1_CHECKLIST.md` décrit encore des formalités juridiques non réalisées. La conserver en tant que dette conformité distincte, sans prétendre qu'une suppression de fichiers règle ces obligations.

## 6. Plan d'exécution proposé — par lots indépendants

### Lot 1 — Hygiène Git (faible risque)

- Valider la liste des 59 branches de PR fusionnées à supprimer et le cas `fix/knowledge-show-all-trainable-v1`.
- Préserver les cinq autres branches contenant du travail éditorial ou de rapprochement.
- Supprimer les anciennes branches à distance uniquement après validation ; activer ensuite `delete_branch_on_merge` dans GitHub.
- **Ne pas** réécrire l'historique, ne pas force-push `main` et ne pas toucher à la production.

### Lot 2 — Documents et artefacts

- Actualiser le README puis classer les documents en `actifs`, `historique`, `preuves/QA`.
- Archiver les ZIP/exports/rapports historiques après contrôle des références et accord des auteurs ; éviter de conserver des copies de captures identiques dans la partie active.
- Maintenir la traçabilité éditoriale et RGPD.

### Lot 3 — Dépendances, imports et tests (risque moyen)

- Exécuter localement une analyse des imports, des fichiers orphelins et des dépendances (non disponible depuis le connecteur seul).
- Proposer une PR spécifique et minimale pour l'alignement Next.js/ESLint et le versionnement des dépendances ; ne pas grouper avec les suppressions massives.
- Conserver les tests critiques, regrouper les commandes et analyser les tests non cités seulement après avoir suivi leurs imports et appels indirects.
- Vérifier `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build` et les suites Node/PostgreSQL pertinentes sur la branche du lot.
- Refaire une recette de la vitrine, de l'authentification, des redirections `/jeu`, des missions, de la progression, des amis/duels et du défi quotidien sur la preview.

## 7. Garde-fous

- **Aucun changement direct de `main`, ni déploiement en production depuis cet audit**.
- Aucune suppression de compte, migration ou synchronisation d'écriture Supabase.
- La suppression des branches historiques ne supprime pas leurs commits, mais peut rendre certains liens de preview moins faciles à retrouver.
- La suppression d'un fichier versionné ne nettoie pas l'historique des blobs : ne pas lancer `git filter-repo` / `git push --force` sans procédure séparée.
- Toute suppression de code, d'asset ou de script passe par une PR dédiée et une validation avec comparatif de tests avant/après.

**Décision reçue :** les lots 1 et 2 ont été approuvés le 11 octobre 2026. Le présent document ne certifie ni l'absence de secrets dans tous les blobs historiques, ni l'absence de dépendances cachées dans tous les scripts.

## 8. Exécution du lot 1 et du rangement documentaire (PR #60)

- [x] Références Git vérifiées et manifest des **59 branches de PR fusionnées** créé dans `docs/maintenance/branch-prune-2026-10-11.tsv`, avec SHA et numéro de PR.
- [x] Procédure de purge à deux phases (simulation puis suppression contrôlée) documentée dans `docs/maintenance/BRANCH_PRUNE_RUNBOOK_2026-10-11.md`.
- [x] **59 branches distantes supprimées** depuis Git Bash / GitHub CLI le 11 octobre 2026, après simulation réussie et validation des 59 références Git et PR fusionnées. GitHub a confirmé 8 branches restantes (sur 67 avant purge). Aucun force-push ni réécriture d'historique.
- [ ] Paramètre GitHub `delete_branch_on_merge` à activer via Settings (il reste `false` dans l'état examiné).
- [x] Les cinq branches ayant du travail non intégré ont été exclues du manifest, tout comme `main`, la branche de nettoyage et `fix/knowledge-show-all-trainable-v1` (validation distincte).
- [x] Les deux ZIP historiques de la racine et deux instantanés de rapport/plan devenus obsolètes ont été déplacés dans `docs/archive/2026-10/` en conservant strictement leurs blobs Git ; aucune donnée source n'est effacée.
- [x] README révisé pour refléter le produit en production, ses nouvelles URLs, les tests et les précautions Supabase.
- [x] Liens connus vers les archives mis à jour et checkpoints éditoriaux explicitement identifiés comme historiques.
- [x] La prévisualisation Vercel du commit documentaire `af210503` a été validée `READY` ; nouvelles validations à contrôler sur la version finale de la PR #60. Aucune PR de maintenance n'est fusionnée automatiquement.
- [x] Le script ponctuel `prune-branches.sh` a été utilisé puis retiré de la version à fusionner, afin de ne pas conserver un outil de purge obsolète à la racine. La procédure de travail et la liste des SHA restent dans `docs/maintenance/`.
- [ ] Vérification finale de la PR et feu vert pour sa fusion dans `main`.

