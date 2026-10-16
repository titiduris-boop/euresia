# Laboratoire missions V4.8 — lecture seule

Route admin existante : `/admin/v4-lab/mission`.

- Mode fictif V4.7, conservé par défaut : `/admin/v4-lab/mission`.
- Mode réel : `/admin/v4-lab/mission?mode=real`.
- Sélection : paramètre `run`, UUID d’une des 25 dernières missions terminées.

Le composant compact local reste commun aux deux modes. Aucun moteur candidat
n’est branché sur le parcours joueur. Les deux CTA restent simulés.

## Données et frontières de sécurité

`lib/admin/mission-lab-v4.ts` est `server-only`. `requireAdminV1()` est appelé
avant validation, création du client administratif et lecture métier. Les erreurs
d’autorisation/redirections ne sont pas interceptées par la récupération métier.
La table `admin_members_v1` limite les rôles à `owner` et `admin` (contrainte
vérifiée dans le schéma réel). Aucun nouveau point d’accès public ni composant
client de chargement n’est créé. Aucun cache partagé entre utilisateurs.

Vérification du schéma réel réalisée en lecture seule le 16 octobre 2026 :

| Source | Données utilisées |
| --- | --- |
| `mission_runs` | Identifiant, propriétaire interne, mission, date de fin, compteurs enregistrés ; statut `completed` uniquement |
| `missions` | Titre et description éditoriale actuels |
| `chapters → themes → domains` | Domaine via les clés étrangères réelles de la mission et des connaissances |
| `profiles` | Pseudo uniquement ; aucun email ni donnée d’authentification |
| `attempts` | Connaissance, difficulté enregistrée, correction booléenne, date ; mission **et** utilisateur filtrés |
| `knowledge_nodes` | Titre, difficulté de base actuelle, importance, explication éditoriale actuelle |
| `user_knowledge_states` | Maîtrise, confiance, état, revues, dates actuelles ; utilisateur **et** connaissances sélectionnées filtrés |
| `xp_events` | Montant filtré par mission, utilisateur et événement `mission_completed` |

Les noms affichés et explications restent du texte React échappé. Aucun
`answer_payload`, solution, corrigé d’interaction ou contenu d’authentification
n’est demandé. Les identifiants servent uniquement aux relations et à la
sélection administrateur, jamais aux libellés de recommandation.

La liste est bornée à 25 missions. Les tentatives sont bornées à 500 : si la
mission dépasse cette limite, une erreur explicite remplace toute estimation
tronquée. Données éditoriales/états/XP indisponibles : avertissements et absence
d’estimation, jamais remplacement par des valeurs inventées. Les compteurs
de mission ne sont pas reconstruits à partir des tentatives.

## Sens des estimations et limites historiques

Le résultat `correct_answers / total_answers` est celui de la mission historique.
La maîtrise est celle de l’état **courant**, observé au chargement. Le candidat 3
est exécuté sans modifier ses formules, uniquement sur les connaissances
distinctes associées aux tentatives de la mission et encore exploitables.
Ce résultat n’est ni un score global de joueur ni une mesure de tout le domaine.

Les difficultés des tentatives sont affichées telles qu’enregistrées. Le calcul
sur l’état courant utilise la difficulté éditoriale actuelle et l’importance
actuelle du nœud, pas un mélange présenté comme un instantané historique.

Le score candidat / 1000 est masqué sous une fiabilité de 0,35, comme V4.7.
La maîtrise brute par connaissance appartient au modèle courant (échelle 0–1,
affichée en pourcentage), avec sa confiance enregistrée, distincte de la fiabilité
du candidat V4. Cette maîtrise brute est aussi masquée sous une confiance de 0,35
ou si une valeur manque. Ni confiance ni fiabilité ne sont des probabilités
statistiquement étalonnées.

Chaque résultat réel affiche **« Maîtrise actuelle estimée »** et
**« Évolution non reconstituable »**. Aucun appel au constructeur de delta V4
n’est effectué dans le mode réel, aucun résultat avant/après n’est inventé.
`user_rating_history` existe, mais ses instantanés de rating du modèle précédent
ne constituent pas les états de connaissances avant/après exigés par V4.

Les suggestions utilisent `recommendReviewsV4` à la date d’observation, avec
les états et échéances actuels. Elles sont explicitement expérimentales ; les
explications sont celles du catalogue actuel, pas nécessairement celles vues
au moment de la mission. Aucun lancement de révision.

## XP : faits immuables, sans attribution

`xp_events.mission_run_id` est unique dans le schéma réel. Un événement positif
unique, associé à la bonne mission et au bon utilisateur, est une source fiable.
Le montant est repris tel quel, y compris les anciens montants.

En l’absence d’événement, en cas d’erreur, de doublon ambigu ou de montant invalide :
**« XP non disponibles »**. Une absence ne prouve pas un gain nul : cooldown,
ancien parcours ou finalisation partielle ne peuvent être distingués sans fait
supplémentaire. Aucun appel à `ensure_mission_completion_xp_v1` ou à une fonction
de synchronisation/réparation de récompenses n’est effectué.

`player_reward_events_v1` enregistre des faits de progression/badges, sans lien
fiable et unique de montant XP par mission. Ne pas appeler
`getPendingRewardEventsV1` pour une lecture : il synchronise et écrit les récompenses.

## Validation locale

```text
node scripts/test-admin-mission-lab-v4.mts
node scripts/test-admin-access-v1.mts
npm run test:v4:shadow
npm run test:v4:candidate3
npm run check:local
npm run build
npm run dev
```

Le test V4.8 exécute le vrai chargeur sur un transport en mémoire qui interdit les
mutations. Il vérifie owner/admin, refus visiteur/joueur, filtrage utilisateur,
projections sans secrets/réponses, résultats et XP non recalculés, bornes, données
incomplètes, anciennes missions, masquage, rendu des états vide/erreur et maintien
du mode fictif. La vérification navigateur authentifiée reste distincte de ces
tests : l’aperçu isolé ne remplace pas une session administrateur réelle.

### Résultats de vérification de cette livraison

Le 16 octobre 2026, les quatre commandes demandées (`test:v4:shadow`,
`test:v4:candidate3`, `check:local`, `build`) et les tests ciblés V4.8/admin
se terminent avec succès. Les fixtures fictives et leur constructeur de preuves
restent identiques à V4.7.

Un script local isolé a exécuté le chargeur sur la base configurée : 25 missions
retournées, sélection d’une seconde mission confirmée, lectures des connaissances,
états et XP réussies. Son transport interdit toute méthode autre que GET/HEAD ;
seuls des GET ont été observés. La clé privée est absente du HTML rendu et des
fichiers JavaScript statiques produits par le build.

L’aperçu des composants a été contrôlé à 390, 768 et 1440 px dans les deux modes :
1, 2 et 3 colonnes, sans débordement horizontal. Le sélecteur change de valeur et
les explications éditoriales se déplient. Les liens/formulaires effectuent des
lectures GET. Les visites HTTP anonymes du mode fictif, du mode réel et d’une
sélection invalide redirigent vers la connexion (307).

Limite : le contrôle visuel/data utilise un harnais local avec autorisation
simulée ; les contrôles de rôles sont testés séparément avec le vrai garde sur
transport en mémoire. Aucun parcours navigateur avec un compte administrateur
réel ou un compte joueur réel n’a été exécuté. Les captures et le harnais sont
dans `.next`, ignoré par Git ; aucune route de contournement n’est ajoutée.

## Avant tout branchement sur le parcours joueur

1. Capturer des états immuables des connaissances avant et après mission : maîtrise,
   confiance, compteurs et dates, identifiant d’utilisateur/de mission, version de
   modèle, horodatage et ordre des événements. Garantir l’idempotence et l’atomicité.
2. Conserver les versions de catalogue, difficultés/importance et preuves de réponse
   utilisées dans chaque estimation. Un état courant ne suffit pas à un rejeu fiable.
3. Enregistrer explicitement la décision XP (montant et motif d’un éventuel zéro),
   sans déduire un zéro de l’absence d’événement.
4. Valider la pertinence pédagogique et les seuils d’affichage du candidat sur des
   observations adéquates, avant toute affirmation de progression aux joueurs.
5. Prévoir une API limitée au joueur authentifié, avec contrôle d’appartenance,
   absence de données d’autres joueurs et exclusion des solutions attendues.
6. Tester navigation et recommandations avec une session réelle autorisée, puis le
   refus d’un compte ordinaire ; définir les garde-fous avant de rendre les CTA actifs.

Aucune migration, écriture de score/XP, activation V4, action GitHub, publication
ou déploiement ne fait partie de cette livraison locale.
