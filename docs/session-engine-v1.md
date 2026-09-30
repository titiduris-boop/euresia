# Session Engine V1 — gel Step 20H

## Rôle et périmètre

Le moteur choisit et orchestre une courte Session Express à partir du catalogue
éditorial validé et des connaissances du joueur. Le planner V1 est une fonction
pure : mêmes candidats, contexte, date et compteur de sessions donnent les mêmes
slots, indépendamment de l'ordre des candidats. Il ne fait aucun tirage aléatoire.
Le service charge les données et persiste le plan ; les routes authentifiées
pilotent les Mission runs. Les décisions produit de 20A à 20G sont conservées.

Un **Knowledge Node** représente une connaissance, avec son domaine, sa difficulté
et son importance. Une **Mission** est l'expérience jouable sur cette connaissance.
La Mission Factory V1 génère une Mission canonique de même slug que le Node : une
étape de découverte, puis compréhension, réactivation et challenge, soit trois
interactions. Une **Session** contient les décisions ordonnées du planner ; un
**Mission run** enregistre une exécution par un joueur. Les réponses alimentent les
états de connaissance, séparément de l'orchestration et des récompenses.

Les candidats du service sont les Missions et Nodes validés, de slug identique,
avec trois étapes interactives reliées à un seul Node validé et une taxonomie
résolue jusqu'au domaine. Le test temporel vérifie en plus les quatre étapes
réellement produites par la Factory sur tous les contenus approuvés locaux.

## Trois slots et intentions

| Position souhaitée | Intention | Comportement |
| --- | --- | --- |
| 1 | Consolidation | Protéger des connaissances déjà rencontrées, fragiles ou à revoir |
| 2 | Progression | Proposer une difficulté adaptée, avec préférence pour du contenu encore à apprendre |
| 3 | Découverte ou Surprise | Introduire une connaissance réellement nouvelle |

La troisième intention est Surprise quand le nombre de Sessions Express terminées
modulo 3 vaut 2 ; sinon Découverte. Le compteur du service inclut les Sessions
Express terminées, sans filtre de version. Surprise utilise notamment un bonus
hors domaines préférés et un hash déterministe de l'ID Mission pour varier les
choix. Ce hash n'est pas une source d'aléatoire.

Les intentions sont des intentions souhaitées, avec les fallbacks existants :

| Intention souhaitée | Ordre de recherche |
| --- | --- |
| Consolidation | Consolidation, Progression, Découverte, Surprise |
| Progression | Progression, Consolidation, Découverte, Surprise |
| Découverte | Découverte, Progression, Surprise, Consolidation |
| Surprise | Surprise, Découverte, Progression, Consolidation |

Un nouveau joueur ne reçoit donc pas une fausse Consolidation : les deux premiers
slots peuvent être Progression. L'UI affiche l'intention réellement enregistrée.
Le planner plafonne à trois Missions et exclut chaque Mission et chaque Node déjà
sélectionnés. Un petit catalogue peut produire moins de trois slots. Un catalogue
sans candidat jouable provoque une erreur du service, sans session vide créée.

## Signaux pédagogiques et difficulté

Le classement tient compte de Mastery, Confidence, échéance de révision, volume et
ratio d'erreurs, difficulté, importance, préférences ordonnées, faiblesse du domaine,
récence et variété. Tous ces signaux n'ont pas le même rôle dans chaque intention.
Consolidation donne le poids principal à l'échéance ; Progression et Découverte
favorisent l'adéquation de difficulté ; Surprise favorise aussi l'inattendu accessible.
Les scores sont arrondis au millième et les égalités départagées par ID Mission.
Les poids de `session-planner-v1.ts` constituent le comportement gelé.

Le service transmet un KR domaine seulement si `trustedDomainRatingV1` accepte :
statut `established`, confiance >= 0,65, au moins 8 preuves, valeurs numériques
finies et KR présent. Une valeur numérique zéro est valide ; une valeur absente
ou vide est rejetée. Sinon le slot utilise le KR global. Sans ligne de KR global,
le service utilise 300. La référence de difficulté globale reste dans le plan,
même lorsque les slots utilisent leurs propres domaines.

| Ancre KR | Difficulté |
| --- | --- |
| 300 | 1 |
| 450 | 2 |
| 600 | 3 |
| 750 | 4 |
| 900 | 5 |

Le planner choisit l'ancre la plus proche, avec l'ancre basse en cas d'égalité.
L'adéquation est un score, pas un filtre absolu de difficulté. La variété est
également une pression, pas un quota : une vraie urgence pédagogique peut primer.

## Mastery, Confidence et spaced repetition

`mastery-v0.ts` reconstruit l'état à partir des tentatives ordonnées. Mastery estime
la maîtrise ; Confidence mesure la certitude de cette estimation. Les formats,
aides, tentatives supplémentaires, difficulté et répétition d'une même interaction
modulent les preuves. Une erreur baisse Mastery et peut augmenter la certitude
que la maîtrise est faible. Confidence décroît entre observations, avec une demi-vie
qui augmente selon les révisions réussies.

Une révision réussie créditée exige une première tentative sans aide et une preuve
assez indépendante : au moins 12 heures depuis la dernière réussite créditée ;
la répétition exacte à moins de 24 heures ne remplit pas cette condition.
Les intervalles de réussite sont 1, 3, 7, 14, 30 puis 60 jours. Erreur, aide ou
plusieurs tentatives ramènent l'échéance à un jour. L'état mastered exige notamment
Mastery >= 0,75, Confidence >= 0,65 et au moins trois révisions réussies.
Le planner consomme les valeurs enregistrées ; il ne recalcule pas une Confidence
effective à l'heure de chaque planification.

Une échéance passée ou égale à maintenant exerce une forte pression de Consolidation.
Une échéance dans les prochaines 24 heures reçoit aussi un signal anticipé plus
faible ; le marqueur technique `review_due` couvre actuellement ces deux cas.
Seule une révision réellement due atténue les pénalités de répétition.
Une connaissance maîtrisée sans révision proche est exclue des pools usuels ; une
connaissance maîtrisée mais due peut légitimement revenir en Consolidation.

## Anti-répétition et variété 20F

Le service lit les runs terminés du joueur dans une fenêtre de sept jours, paginée,
y compris les Missions isolées et les sessions partielles. Il transmet la dernière
completion, le nombre de completions par Mission et l'exposition par domaine.
Les compteurs utilisés par les scores sont bornés à quatre.

La récence utilise la plus récente activité entre dernière tentative et completion :
forte pénalité sous un jour, puis pénalités réduites sous trois et sept jours.
Les répétitions multiples et domaines très exposés ajoutent des pénalités bornées.
Une révision réellement due multiplie les pénalités de récence et de répétitions
Mission par 0,25 ; la pression de domaine reste présente. Le choix d'un autre domaine
à l'intérieur de la session est favorisé. Ces règles évitent la monotonie sans
interdire une révision nécessaire.

## XP, niveau, KR et streak

Une Mission terminée éligible rapporte **15 XP**, que le résultat soit 0/3 ou 3/3.
Aucun bonus lié à réussite, difficulté, KR ou streak. Une Session V1 standard créée
avec cette économie gagne entre 0 et **45 XP**.

La RPC 20F sérialise la décision pour un joueur et une Mission par verrou transactionnel.
Une completion précédente de la même Mission à moins de 24 heures bloque les XP,
y compris si cette précédente completion n'avait pas gagné d'XP. Exactement 24 heures
redevient éligible. La date stockée de completion fait foi, pas la date du retry.
Un traitement tardif tient aussi compte des récompenses voisines déjà attribuées.
Les égalités temporelles utilisent l'ID du run pour établir un ordre déterministe.

Un événement XP existant reste immuable, y compris les anciens **50 XP**. Un bilan
historique peut donc dépasser 45 XP : il affiche les faits, sans plafond artificiel
ni réécriture du passé. Le bilan Express pagine tous les `xp_events` du joueur,
somme les événements rattachés aux runs de cette session et calcule le total de vie
et le niveau à partir des montants réels. Le niveau utilise `player-level-v0.ts`.

Le streak crédite une journée d'activité à partir de la date de completion dans le
fuseau du profil (UTC en fallback). Les contraintes d'unicité empêchent une double
journée ou un double crédit du même run. Il se reconstruit à partir des événements,
même lorsque les XP gagnés sont zéro. Le KR se reconstruit à partir des états de
connaissance et de Nodes distincts ; ni XP ni streak ne sont ses entrées.

## Lifecycle et idempotence

1. `POST /api/sessions/express-v1` reprend la session planned/in_progress existante.
   Sinon il persiste une session et tous ses slots en un seul INSERT de slots.
   L'index garantit une seule session active par joueur ; une violation d'unicité
   déclenche une reprise. Un échec d'insertion des slots abandonne la session créée.
2. `POST /api/sessions/express-v1/next` vérifie propriétaire et version, réconcilie
   les slots avec les runs, puis reprend le slot en cours ou le premier pending.
   Les slots précédents doivent être terminés. Un run par slot est garanti par
   index unique, avec récupération après collision de création.
3. `POST /api/mission-runs/start` reprend le run en cours lors d'un reload. Pour une
   Mission rattachée à une session active, il vérifie les runs terminés de tous les
   slots précédents avant de démarrer ou reprendre. Un cache de slot marqué completed
   sans run terminé ne suffit pas. Les Missions isolées restent prises en charge.
4. `POST /api/mission-runs/complete` exige une réponse à chaque étape interactive,
   calcule le résultat serveur puis termine le run. Les retries d'un run terminé
   réassurent XP, streak et KR, ce qui permet de réparer un échec après completion.
   Le KR courant est recalculé ; les snapshots de la même source sont protégés
   contre les doublons. À preuves inchangées, le KR reste identique.
5. Le trigger lifecycle synchronise slots/session avec les runs. Quand tout est
   terminé, `/next` renvoie le bilan, conserve la date de completion et lit les
   récompenses existantes. Répéter le bilan ne crée aucune récompense. Les totaux
   de vie et streak peuvent naturellement évoluer si le joueur rejoue ailleurs.

Les IDs, scores de sélection et raisons servent aux échanges techniques et au
stockage. L'interface montre titres, intentions pédagogiques et position dans la
session, sans afficher ces valeurs. Leur présence dans une URL ou payload API ne
constitue pas un affichage pédagogique.

## Navigation Express et vérification navigateur

Après création ou reprise, le launcher utilise `window.location.replace` vers
`/express/continue?sessionId=…` : l'entrée `/express` est remplacée pour empêcher
Retour de restaurer son état « Préparation... » depuis le back-forward cache.
`/express/continue` utilise déjà `router.replace` vers la Mission. La completion
d'une Mission de session utilise également `window.location.replace` vers la suite.
Ces transitions conservent le même `sessionId` et les endpoints de reprise existants.

Vérification humaine ciblée, avec le back-forward cache du navigateur activé :

1. Depuis l'accueil, ouvrir `/express`, cliquer sur « Jouer », terminer la Mission 1
   et attendre la Mission 2.
2. Utiliser Retour : l'entrée du launcher utilisée au démarrage et l'écran
   `/express/continue` ne doivent pas réapparaître. Aucun bouton ne doit rester
   figé sur « Préparation... ».
3. Utiliser Suivant pour revenir à la Mission 2, puis la rafraîchir : elle doit
   reprendre le même run. Vérifier les identifiants de session/run dans les réponses
   réseau et l'absence de nouveau run pour ce slot.
4. Revenir à l'accueil, rouvrir `/express` et cliquer sur « Jouer » : la session
   active et le run de la Mission 2 doivent être repris avec les mêmes identifiants.
   Répéter Retour/Suivant pour vérifier aussi le lancement par reprise.

La suite locale lifecycle couvre la reprise idempotente des sessions/runs ; la
restauration réelle du back-forward cache nécessite cette vérification navigateur.

## Calibration temporelle

Cible nominale : **trois minutes**. Sur les 50 contenus approuvés locaux, le test
exécute la vraie Factory dans un transport mémoire et vérifie une découverte,
trois interactions et `estimated_duration_seconds = 60` pour chaque Mission.
Trois Missions totalisent donc **180 secondes estimées**. Ce constat porte sur les
sorties locales de la Factory ; aucun catalogue distant n'a été interrogé ou modifié.

La plage utilisateur envisagée est **environ deux à cinq minutes**, à vérifier en
alpha. Les réponses artificiellement rapides des sessions de développement de
Titouan ne justifient aucun changement de contenu ou timing. Aucune durée réelle
n'est un test automatique bloquant.

Analyse future en lecture seule, à exécuter avec une date de début alpha réelle et
en excluant les comptes de développement/test connus :

```sql
-- Paramètres psql : alpha_started_at, development_user_id.
-- Ne retourne ni IDs de joueurs ni IDs de sessions.
with durations as (
  select extract(epoch from (completed_at - started_at)) as seconds
  from public.learning_sessions
  where session_type = 'express' and engine_version = 'v1'
    and status = 'completed'
    and started_at >= :'alpha_started_at'::timestamptz
    and user_id <> :'development_user_id'::uuid
    and completed_at >= started_at
)
select count(*) as sessions,
       round(avg(seconds)::numeric, 1) as mean_seconds,
       percentile_cont(0.5) within group (order by seconds) as median_seconds,
       percentile_cont(0.9) within group (order by seconds) as p90_seconds,
       count(*) filter (where seconds between 120 and 300) as within_2_to_5_minutes
from durations;
```

L'intervalle started_at → completed_at comprend les pauses et le temps hors écran :
il ne mesure pas uniquement l'effort actif. Adapter la liste des exclusions à tous
les comptes de test et analyser un échantillon alpha suffisant avant de calibrer.

## Vérification locale et PostgreSQL

Prérequis : Node **24.21+** (stripping TypeScript et `registerHooks`), dépendances du
projet déjà installées. Aucune dépendance nouvelle pour 20H.

```sh
npm run test:session-engine
npm run build
git diff --check
```

La commande locale lance dix suites dans des processus isolés : planner `--strict`,
Domain Rating trust, variété 20F, présentation, éligibilité XP aux frontières 24 h,
rewards 20G, calibration 20H, lifecycle 20H, Factory/durée 20H et audit UI 20H.
Les handlers, le service, le planner, le streak et le calcul KR réels sont exécutés.
Le transport Supabase, les triggers et la RPC XP sont simulés en mémoire : cela
vérifie le contrat applicatif, **pas** les verrous PostgreSQL. Les dates du test
lifecycle et les contextes de calibration sont fixes. Aucun Docker, Supabase distant,
secret ni accès réseau n'est requis par cette commande.

Les tests PostgreSQL restent séparés. Dans un conteneur PostgreSQL **jetable**, avec
le dépôt monté à `/workspace` et une base vide, exécuter la fixture SQL puis le script
correspondant. Utiliser une base fraîche pour chaque ensemble :

```sh
# Ensemble 20F : fixture puis concurrence réelle.
docker exec <container> psql -U postgres -d <empty_database> -v ON_ERROR_STOP=1 -f /workspace/scripts/test-mission-xp-cooldown-v1.sql
node scripts/test-mission-xp-concurrency-v1.mts <container> <empty_database>

# Ensemble 20G : même fixture sur UNE AUTRE base vide, puis rewards réelles.
docker exec <container> psql -U postgres -d <another_empty_database> -v ON_ERROR_STOP=1 -f /workspace/scripts/test-mission-xp-cooldown-v1.sql
node scripts/test-rewards-xp-v1.mts <container> <another_empty_database>
```

La fixture applique les migrations existantes et teste les frontières, reprises,
ancien XP, droits RPC et isolation utilisateur. Les scripts testent les collisions
réelles et les rewards 15/0/45 XP. Ces commandes écrivent uniquement dans ces bases
jetables ; elles ne doivent jamais cibler la production. Elles n'ont pas été relancées
pendant 20H : l'accès au socket Docker de cet environnement est refusé. La RPC et
les migrations 20F validées n'ont pas été modifiées.

Résultat 20H : les dix suites locales, le lint ciblé et `git diff --check` passent.
`npm run build` avec Turbopack échoue dans cet environnement sur l'ouverture d'un
port local (`Operation not permitted`), y compris après relance hors sandbox.
`npm run build -- --webpack` réussit : compilation de production, vérification
TypeScript et génération des pages. Aucun changement de bundler n'est persisté.

## Limites V1 et suites reportées

La variété et l'accessibilité sont des scores souples, pas des quotas ou exclusions
absolus. Il n'existe pas de quatrième slot, de génération aléatoire ni de nouvelle
économie XP. La disponibilité du catalogue conditionne les intentions et la longueur.
La session et ses slots sont deux écritures distinctes ; la création n'est pas une
transaction RPC globale. La completion puis les effets XP/streak/KR sont également
séparés et réparables par retry. Deux completions simultanées peuvent nécessiter
un retry après conflit de mise à jour, sans autoriser une double récompense.

La suite mémoire ne remplace pas une validation des triggers/verrous réels. Le gel
20H conserve les garanties SQL de 20F/20G et leurs tests séparés. La route Express
V0 reste référencée par son endpoint historique ; elle n'est pas un reliquat à
supprimer dans ce gel. Les métriques internes restent dans les API et le stockage.

Restent aux étapes suivantes : mesure utilisateur alpha (durées, lecture et ressenti),
calibration sur données réelles, personnalisation plus fine et éventuelles évolutions
du moteur après preuve d'un défaut. Aucun poids, seuil, rotation, contenu, timing,
architecture ou migration n'a été changé pour anticiper ces travaux.
