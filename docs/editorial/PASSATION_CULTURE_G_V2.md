# Passation Eurésia — Refonte éditoriale Culture G V2

> **Photographie initiale archivée.** La reprise suivante a terminé les sept domaines : **300/300 fiches et 900/900 questions couvertes côté Git**. Lire d’abord [le bilan final](CULTURE_G_V2_FINAL_REVIEW.md) et [le suivi actuel](CULTURE_G_V2_PROGRESS.md). La mission et les interdictions de publication décrites ci-dessous sont historiques : les dernières instructions utilisateur autorisent Supabase/Vercel sous conditions. La publication reste bloquée par 92 conflits de notation avec la base active, les parties en cours, la restauration PostgreSQL non testée, la revue humaine absente et l’accès Vercel indisponible. Aucun changement de production n’a été exécuté.

Document préparé le **12 octobre 2026** pour reprendre le travail dans une nouvelle conversation ChatGPT/Codex.

## 1. Projet et objectif

Eurésia est un jeu de culture générale. Son catalogue contient **300 fiches de connaissances et 900 questions jouables**, réparties entre sept domaines.

La refonte éditoriale vise des questions naturelles, accessibles, intéressantes et scientifiquement ou historiquement exactes. Les corrections doivent donner clairement la réponse, puis une courte explication qui donne envie d’apprendre.

La réécriture se déroule dans Git. Les contenus actifs dans Supabase ne sont pas synchronisés par cette campagne.

## 2. Branche, PR et état vérifié

- Dépôt : https://github.com/titiduris-boop/euresia
- Branche de travail : `content/culture-g-editorial-v2`.
- PR : https://github.com/titiduris-boop/euresia/pull/64 — ouverte, **Draft** lors de la dernière vérification.
- Dernier commit enregistré et poussé avant cette passation : **`fb701fa40bd5bb290db2ae7668e3ab964fc10a17`**.
- Dernier commit modifiant le contenu éditorial : **`02c0a083ec16d2b047424a59062db44225c813ff`**.
- Le commit `fb701fa` actualise uniquement le suivi d’avancement.
- La branche locale a été synchronisée avec la branche distante par avance rapide. Le répertoire était propre avant la création de ce fichier de passation.
- Le titre de la PR affichait encore « 381/900 » lors de la vérification : ce compteur est obsolète.

**Au début de la nouvelle conversation, vérifier Git et la branche distante.** D’autres contributeurs ou conversations peuvent avoir ajouté des commits depuis cette photographie. Ne pas réinitialiser le dépôt ni écraser leurs travaux.

## 3. Avancement actuel

| Domaine | Fiches reprises | Total | Questions couvertes | Fiches restantes |
| --- | ---: | ---: | ---: | ---: |
| Sport | 39 | 39 | 117 | 0 |
| Économie | 42 | 42 | 126 | 0 |
| Histoire | 45 | 45 | 135 | 0 |
| Sciences | 46 | 46 | 138 | 0 |
| Arts & Culture | 44 | 44 | 132 | 0 |
| Géographie | 16 | 42 | 48 | 26 |
| Politique & Institutions | 0 | 42 | 0 | 42 |
| **TOTAL** | **232** | **300** | **696** | **68** |

Il reste **204 questions** dans les fiches non encore reprises intégralement : **78 en Géographie**, puis **126 en Politique & Institutions**.

Ces chiffres mesurent la couverture des fiches reprises. Ils ne constituent pas une approbation humaine, ni un comptage de changements littéraux de chaque énoncé. En Arts, les 132 corrections ont changé, mais 129 énoncés seulement : trois énoncés ont été conservés dans deux fiches.

### Avancement ajouté par l’autre conversation

Après notre dernier lot Sciences (`46482b8`), neuf commits distants ont été récupérés :

| Commit | Apport |
| --- | --- |
| `ce3d338` | Réconciliation de 32 fiches avec les corrections et sources Mathis |
| `de406c3` | Premier lot de huit fiches Arts, notamment Angkor |
| `3d3916a` | Huit fiches littérature, cinéma et musique |
| `2904717` | Huit fiches arts et littérature du monde |
| `b773b21` | Huit fiches histoire des arts, dont SXSW |
| `f8b0511` | Quatre fiches cinéma, théâtre et patrimoine |
| `d7ae76c` | Huit fiches Arts protégées ; achèvement des 44 fiches |
| `ba70995` | Premier lot de huit fiches Géographie |
| `02c0a08` | Deuxième lot de huit fiches Géographie |

Une réconciliation de sources ou de corrections Mathis ne vaut pas automatiquement reprise V2 complète.

## 4. Documents à lire avant toute modification

1. `docs/editorial/CULTURE_G_V2_CHARTE.md` — ligne éditoriale et règles.
2. `docs/editorial/CULTURE_G_V2_PROGRESS.md` — suivi actualisé.
3. `docs/editorial/CULTURE_G_V2_INVENTAIRE_900.md` — inventaire initial ; ses formulations sont une photographie ancienne.
4. `docs/editorial/CULTURE_G_V2_HISTORY_REVIEW.md` — sources, limites et méthode Histoire.
5. `docs/editorial/CULTURE_G_V2_SCIENCE_REVIEW.md` — sources, nuances scientifiques et limites du correcteur.
6. `scripts/test-content-model-v2.mts` — protections historiques et intégration des tests.
7. `scripts/test-history-editorial-v2.mts` et `scripts/test-science-editorial-v2.mts`.
8. Les manifestes historiques listés ci-dessous.

Le fichier ouvert dans l’IDE était `docs/editorial/QUESTIONS_CLAIRES_SYNC_MANIFEST_V1.json`. Il appartient à une campagne antérieure : **sa présence n’autorise aucune synchronisation** et il ne doit pas être supposé représenter les réécritures V2 actuelles.

## 5. Contraintes impératives

- Travailler uniquement sur `content/culture-g-editorial-v2` et pousser uniquement cette branche.
- Ne pas fusionner la PR #64 ni publier en production.
- Ne pas écrire dans Supabase, ni exécuter de synchronisation réelle ou de migration.
- Ne pas modifier les données joueurs, les scores, les tentatives passées, les ratings ou les instantanés historiques.
- Ne pas modifier les fonctionnalités du jeu ou le moteur de notation.
- Préserver les slugs, identifiants, types d’interactions, niveaux et réponses correctes.
- Si une erreur factuelle exige réellement de changer une réponse correcte, **s’arrêter et signaler le problème avant de modifier la notation**.
- Conserver les contributions des autres personnes, notamment les corrections Mathis déjà intégrées.
- Ne pas désactiver les tests ou assouplir les protections pour obtenir un résultat vert.

## 6. Méthode éditoriale

Pour chaque fiche, revoir toutes les interactions, leurs options, solutions privées, variantes et corrections.

- Français naturel, précis, agréable ; éviter le ton d’examen et les définitions obscures.
- Situations concrètes, découvertes, lieux, personnages et phénomènes utiles à la culture générale.
- Formats complémentaires ; éviter de tester trois fois exactement le même fait.
- QCM : quatre propositions plausibles, une seule correcte.
- Vrai/faux : assertion sans ambiguïté, correction cohérente avec `correct`.
- Réponse courte : cible suffisamment précise ; variantes réellement équivalentes ; nombres sans unité admis si la question le permet.
- Bonne réponse au début de la correction, puis une ou deux phrases pédagogiques.
- Vérifier les faits avec des sources fiables ; signaler les incertitudes et les divergences.
- Travailler par **lots de cinq à huit fiches**, valider après chaque lot et créer des commits distincts.

Respecter la structure réellement présente. Galilée en Sciences et SXSW en Arts comportent deux QCM : ne pas convertir une interaction pour imposer un trio standard.

## 7. Prochaine mission : terminer la Géographie

### Seize fiches déjà reprises, à préserver

Dans `content/nodes/geographie/` :

```text
agriculture-intensive-agroecologie.json
bassin-versant-exutoire-commun.json
circulation-thermohaline-oceanique.json
climat-meteo-difference.json
conteneurisation-commerce-mondial.json
courants-marins-thermohaline.json
desertification-causes-consequences.json
dorsale-medio-atlantique-divergence-plaques.json
effet-coriolis-hemispheres.json
el-nino-couplage-ocean-atmosphere.json
energie-renouvelable-mix-energetique.json
fleuves-transfrontaliers-enjeux.json
forets-deforestation-fragmentation.json
frontieres-etats-trace-fonctions.json
inegalites-territoriales-acces-services.json
latitude-longitude-coordonnees.json
```

### Vingt-six fiches restantes

```text
ceinture-feu-pacifique.json
equateur-hemispheres-terre.json
formation-himalaya-collision-plaques.json
littoral-erosion-submersion.json
meridien-greenwich-longitude-zero.json
metropolisation-fonctions-commandement.json
migration-solde-migratoire.json
mondialisation-flux-reseaux.json
mousson-renversement-saisonnier-vents.json
nil-mer-mediterranee.json
pacifique-plus-grand-bassin-oceanique.json
pib-par-habitant-limites.json
plaques-tectoniques-frontieres.json
projection-mercator-distortions.json
relief-erosion-sedimentation.json
ressources-minieres-enjeux-geopolitiques.json
ressources-renouvelables-non-renouvelables.json
risques-naturels-vulnerabilite.json
sahel-zone-transition-climatique.json
seismes-magnitude-intensite.json
tourisme-masse-impacts-territoires.json
transition-demographique.json
urbanisation-etalement-urbain.json
urbanisation-geographie-humaine.json
volcans-types-eruptions.json
zones-economiques-exclusives.json
```

Mercator et risques naturels ont déjà reçu des corrections Mathis ; les préserver pendant leur reprise complète.

**Objectif après ce domaine : 42/42 fiches Géographie, 258/300 fiches au total et 774/900 questions couvertes.** Ajouter un rapport Géographie avec sources et un test dédié de variantes, intégré au catalogue, sur le modèle Histoire/Sciences.

### Huit fiches Géographie protégées

```text
ceinture-feu-pacifique.json
equateur-hemispheres-terre.json
formation-himalaya-collision-plaques.json
meridien-greenwich-longitude-zero.json
mousson-renversement-saisonnier-vents.json
nil-mer-mediterranee.json
sahel-zone-transition-climatique.json
transition-demographique.json
```

Créer un manifeste complet avant/après pour ces huit fiches avant d’appliquer leurs modifications. Adapter les tests en conservant leurs comparaisons strictes et sondes de mutation. Vérifier le nombre exact de fiches protégées dans Git, plutôt que le déduire de leur ancienneté.

## 8. Protections historiques existantes

Le catalogue conserve **50 fiches historiques** comparées au commit de référence :

```text
8f5f5517a2a5cf9824e76284fcd8abfa9f62525f
```

Manifestes à conserver et examiner :

```text
docs/editorial/QUESTIONS_CLAIRES_HISTORICAL_PROMPTS_V1.json
docs/editorial/CULTURE_G_V2_HISTORICAL_SPORT_ALLOWLIST.json
docs/editorial/CULTURE_G_V2_HISTORICAL_ECONOMY_ALLOWLIST.json
docs/editorial/CULTURE_G_V2_HISTORICAL_HISTORY_ALLOWLIST.json
docs/editorial/CULTURE_G_V2_HISTORICAL_SCIENCE_ALLOWLIST.json
docs/editorial/CULTURE_G_V2_HISTORICAL_ARTS_ALLOWLIST.json
```

Les manifestes V2 stockent les interactions complètes avant/après. Leur état initial doit correspondre au commit annoncé et à l’état historiquement gelé après les retouches V1 autorisées. Les autres champs des fiches historiques restent protégés.

La fiche Sciences `catalyseur-voie-reactionnelle-alternative` est déjà terminée et protégée intégralement par le test de reprise Sciences.

## 9. Après la Géographie : Institutions

Reprendre les **42 fiches Politique & Institutions**, soit 126 questions. Dix fiches ont été enrichies lors de la réconciliation Mathis `ce3d338` ; ces contributions doivent être conservées :

```text
administration-prefet-maire.json
chef-etat-chef-gouvernement.json
collectivites-territoriales-competences.json
conseil-municipal-affaires-commune.json
constitution-suprematie-normes.json
corruption-transparence-integrite-publique.json
decentralisation-deconcentration.json
democratie-representative-principes.json
droit-international-traite-coutume.json
etat-de-droit-principes.json
```

Branches de revue Mathis repérées lors de la dernière vérification :

```text
origin/content/mathis-300-arts-evidence-batch-20261010
origin/content/mathis-300-geographie-evidence-batch-20261010
origin/content/mathis-300-institutions-depth-review-20261010
```

Leur comparaison reste nécessaire pour vérifier que les apports utiles ont tous été réconciliés. Ne pas appliquer automatiquement leurs modifications sans examiner leur cohérence avec la V2.

## 10. Tests et état de validation

Sur le dernier commit éditorial `02c0a08`, les contrôles locaux suivants ont été relancés avec succès :

```powershell
node scripts/test-content-model-v2.mts
node scripts/test-content-quality-v2.mts
node scripts/audit-content-quality-v2.mjs --check
```

Résultats : **300 fiches valides, zéro erreur bloquante, 29 avertissements et 713 informations**. Les **157 cas Histoire** et **204 cas Sciences** continuent de passer. Les protections historiques, dont celles des Arts, restent actives.

La CI GitHub **Content Mathis 300 validation** était réussie sur `02c0a08`. Cela ne constitue pas une validation humaine de tous les faits ou du style.

### Vérifications après chaque lot

```powershell
node scripts/validate-all-content.mjs
node scripts/test-content-model-v2.mts
node scripts/test-content-quality-v2.mts
node scripts/audit-content-quality-v2.mjs --check
git diff --check
```

Vérifier le code de sortie de **chaque commande** : dans PowerShell, une commande suivante réussie ne doit pas masquer un échec précédent.

### Vérifications complémentaires en fin de domaine

```powershell
npm run lint
npx tsc --noEmit
node scripts/validate-import-plan-mathis-300.mjs
node scripts/test-alpha-content-hardening-v1.mts
node scripts/test-short-answer-grading-v1-6.mts
node scripts/test-diagnostic-seven-v1.mts
node scripts/test-diagnostic-equivalence-v1-6.mts
node scripts/test-diagnostic-two-stage-v1-6.mts
node scripts/test-diagnostic-profile-v1-6.mts
node scripts/test-learning-cards-v1.mts
node scripts/test-learning-cards-v2.mts
node scripts/test-mission-gameplay-v2.mts
node scripts/test-duels-v1.mts
node scripts/test-daily-challenge-v1.mts
node --experimental-vm-modules --test scripts/test-mission-targeted-sync-v1.mjs
```

Le plan d’import est **hors ligne** et la synchronisation ciblée ci-dessus est **simulée**. Ne pas substituer une commande d’import ou de synchronisation réelle.

Ces vérifications complémentaires étaient réussies à la fin de la reprise Sciences. Ne pas les présenter comme toutes relancées après les nouveaux lots Arts/Géographie : pour cette reprise, seules les trois vérifications de contenu ci-dessus ont été exécutées localement, en complément de la CI.

### PostgreSQL

Docker était absent ou indisponible dans l’environnement local :

- `scripts/test-diagnostic-postgres-v1-6.mjs` annonce `SKIP`.
- `scripts/test-duels-postgres-v1.mjs` échoue sur `Local Docker required`, avant toute connexion.

Les tests SQL restent à exécuter dans un environnement disposant de Docker. Ne pas les désactiver et ne pas utiliser une base distante de joueurs comme remplacement.

## 11. Limites et travaux restant à valider

- Revue humaine du style, des faits, des distracteurs, des niveaux et des réponses acceptées sur l’ensemble de la V2.
- Les statuts `editorial_review.approved` sont hérités : ils ne constituent pas un nouvel accord humain.
- Les rapports Histoire et Sciences existent. Les rapports factuels Arts et Géographie restent à compléter, ainsi que leurs tests dédiés de variantes.
- Vérifier les trois énoncés Arts conservés : réponse courte de Dostoïevski, question de date et vrai/faux de La Nuit étoilée.
- Vérifier les avertissements du catalogue, notamment les recouvrements entre fiches.
- Le correcteur traite les unités, nombres, formules et noms de manière prudente ; ne pas supposer qu’il normalise uniformément casse, accents, tirets et symboles. Lire le rapport Sciences pour les cas `pH`, `Joule` et `m`/`M`.
- Certaines sources refusent l’ouverture automatisée : signaler les limites d’accès, vérifier auprès d’une autre source fiable et ne pas inventer de validation.
- Après les sept domaines : revue transversale des diagnostics initiaux et approfondis (10 et 30 questions), doublons, variantes, corrections et expérience de jeu.
- Toute fusion, publication ou synchronisation nécessitera une autorisation distincte.

## 12. Message prêt à utiliser dans la nouvelle conversation

> Reprends la refonte éditoriale d’Eurésia à partir de ce fichier de passation. Vérifie d’abord l’état réel du dépôt et les nouveaux commits distants sur `content/culture-g-editorial-v2`, PR #64. Le dernier état connu est `fb701fa40bd5bb290db2ae7668e3ab964fc10a17`, avec 232/300 fiches reprises et 696/900 questions couvertes. Termine les 26 fiches Géographie restantes par petits lots, en préservant les 16 déjà reprises et les apports Mathis. Lis la charte, le suivi, les rapports et les tests avant toute modification. Crée un manifeste avant/après pour les huit fiches Géographie protégées et conserve les contrôles d’intégrité. Préserve les identifiants, types, niveaux et bonnes réponses ; signale toute erreur exigeant un changement de réponse correcte. Vérifie les faits, les variantes et les tests, puis actualise le suivi et rédige une revue Géographie. Aucune écriture Supabase, modification des scores, fusion de PR ou publication. Crée les commits nécessaires et pousse uniquement sur la branche éditoriale. L’objectif après la Géographie est 42/42 dans ce domaine et 774/900 questions couvertes au total, sous réserve de vérification de l’état initial.
