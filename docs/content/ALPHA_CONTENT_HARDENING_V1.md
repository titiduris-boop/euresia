# STEP 24F — Alpha Content Hardening V1

Checkpoint local sur `feat/alpha-content-hardening-v1-24f`, base
`1909d5bbb5d3e59c091ae278636dda383ae6f8cc` (origin/main après fetch).
Working tree propre avant intervention. Inspection des quatre contrats V2,
validateurs, catalogue, gates, Factory, sync, tests, MissionRunner, Learning Card,
Session Planner et consommateurs de `estimated_duration_seconds`.
Catalogue conservé : **60 Nodes, 50 approved, 10 pending, 180 interactions, 61 sources**.
Aucune dépendance ajoutée, aucun moteur frozen modifié.

## Warnings : classification exhaustive des 28 findings initiaux

Le correcteur `app/api/attempts/route.ts::normalizeAnswer` applique trim, minuscules,
NFD, suppression des accents et compression des espaces. Il **conserve** apostrophes,
traits d’union, virgules, points et articles. La normalisation éditoriale supprimait
la ponctuation : elle produisait donc des faux positifs.

La première réponse de chaque classe runtime est conservée. Seules 30 entrées
inutiles sont retirées de 19 Nodes. Aucun prompt, fait, correction, source, statut
ou réponse réellement différente ne change. Les tests comparent les 50 originales
au commit de référence en autorisant uniquement cette transformation exacte.
Un test de parité lit le normaliseur réel du correcteur et vérifie accents,
casse, espaces et ponctuation. Le moteur n’est pas modifié.

17 findings A seulement, 9 B seulement, 2 mixtes A+B. Les 11 Nodes avec variantes
linguistiques restent explicites dans l’audit sous INFO `ACCEPTED_LINGUISTIC_VARIANTS`.
Résultat : **0 ERROR, 0 WARNING, 11 INFO de variantes utiles** ; aucun warning inexpliqué.
Ce zéro découle de la classification, sans suppression de tolérance utilisateur.
Les autres formulations, noms abrégés, articles et nombres écrits en lettres
restent inchangés, même lorsqu’ils ne déclenchaient pas de warning.

Dans le tableau : A = doublon technique retiré ; B = variante de ponctuation utile
conservée. Les couples A sont « variante retirée → première forme conservée ».
Les couples B restent tous deux acceptés ; aucune équivalence runtime n’est supposée.

| Node / interaction | Classe | A : variantes retirées → conservées | B : couples conservés |
| --- | --- | --- | --- |
| `cubisme-picasso-braque` / `cubisme-braque-short` | A | "georges braque" → "Georges Braque" | — |
| `impressionnisme-lumiere-instant` / `impressionnisme-mouvement-short` | B | — | ["l'impressionnisme", "l impressionnisme"] |
| `neuvieme-symphonie-beethoven` / `beethoven9-poete-short` | A | "friedrich schiller" → "Friedrich Schiller" | — |
| `odyssee-homere` / `odyssee-auteur-short` | A | "homere" → "homère" ; "a homere" → "à homère" | — |
| `origines-jazz-nouvelle-orleans` / `jazz-siecle-short` | A | "20ème siècle" → "20eme siècle" | — |
| `perspective-lineaire-renaissance` / `perspective-brunelleschi-short` | A | "filippo brunelleschi" → "Filippo Brunelleschi" | — |
| `premieres-projections-lumiere-1895` / `lumiere-appareil-short` | A | "cinematographe" → "Cinématographe" ; "le cinematographe" → "le Cinématographe" | — |
| `inflation-pouvoir-achat` / `inflation-concept-short` | B | — | ["pouvoir d'achat", "pouvoir d achat"] |
| `interets-composes` / `interets-composes-nom-short` | A | "interets composes" → "intérêts composés" ; "les interets composes" → "les intérêts composés" | — |
| `offre-demande-prix` / `offre-demande-vendeurs-short` | B | — | ["l'offre", "l offre"] |
| `pib-mesure-production` / `pib-sigle-short` | A | "Produit intérieur brut" → "produit intérieur brut" ; "produit interieur brut" → "produit intérieur brut" | — |
| `equateur-hemispheres-terre` / `equateur-nom-short` | A+B | "equateur" → "équateur" | ["l'équateur", "l equateur"] |
| `formation-himalaya-collision-plaques` / `himalaya-continent-short` | B | — | ["l'inde", "l inde"] ; ["sous-continent indien", "sous continent indien"] |
| `meridien-greenwich-longitude-zero` / `greenwich-ville-short` | A | "greenwich" → "Greenwich" | — |
| `nil-mer-mediterranee` / `nil-pays-embouchure-short` | A+B | "egypte" → "égypte" | ["l'égypte", "l egypte"] |
| `conference-bandung-1955` / `bandung-pays-short` | B | — | ["vingt-neuf", "vingt neuf"] |
| `invention-imprimerie-gutenberg` / `gutenberg-ville-short` | A | "mayence" → "Mayence" | — |
| `controle-constitutionnalite-article-61` / `article61-institution-short` | A | "conseil constitutionnel" → "Conseil constitutionnel" | — |
| `gouvernement-politique-nation-article-20` / `article20-numero-short` | B | — | ["l'article 20", "l article 20"] |
| `motion-censure-assemblee-nationale` / `motion-censure-delai-short` | B | — | ["quarante-huit heures", "quarante huit heures"] |
| `premier-ministre-dirige-action-gouvernement` / `article21-numero-short` | B | — | ["l'article 21", "l article 21"] |
| `qpc-article-61-1` / `qpc-cours-filtre-short` | A | "Conseil d'Etat et Cour de cassation" → "Conseil d'État et Cour de cassation" ; "Cour de cassation et Conseil d'Etat" → "Cour de cassation et Conseil d'État" | — |
| `adn-structure-double-helice` / `adn-forme-short` | A | "double helice" → "double hélice" ; "la double helice" → "la double hélice" | — |
| `echelle-ph-logarithmique` / `ph-ion-short` | A | "hydrogene" → "hydrogène" | — |
| `selection-naturelle-variation-hereditaire` / `selection-naturelle-generations-short` | A | "generations" → "générations" ; "des generations" → "des générations" ; "au fil des generations" → "au fil des générations" | — |
| `troisieme-loi-newton-action-reaction` / `newton-loi-numero-short` | A | "troisieme loi" → "troisième loi" ; "la troisieme loi" → "la troisième loi" ; "troisieme loi de newton" → "troisième loi de newton" ; "3eme loi de newton" → "3ème loi de newton" | — |
| `maillot-jaune-tour-france` / `maillot-jaune-premier-porteur-short` | A | "eugene christophe" → "eugène christophe" | — |
| `marathon-distance-42195` / `marathon-km-short` | B | — | ["42,195", "42.195"] ; ["42,195 km", "42.195 km"] |

## Review humaine des 10 pending

`npm run review:pending-content` montre pour chaque pending identité, taxonomie,
difficulté, importance, core idea, points clés, explication, contexte, importance
pédagogique, mémo, misconception, connections, sources complètes, trois interactions
avec solutions et corrections, findings du Quality Gate.

`node scripts/review-pending-content-v1.mjs --json /tmp/pending-review.json`
exporte le même dossier privé de review, trié par slug, sans horodatage variable.
Ce rapport contient les solutions éditoriales : il est destiné au reviewer,
jamais au payload public du joueur. Aucun accès réseau/DB, aucune modification
éditoriale, aucun approval, aucun rapport tracked automatique. Une destination
sous `content/nodes` est refusée pour empêcher l’écrasement accidentel d’une Node.

Le reviewer doit vérifier le fait central auprès des sources, les nuances,
distracteurs, réponses courtes, corrections et utilité de la misconception.
L’approval reste une action humaine explicite ultérieure. Les 10 pending
restent exclues du loader approved et rejetées par le guard Factory.

## Learning Card : contrat responsive et accessibilité

Mobile : panneau 1 titre, À retenir, Points clés, Comprendre ; panneau 2 Comprendre,
Voir le contexte, Retour ; panneau 3 Contexte, Pourquoi c’est important,
À ne pas confondre / Mémo si présents, Continuer vers la compréhension, Retour.
Desktop : titre puis les sept sections dans ce même ordre pédagogique.

Inspection statique des contraintes à 320, 375, 400 px et desktop : `min-w-0`,
`break-words`, `overflow-wrap:anywhere`, CTA pleine largeur, hauteur automatique,
retour à la ligne, aucun tronquage ni largeur minimale fixe. Padding de carte
24 px de chaque côté : le contenu peut se replier même à 320 px. Les misconceptions
utilisent des paragraphes, sans flex imposant une largeur. Les URLs des sources
sont absentes de l’allowlist publique, donc jamais affichées au joueur.

Problème identifié : Retour utilisait la hauteur système de 36 px, CTA 40 px.
Modification limitée au composant Learning Card : tous les boutons passent à
une cible minimum de **44 px** (`min-h-11`). Aucun changement du design system.

H1 pour le titre, H2 pour les sections, sections nommées, boutons natifs type=button
pour clavier, focus après navigation sur le titre ou la première section visible,
tabIndex=-1 seulement pour le focus programmatique ; rendu échappé par React,
aucun dangerouslySetInnerHTML. Les tests couvrent les trois panneaux,
ordre desktop, allowlist, absence de sources, focus statique et cibles tactiles.

Limite : aucun navigateur de test installé dans cet environnement ; contrôle
responsive et clavier statique, sans mesure DOM réelle ni essai lecteur d’écran.
Une recette visuelle sur appareils réels reste nécessaire avant ouverture alpha.

## Audit de durée analytique

`npm run audit:mission-duration-v2` ou
`node scripts/audit-mission-duration-v2.mjs --json /tmp/mission-duration-v2.json`.

Chaque approved expose les mots title, coreIdea, keyPoints, explanation, context,
whyItMatters, misconception (claim + correction), memoryHook, total Discovery,
prompts (mots et caractères), options, corrections et durée actuelle **60 s**.
Cette valeur est celle de desiredMission dans le sync local ; aucune durée distante
n’est consultée. Un test vérifie que la constante du sync correspond toujours.
L’alias body n’est compté qu’une fois. Les libellés d’interface sont exclus.
Les tokens Unicode conservent apostrophes, traits d’union et séparateurs décimaux.

Hypothèses explicites, **aucun comportement réel observé** :

| Scénario | Lecture pédagogique | Réflexion par interaction | Budget 3 interactions |
| --- | ---: | ---: | ---: |
| FAST | 220 mots/min | 6 s | 18 s |
| NORMAL | 200 mots/min | 10 s | 30 s |
| SLOW | 180 mots/min | 15 s | 45 s |

Temps = lecture Discovery + prompts + toutes les options QCM + corrections complètes,
puis budget de réflexion. Navigation, saisie, réseau, relecture, pauses non modélisés.
La lecture complète des corrections peut surestimer un joueur qui les survole ;
les exclusions peuvent sous-estimer d’autres usages. Ce n’est ni une promesse ni une
calibration empirique. Percentiles au rang supérieur, médiane moyenne des deux
valeurs centrales. Outliers Discovery : au-delà de Q1/Q3 ± 1,5 IQR.

| Mesure | Min | Médiane | p75 | p90 | Max |
| --- | ---: | ---: | ---: | ---: | ---: |
| Discovery mots | 159 | 205 | 210 | 227 | 247 |
| FAST secondes | 82.4 | 105.65 | 111.5 | 115.6 | 125.7 |
| NORMAL secondes | 100.8 | 126.45 | 132.9 | 137.4 | 148.5 |
| SLOW secondes | 123.7 | 152.15 | 159.3 | 164.3 | 176.7 |

Distribution Discovery : 17 fiches à 150–199 mots ; 33 à 200–249 ; aucune ailleurs.

Outliers longs (seuil supérieur 241,5 mots ; inférieur 157,5) :

- `chute-mur-berlin-1989` : 247 mots, NORMAL 132.9 s.
- `pib-mesure-production` : 243 mots, NORMAL 135.6 s.
- `regle-hors-jeu-football` : 242 mots, NORMAL 138 s.

Extrêmes courts (aucun outlier court statistique) :

- `marathon-distance-42195` : 159 mots.
- `prise-bastille-14-juillet-1789` : 160 mots.
- `chute-constantinople-1453` : 164 mots.
- `premiers-jeux-olympiques-modernes-athenes-1896` : 168 mots.
- `equateur-hemispheres-terre` : 169 mots.


Les 50/50 Missions dépassent 60 s dans les trois scénarios. Même FAST varie entre
82,4 et 125,7 s. Les 60 s semblent donc peu crédibles comme durée d’apprentissage
complet pour la majorité, selon ces hypothèses. Recommandation : mesurer en alpha
le temps Discovery et le temps total, distinguer première découverte et réactivation,
puis calibrer par densité et type d’interaction (médiane et p75 observés).
En attendant cette validation, l’ordre de grandeur analytique est environ 2 minutes,
pas une nouvelle constante à appliquer. Session Planner, Factory et estimation
persistée restent inchangés. Aucun bug indépendant de calibration identifié.

Le Session Planner n’utilise pas directement estimated_duration_seconds : ses slots
restent régis par les règles frozen. session-service charge la colonne ; route next
et page Mission la projettent vers MissionRunner. L’historique migration et les tests
de durée restent intacts. Le rapport analytique n’est relié à aucun de ces moteurs.

## Alpha Readiness Gate

`npm run alpha:content-readiness` ou
`node scripts/alpha-content-readiness-v1.mjs --json /tmp/alpha-readiness.json`.

Gate local déterministe : au moins 50 approved, plafond 60 pour 24F, structure
valide, hard errors nuls, slugs et interactions uniques, connections existantes,
sources non placeholder, trois interactions runtime et solutions/corrections
valides ; toutes les approved produisent un payload V2 via l’allowlist et des steps
Factory ; toutes les pending sont comptées et rejetées par la Factory.
Il agrège l’audit de durée pur et liste les outliers. Aucun accès DB/réseau.
Les tests injectent sources placeholder, liens absents, doublons, mauvais points,
solution invalide, format runtime inconnu, correction vide et seuil approved insuffisant.

Résultat local : **PASS**, 60 catalogue, 50 approved, 10 pending, 0 invalid,
180 interactions (150 approved), 61 sources, 50 Learning Cards valides,
0 pending trainable, 0 hard errors, 0 warning, 3 outliers analytiques.
Les warnings sont comptés par code et ne constituent pas automatiquement un FAIL.
Les pending et les outliers de durée ne sont pas des critères bloquants.

Une validation technique ne prouve pas la vérité des sources, la justesse de chaque
fait ou la qualité réelle d’apprentissage. Aucun fact-check distant ni approval
n’est réalisé par ce gate. Aucune donnée joueur n’est chargée ou publiée.
Les rapports JSON n’ont ni date courante ni ordre dépendant de l’entrée ; les tests
comparent les octets de deux exécutions et vérifient l’absence de mutations.

## Travail différé

Review humaine des 10 pending, éventuel approval explicite, sync autorisé de
culture-point-g-dev Discovery V1 vers V2, calibration empirique validée des durées,
scale batch 02 et éventuel Step 25. Aucun de ces travaux n’est exécuté dans 24F.
Aucun commit, push, PR, migration, import, sync ou écriture Supabase distante.


## Validation du checkpoint

Toutes les commandes ci-dessous terminent avec code 0 :

- `node scripts/validate-all-content.mjs` : 60 Nodes, 50 approved, 10 pending, 180 interactions, 61 sources, Errors 0.
- `npm run test:content-model-v2` : 50 originales préservées sauf déduplication runtime exacte ; V1 compatible.
- `npm run test:learning-cards-v1` et `npm run test:learning-cards-v2` : PASS.
- `npm run test:content-quality-v2` : PASS, dont parité du normaliseur runtime.
- `npm run audit:content-quality-v2` : 0 ERROR / 0 WARNING / 120 INFO ; approved hard errors 0.
- `npm run review:pending-content` : 10 dossiers humains, aucun approval.
- `npm run audit:mission-duration-v2` : 50 approved, 3 outliers analytiques.
- `npm run alpha:content-readiness` : PASS.
- `npm run test:alpha-content-hardening-v1` : fixtures bloquantes, déterminisme JSON et absence de mutation PASS.
- `npm run test:session-engine` : 10 suites locales PASS.
- `npm run test:player-progression-v1` : 7 suites locales PASS.
- `npm run test:weekly-leagues-v1` : toutes les suites, dont PostgreSQL réel jetable, PASS.
- `npm run test:auth-public-identity-v1` : toutes les suites, dont PostgreSQL réel jetable, PASS.
- `npm run lint` : PASS.
- `npm run build` : compilation, TypeScript, génération 39/39 PASS.
- `git diff --check` : PASS.

Les tests existants utilisant Git/sous-processus ou Docker ont été relancés hors
sandbox après refus EPERM / socket. Docker utilise PostgreSQL jetable, réseau
`none`, montage du dépôt en lecture seule. Le replay SQL des tests est local,
sans connexion ni migration Supabase distante. Les warnings Node
MODULE_TYPELESS_PACKAGE_JSON préexistants sont distincts des warnings éditoriaux.

### Mission Factory : dry-run final

Lecture distante autorisée uniquement en mode `--dry-run`, relancée hors sandbox
réseau ; aucune écriture. 50 approved sélectionnées, 10 pending ignorées.

```text
Missions created    : 0
Missions updated    : 0
Missions unchanged  : 50
Steps created       : 0
Steps updated       : 50
Steps unchanged     : 150
Failures            : 0
```

### Git à la fin du chantier

SHA conservé : `1909d5bbb5d3e59c091ae278636dda383ae6f8cc`.
27 fichiers tracked modifiés, 6 fichiers nouveaux non staged ; aucun commit.
`git diff --stat` exclut les fichiers non tracked.

`git status --short` :

```text
 M components/learning/learning-card-v1.tsx
 M content/nodes/arts-culture/cubisme-picasso-braque.json
 M content/nodes/arts-culture/neuvieme-symphonie-beethoven.json
 M content/nodes/arts-culture/odyssee-homere.json
 M content/nodes/arts-culture/origines-jazz-nouvelle-orleans.json
 M content/nodes/arts-culture/perspective-lineaire-renaissance.json
 M content/nodes/arts-culture/premieres-projections-lumiere-1895.json
 M content/nodes/economie/interets-composes.json
 M content/nodes/economie/pib-mesure-production.json
 M content/nodes/geographie/equateur-hemispheres-terre.json
 M content/nodes/geographie/meridien-greenwich-longitude-zero.json
 M content/nodes/geographie/nil-mer-mediterranee.json
 M content/nodes/histoire/invention-imprimerie-gutenberg.json
 M content/nodes/politique-institutions/controle-constitutionnalite-article-61.json
 M content/nodes/politique-institutions/qpc-article-61-1.json
 M content/nodes/sciences/adn-structure-double-helice.json
 M content/nodes/sciences/echelle-ph-logarithmique.json
 M content/nodes/sciences/selection-naturelle-variation-hereditaire.json
 M content/nodes/sciences/troisieme-loi-newton-action-reaction.json
 M content/nodes/sport/maillot-jaune-tour-france.json
 M docs/content/CONTENT_MODEL_V2.md
 M docs/content/EDITORIAL_QUALITY_GATES_V2.md
 M package.json
 M scripts/content/quality-gates-v2.mjs
 M scripts/test-content-model-v2.mts
 M scripts/test-content-quality-v2.mts
 M scripts/test-learning-cards-v2.mts
?? docs/content/ALPHA_CONTENT_HARDENING_V1.md
?? scripts/alpha-content-readiness-v1.mjs
?? scripts/audit-mission-duration-v2.mjs
?? scripts/content/alpha-hardening-v1.mjs
?? scripts/review-pending-content-v1.mjs
?? scripts/test-alpha-content-hardening-v1.mts
```

`git diff --stat` :

```text
 components/learning/learning-card-v1.tsx           |  6 +++---
 .../nodes/arts-culture/cubisme-picasso-braque.json |  3 +--
 .../arts-culture/neuvieme-symphonie-beethoven.json |  3 +--
 content/nodes/arts-culture/odyssee-homere.json     |  4 +---
 .../origines-jazz-nouvelle-orleans.json            |  1 -
 .../perspective-lineaire-renaissance.json          |  3 +--
 .../premieres-projections-lumiere-1895.json        |  4 +---
 content/nodes/economie/interets-composes.json      |  4 +---
 content/nodes/economie/pib-mesure-production.json  |  4 +---
 .../geographie/equateur-hemispheres-terre.json     |  1 -
 .../meridien-greenwich-longitude-zero.json         |  3 +--
 content/nodes/geographie/nil-mer-mediterranee.json |  1 -
 .../histoire/invention-imprimerie-gutenberg.json   |  1 -
 .../controle-constitutionnalite-article-61.json    |  3 +--
 .../politique-institutions/qpc-article-61-1.json   |  4 +---
 .../sciences/adn-structure-double-helice.json      |  4 +---
 .../nodes/sciences/echelle-ph-logarithmique.json   |  3 +--
 .../selection-naturelle-variation-hereditaire.json |  5 +----
 .../troisieme-loi-newton-action-reaction.json      |  6 +-----
 content/nodes/sport/maillot-jaune-tour-france.json |  1 -
 docs/content/CONTENT_MODEL_V2.md                   |  4 +++-
 docs/content/EDITORIAL_QUALITY_GATES_V2.md         |  9 +++++---
 package.json                                       |  6 +++++-
 scripts/content/quality-gates-v2.mjs               | 24 ++++++++++++++++++++--
 scripts/test-content-model-v2.mts                  | 16 +++++++++++++--
 scripts/test-content-quality-v2.mts                | 24 +++++++++++++++++++++-
 scripts/test-learning-cards-v2.mts                 | 20 ++++++++++++++++++
 27 files changed, 110 insertions(+), 57 deletions(-)
```
