# Weekly Leagues V1 — Step 22, freeze candidate

## Définition et séparation des systèmes

Les League Points (LP) mesurent l’activité dans la compétition hebdomadaire.
Le Knowledge Rating estime les connaissances ; les XP mesurent l’activité et la
progression du compte ; le streak mesure la régularité. Aucun signal n’est dérivé
d’un autre. Les LP ne lisent ni ne modifient KR, Mastery, Confidence, XP ou streak.
Réussite, score parfait, difficulté, vitesse, domaine et premium ne sont pas des
entrées de l’attribution. Duels et badges ne sont pas implémentés.

## 22A — Modèle et configuration

Migration locale : `20261001150000_weekly_leagues_v1.sql`.

- `league_settings` : singleton, `group_capacity = 20` en V1. Cette valeur est
  centralisée en base, jamais dupliquée dans le service ni dans le composant.
- `league_seasons` : frontières `starts_at` / `ends_at` uniques et contrôlées.
- `league_groups` : saison, palier 1..5, index de groupe, capacité copiée depuis la
  configuration à la création. Les groupes existants conservent leur capacité.
- `league_memberships` : saison, groupe, joueur interne, siège positif et date
  d’entrée. Unicités saison/joueur et groupe/siège ; FK composite groupe/saison.
- `league_point_events` : saison, membership, joueur, Session, montant, journée
  UTC, ordinal quotidien, source `express_session`, modèle `v1`, date d’attribution.
  FK composite membership/saison/joueur et unicité de Session/ordinal quotidien.

La taille n’est pas figée dans le modèle : pas de contrainte de siège `<= 20`.
Seule la RPC crée des memberships, en respectant `league_groups.capacity`.
Un administrateur DB peut changer la configuration pour les futurs groupes :

```sql
update public.league_settings set group_capacity = 10 where singleton;
```

Cette opération n’est pas effectuée à distance par Step 22. L’effectuer avant une
nouvelle saison pour que tous ses nouveaux groupes aient la nouvelle capacité.
Les groupes de la semaine en cours restent stables. Aucun changement de schéma
ni système alternatif de groupes n’est nécessaire ; le passage à 10 est testé.
Le minimum de 10 participants pour les mouvements de palier reste une règle
produit distincte de la capacité.

## 22B — Économie et faits immuables

Seules les Sessions Express appartenant au joueur, `status = completed` et
`completed_at` renseigné sont éligibles. Mission isolée, entraînement ciblé et
Diagnostic ne sont pas des sources LP. Le schéma actuel des learning_sessions
n’autorise déjà que le type Express ; la RPC vérifie aussi ce type explicitement.

| Ordinal de Session par journée UTC | LP |
| --- | ---: |
| 1 | 25 |
| 2 | 10 |
| 3 | 5 |
| 4 et suivantes | 0 |

Maximum : 40 LP/jour UTC, 280 LP/semaine complète. Chaque Session éligible possède
un seul événement, **y compris à zéro**. Le joueur peut continuer à apprendre.
La journée et la saison viennent de `completed_at` persisté, jamais de l’heure du
retry, du fuseau du profil ou du navigateur. Le SQL contrôle le barème et le
montant non négatif. Aucun calcul d’économie LP n’existe en TypeScript.

Un trigger rejette tout UPDATE/DELETE d’événement, même pour le propriétaire DB.
Les permissions serveur excluent aussi les écritures directes dans les tables.
Les futurs modèles devront conserver les faits V1, sans recalcul rétroactif.

## 22C — Atomicité, classement et paliers

`ensure_express_session_league_points_v1(user_id, learning_session_id)` :

1. Verrou transactionnel advisory du joueur, partagé entre toutes ses attributions.
2. Vérification propriétaire/type/completion ; retour de l’événement existant sur retry.
3. Calcul explicite de la journée UTC et du lundi 00:00 UTC. Les saisons vont
   jusqu’au lundi suivant 00:00 UTC (`168 hours`, indépendant du fuseau SQL).
4. Réparation des Sessions Express antérieures non récompensées de la même saison,
   par completion puis ID interne. Un `/next` traité dans le désordre ne prend pas
   le tarif d’une completion antérieure déjà persistée. Cette réparation ne crée
   que des récompenses de Sessions déjà completed ; elle ne modifie aucun run.
5. Création lazy de saison et membership, si nécessaires. Le premier participant
   crée son groupe. Une visite de page ne crée ni saison, ni groupe, ni membership.
6. Pour un nouveau membership, dernière participation dans une saison précédente
   terminée, classement final à cette lecture, détermination du palier.
7. Verrou advisory saison/palier pour allocation : premier groupe disponible,
   sinon groupe suivant ; attribution du siège suivant. Les arrivées concurrentes
   ne dépassent pas la capacité. Unicités SQL en protection supplémentaire.
8. Ordinal depuis les événements du joueur/jour, insertion 25/10/5/0. Les appels
   concurrents sont sérialisés ; les retries retournent le montant immuable existant.

Classement reconstruit par somme SQL des événements, sans table de leaderboard :
LP décroissants, date où le total actuel a été atteint (dernière attribution
positive) croissante, `joined_at`, puis ID interne du membership. Une attribution
à zéro ne repousse pas le moment où le total a été atteint. L’ID final départage
uniquement les égalités internes ; il n’est jamais affiché.

Les cinq paliers internes vont de 1 à 5. Nouveau joueur : 1. Pour un groupe terminé
avec au moins 10 participants : top 3 +1, bottom 3 -1, autres maintien ; bornes
1 et 5. Groupe plus petit : maintien pour tous. Lors de la prochaine participation,
la dernière participation précédente est utilisée une seule fois. Des semaines
manquées ne cumulent pas les mouvements. Le palier résultant est enregistré par
l’appartenance au nouveau groupe. Aucun batch global ou cron n’est nécessaire.
Les zones de la semaine restent provisoires jusqu’à la fin de saison.

## Identité publique et privacy

**Identité Step 22 :** `Joueur XX` temporaire, calculé uniquement depuis le siège
stable du groupe : `Joueur 01`, `Joueur 02`… La migration Weekly League ne dépend
ni de `public.profiles` ni de `display_name`. Aucun profil, auth metadata ou email
n’est lu pour produire le nom.

La RPC conserve `userId` interne côté serveur. Le contrat public reste exactement
`displayName`, `leaguePoints`, `rank`, `isCurrentUser`, `zone` par ligne.
Le joueur courant est toujours affiché **Toi** côté UI.

**Step 23 — Auth & Public Identity V1** remplacera cette source temporaire par le
`username` public obligatoire, sans modifier le contrat ni les composants League.
L’email restera privé ; Google OAuth et l’identité publique relèvent de Step 23.

`WeeklyLeagueFactsV1` conserve l’identité sur le serveur. La projection explicite
`presentWeeklyLeagueV1` retire tous les `userId` avant les props/RSC/HTML. Aucun ID
de groupe, membership ou événement n’est transmis à l’UI League.
`getWeeklyLeagueV1()` vérifie l’authentification et prend le joueur de `getUser()`.
La lecture SQL ne propose aucun paramètre de groupe : uniquement celui du joueur.
Un navigateur ne peut ni invoquer la RPC avec une autre identité ni lire les tables.

Toutes les tables League ont RLS, sans policy navigateur. Privilèges retirés à
PUBLIC/anon/authenticated. Les RPC de lecture et d’attribution ne sont exécutables
que par service_role ; le helper de ranking reste interne. Les tables ne sont
accessibles qu’en SELECT au service_role, les écritures passant par la RPC definer.
Le paramètre temporel de la RPC de lecture sert aux tests SQL ; le service produit
ne le transmet pas et utilise l’heure serveur.

## 22D — Intégration et UI

Le moteur Step 20 reste gelé : planner, intentions, sélection de Missions,
Mastery/Confidence, KR et lifecycle Mission inchangés. L’unique hook ajouté est
dans `/api/sessions/express-v1/next`, après la completion persistée et la
réconciliation des slots à partir des runs. Le chemin completed répète l’ensure
pour réparer une attribution interrompue. Un échec League renvoie une erreur
réessayable ; la completion pédagogique déjà persistée reste acquise.

La récompense n’est pas une transaction commune avec la completion de Session.
Une interruption avant l’ensure nécessite une reprise `/next`, ou la réparation
lors d’une attribution ultérieure de la même saison. La réparation automatique
n’effectue pas de balayage global de l’historique ; une ancienne saison se répare
en reprenant son bilan. Les mouvements de palier utilisent les faits persistés
au moment de l’entrée suivante et ne réécrivent pas les memberships existants.

Le bilan affiche le montant réel retourné par la RPC : +25/+10/+5 LP ; à zéro,
« Plafond de League Points du jour atteint. ». Hiérarchie : Session terminée,
connaissances travaillées, XP, LP, streak/niveau. Aucun calcul LP navigateur.

`/protected/league` garde les guards authentification/onboarding/Diagnostic.
Sans membership : invitation à terminer une Session Express et lien Home
« Faire ma session ». Avec participation : Palier X, LP, rang et lignes compactes
rang/nom/LP ; Toi mis en évidence ; zones textuelles seulement à partir de 10
participants, sinon explication discrète. Les noms/visuels de palier restent
provisoires, sans Bronze/Argent/Or/fantasy/podium/confettis/glow.

Home garde la hiérarchie Step 21 et ajoute seulement « Voir ma ligue » dans la carte
progression joueur. Aucune lecture League ou leaderboard n’est ajoutée à Home.
Composant League isolé, classes et tokens existants, Plus Jakarta Sans et violet
#7C3AED pour l’accent du joueur. Noms publics longs renvoyés à la ligne, pas de
tableau ni scroll horizontal. Les zones, le rang et Toi se comprennent sans couleur.

## 22E — Validation locale

```sh
npm run test:weekly-leagues-v1
npm run test:player-progression-v1
npm run test:session-engine
npm run build
git diff --check
```

`test:weekly-leagues-v1` regroupe deux suites applicatives et une suite PostgreSQL
réelle. Node 24.21+, dépendances existantes, Docker local et image `postgres:17`
requis. Le runner crée un conteneur jetable sans réseau ni port, monte le dépôt en
lecture seule, applique les fixtures/migrations locales, puis arrête/supprime le
conteneur dans `finally`. Aucun URL/secret distant ni Supabase distant accepté.
Dans une sandbox qui interdit le socket Docker, demander l’autorisation d’exécuter
cette commande hors sandbox. Aucun test SQL n’est silencieusement sauté.

Couverture applicative : vrais handler `/next` et service, échec/réparation,
double POST, retries, montant authoritative, auth/ownership, suppression des IDs
internes, rendu 0/1/9/10/20 participants, zones, Toi, safe HTML et audit des entrées
interdites. Le transport mémoire stubbe la RPC ; il ne prétend pas tester les locks.
Les anciens transports Session Engine sont adaptés pour reconnaître la nouvelle
RPC ; les assertions XP et les attentes de planner restent inchangées. Les tests
Home attendent le lien secondaire supplémentaire.

PostgreSQL réel : 25/10/5/0/0, lendemain, 280 hebdomadaires, lundi UTC sous autre
fuseau SQL, event unique, completion/type/propriété, Mission isolée sans LP,
ordre de traitement inversé, groupes/sièges/memberships, 9/10/20 participants,
top/bottom/middle, paliers 1/5, vraie relégation, petite cohorte, semaine manquée,
absence de double promotion, tie-break rejoint/ID, labels temporaires `Joueur XX`, RLS et
permissions effectives (y compris SET ROLE authenticated et service_role), rejet
de mutation. Deux vraies completions avec 0/3 et 3/3, difficulté 1/5, XP 15/999 et
streak 1/99 reçoivent les mêmes LP sans modifier les autres faits. Le SQL fonctionne
sans `public.profiles` ni tables KR/Mastery/premium, et son audit de dépendances
les exclut explicitement. La fixture utilise la migration core versionnée, puis
retire le profil historique avant d’appliquer Weekly League ; elle ne crée aucun
profil artificiel. Une seconde base vide rejoue la chaîne de migrations versionnées
nécessaire à Weekly League et vérifie attribution et lecture `Joueur 01`. Seules les
primitives Auth Supabase sont fournies par le harness pour cette reproduction du
schéma public.
Le payload UI est testé sans email ni UUID, avec les cinq champs publics exacts.
Ce test reproduit les prérequis de Weekly League, pas l’historique intégral : un
rejeu intégral sur base vide s’arrête dans l’ancienne migration
`20260929111822_deduplicate_bastille_knowledge_node.sql`, qui attend un Knowledge
Node canonique absent des seeds versionnés. Cette limite distincte reste hors
périmètre de la correction Step 22.

Concurrence réelle : huit ensure simultanés du même événement, réponse ignorée puis
retry, cinq Sessions du même jour, 21 arrivées concurrentes avec résultat 20+1,
sièges/memberships uniques, attente observable d’un verrou détenu par une
transaction dont la première completion n’est pas encore commitée.

Résultats : trois suites Weekly Leagues dont PostgreSQL/concurrence OK ; sept suites
Player Progression OK ; dix suites Session Engine OK ; build Turbopack/TypeScript
OK (37 routes) ; lint ciblé et `git diff --check` OK.

Contrôle navigateur optionnel, sans dépendance ajoutée au projet :

```sh
node scripts/test-weekly-league-ui-v1.mts --write-preview
PLAYWRIGHT_BROWSERS_PATH=<cache-chromium> node scripts/check-weekly-league-browser-v1.mjs <module-playwright>
```

Les vrais composants rendus avec CSS/font de production sont contrôlés en 390 px
light/dark et 1440 px light/dark, sur cinq états (0/1/9/10/20). Aucun overflow,
cibles interactives >=44 px, focus visible et titres structurés. Les fixtures
League utilisent désormais les labels temporaires `Joueur XX`. Contraste texte
minimum mesuré : 5,43:1 en clair, 8,33:1 en sombre.
Captures inspectées dans `/tmp/cpg-step22-preview`. Ces fixtures ne remplacent pas
un parcours authentifié ni l’hydratation du menu thème du layout partagé.

## 22F — Review, limites et actions restantes

Aucun commit effectué ; aucune migration Supabase distante appliquée.
La migration League doit être appliquée via le processus habituel **avant** le
serveur qui appelle ses RPC. Les migrations précédentes restent inchangées.
Après review, valider sur un environnement de recette autorisé :

1. A — joueur sans ligue : aucun membership à la visite.
2. B — première Session : +25 LP.
3. C — page après première Session : Toi, palier, LP, rang.
4. D — deuxième Session : +10 LP.
5. E — quatrième Session : 0 LP et message de plafond.
6. F — classement du groupe et zones selon sa taille.
7. G — refresh/retry : mêmes récompenses, aucun doublon.
8. H — lecture et navigation sur mobile 390 px.
9. I — light/dark, ressenti, clavier/lecteur d’écran et menu de thème partagé.

Pas besoin de créer vingt comptes navigateur : allocation et concurrence sont
vérifiées dans PostgreSQL. Mathis doit encore fixer les noms/visuels des paliers
et la DA Figma finale ; la V1 emploie Palier 1..5 et des composants restylables.

Future compatibilité : `source_type` et `model_version` sont explicites. La seule
source autorisée est `express_session`. Ajouter `duel` exigerait une décision
produit et une évolution dédiée du modèle/contraintes/RPC. Aucun matchmaking,
WebSocket, timer, question Duel, badge ou bonus Duel n’existe dans Step 22.

Verdict local : **READY FOR STEP 22 REVIEW**. Le freeze définitif attend la review
produit et la validation humaine ; il n’est pas déclaré automatiquement.
