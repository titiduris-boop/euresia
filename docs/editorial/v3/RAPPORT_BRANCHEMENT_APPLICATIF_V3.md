# Culture G V3 — Branchement applicatif et recette isolée

Branche `feat/culture-g-v3-integration-staging`, base `f578c11629c2abb317e076ceb89b265e8f1084fb`. Le fetch initial n'a trouvé aucun nouveau commit de `main` ou de staging. Les 900 propositions acceptées et `content/nodes` sont conservés. Aucun accès à Supabase hébergé, fusion ou déploiement Vercel.

## Architecture branchée

Le stockage `interaction_versions_v2` et ses clés `(release_id, interaction_id)` sont réutilisés pour V3 ; les protections V2 d'import restent intactes. Les solutions, le type, la difficulté et l'identité de connaissance sont désormais résolus ensemble avant correction. Les quatre conversions de réponse courte vers QCM sont testées dans le véritable handler HTTP, avec anciennes présentations, ancienne mission et retry : la première réponse conserve son verdict et son identifiant.

La sélection V3 est activable dans un environnement isolé avec **les deux réglages** `CONTENT_VERSIONING_V2=1` et `CONTENT_CATALOG_V3=1`. Le chargeur serveur `selection-catalog-v3.ts` lit explicitement les champs publics des versions, avec pagination. Les missions Express sélectionnent les 300 connaissances de la release ; les cinq anciens sujets sont exclus des nouveaux plans et leurs acquis ne sont pas transférés. Les diagnostics 10/30 lisent la release épinglée de leur run. Le retour d'une ancienne question diagnostique tient aussi compte du format historique.

Le SQL expérimental `scripts/sql/culture-g-v3-staging-002-application.sql` matérialise uniquement les cinq nouvelles connaissances, quinze interactions et cinq missions, dans la taxonomie du sujet remplacé. Le titre vient de la proposition ; la difficulté propre aux nouveaux sujets est la médiane de leurs trois interactions. Les anciens objets physiques V2 ne sont pas projetés ni réécrits. Leurs versions, solutions et références restent consultables. Les missions ajoutées restent disponibles pour les parties V3 reprises après rollback ; les nouvelles sélections V2 les excluent par appartenance au catalogue. Ne pas désactiver la couche V3 après une activation/rollback isolé.

Deux vues privées sélectionnent les énoncés et solutions de la release active. Elles alimentent les fonctions existantes de défi et de duel, en conservant leurs algorithmes, snapshots, contrôles d'acteur et chrono. La modification SQL reprend la définition réellement installée de trois fonctions et ne remplace que leurs sources d'interactions/solutions ; elle refuse une définition inattendue. Les anciennes questions de défis et duels restent des snapshots immuables. Le tableau des connaissances reçoit un catalogue serveur de 300 sujets adapté à V3.

La politique utilise les cycles de `POLITIQUE_ADAPTATIVE_PROPOSEE.json`, les ancres existantes et `trustedDomainRatingV1` (established, confiance ≥0,65, huit preuves). Sans domaine fiable, la cible reste 1–2 malgré un KR global élevé. La hausse est limitée à un niveau par rapport à la dernière difficulté jouée dans le domaine ; deux erreurs parmi les trois dernières abaissent temporairement la cible. Aucun KR ou XP n'est écrit par cette politique. La mission complète étant conservée, sa difficulté de sélection est le **maximum de ses trois interactions**. En cas de pénurie, le chargeur choisit la difficulté minimale disponible du domaine. La réactivation conserve ses connaissances effectivement rencontrées, même exigeantes, plutôt que d'effacer leur besoin de révision. Les estimations KR existantes et leurs pondérations historiques ne sont pas recalibrées par cette livraison.

L'attente de release d'un nouveau plan est vérifiée sous le même verrou partagé que l'épinglage des runs. Un basculement entre sélection et insertion doit imposer une nouvelle tentative. La reprise d'un plan déjà stocké utilise sa release et ne recalcule pas ses choix.

## Contrôles déjà exécutés

- `node scripts/test-culture-g-v3-application.mts` : PASS, 900 appels au véritable correcteur HTTP, quatre transitions de format, missions/retry historiques, absence de solutions dans les payloads de présentation/sélection, chargeur réel de candidats pour expertise Histoire et Sciences sans preuves. Transport mémoire, pas un test navigateur.
- `node scripts/test-content-versions-postgres-v2.mjs --native --v3-staging --v3-application` : PASS sur PostgreSQL portable 17.11 isolé, chaîne réelle V2, 900+900 versions de contrat, installation des cinq sujets/missions, présentations et fonctions réelles de défi/duel, coexistence et rollback. Les anciennes questions physiques, tentatives, XP, états et versions V2 restent identiques. Les fixtures éditoriales ont sept domaines et une taxonomie de test distincte des seeds historiques.
- `node scripts/test-content-versions-v2.mts`, `node scripts/test-session-engine-v1.mjs`, `node scripts/test-diagnostic-two-stage-v1-6.mts` : PASS (les erreurs injectées attendues sont des tests négatifs).
- Lint et TypeScript : PASS à ce stade ; contrôles finaux et recette navigateur en préparation.

Le SQL reste délibérément hors de `supabase/migrations` et impose une base locale nommée de test, ou un tag explicite de stack navigateur locale via socket. Les runners ne chargent jamais de credentials hébergés. Aucun résultat de navigateur n'est encore revendiqué dans cette version du rapport.

## Rollback isolé

Conserver le serveur compatible et les deux réglages. Appeler `culture_g_v3_staging.activate_application(release_v3_attendue, release_v2_precedente)` dans la base isolée. Ce changement de pointeur ne supprime aucune version, tentative, mission ajoutée ou présentation. Les nouveaux parcours utilisent V2 ; les parties V3 déjà créées continuent avec leurs versions. Ne pas appeler l'activateur V2 d'origine pour traverser V3, ne pas restaurer globalement la base et ne pas rétrograder le serveur. Ce SQL de test n'est pas une autorisation de publication.

## Validation à compléter

Recette navigateur réelle sur stack Supabase éphémère GitHub Actions, diagnostics V3 10/30 complets, missions Express et réactivation, progression/XP/badges/classements, concurrence d'attente de release et non-régressions finales. Une CI configurée ne vaut pas une CI exécutée. Les résultats définitifs et éventuelles limites seront ajoutés après les passages réels.
