# Eurésia V4.9.4 — Historique V0.1 et contrat des futurs snapshots

## Objectif

Apporter de la traçabilité aux missions existantes sans inventer de niveau
« avant » et sans réécrire les scores, XP, comptes ou résultats réels.

## Livré dans ce jalon

- Une route **nouvelle** : `/admin/v4-lab/history`.
- Autorisation `requireAdminV1()` sur le serveur **avant** l'utilisation du
  client privilégié Supabase ; aucun secret côté navigateur.
- Lecture bornée des 25 dernières missions terminées, de leurs enregistrements
  V0.1 dans `user_rating_history`, des titres et noms des domaines.
- Une vérification pure de cohérence : propriétaire, source, ordre des temps,
  version du modèle, valeurs, présence d'un global, unicité par domaine.
- Présentation explicite de l'état historique **après la mission uniquement**.
- Une simulation pure de l'interface d'un contrat futur « avant/après », qui
  ne se présente **jamais** comme une preuve historique authentifiée.
- Tests de non-régression ; audit SQL en lecture seule (facultatif).

Aucun autre fichier existant ne doit être remplacé. La navigation est accessible
directement en saisissant l'URL administrateur du nouveau laboratoire.

## Ce qui est volontairement impossible aujourd'hui

- Reconstituer avec certitude la maîtrise *juste avant* une mission ancienne.
- Calculer son delta V4 historique exact, faute de capture originale des
  paramètres, connaissances, versions et frontières d'événements.
- Traiter le snapshot après d'une mission A comme un `before` attesté de B.
- Attribuer une origine causale unique aux variations lorsqu'un même joueur
  a des sessions concurrentes, des retries ou un diagnostic entre deux missions.
- Certifier la calibration statistique de Candidate 4 ou V4.9.1.

Dans le laboratoire, `historicalDelta` et `before` sont **toujours `null`**
pour les lignes historiques V0.1. Même une source de qualité n'autorise pas
l'invention d'une ancienne mesure manquante.

## Contrat proposé pour des captures futures (NON DÉPLOYÉ)

Un futur dispositif de persistance devrait conserver, de façon append-only,
au moins :

1. `user_id`, `mission_run_id` et frontière (`before_first_answer`,
   `after_last_authoritative_answer`) ; idempotency key par combinaison ;
2. version du moteur et **empreinte immuable de ses paramètres** ;
3. horodatage serveur, ordre transactionnel ou jeton de révision autoritaire ;
4. résultat global **et** par domaine, maîtrise et indice interne distincts ;
5. empreinte de l'ensemble des tentatives et états ayant contribué au calcul,
   avec versions de contenu et contexte de réponse lorsqu'attestés ;
6. en cas d'écriture partielle : un statut explicite et une politique de
   réparation qui n'écrase jamais des preuves déjà actées ;
7. accès strict du propriétaire et accès administrateur contrôlé côté serveur,
   RLS/grants défensifs, audit des mutations et suppression cohérente lors de
   la fermeture d'un compte.

**Important :** `user_knowledge_states` est mis à jour dès la réponse.
Un mécanisme de « photo avant » ajouté après la fin de mission serait tardif.
Les frontières doivent être intégrées à la séquence autoritaire des tentatives,
avec traitement des doubles onglets, du diagnostic concurrent et des retries.
La transition vers la capture atomique nécessitera une revue dédiée du code de
`/api/attempts`, `/api/mission-runs/complete`, de la couche Postgres et des
verrous transactionnels (notamment le risque de double calcul).

La simple validité de deux objets JSON n'est pas une preuve d'atomicité :
`assessProposedSnapshotPairV494()` retourne toujours
`historicallyAttested=false` et `historicalDelta=null`.
Un exemple entièrement **synthétique** peut seulement afficher un delta de
simulation, isolé des historiques réels.

## Sécurité

- `server-only`, garde `requireAdminV1()` exécutée avant `createAdminClient()`.
- Limite 25 missions ; lecture de maximum 1 000 lignes d'historique liées à
  ces missions ; refus en cas de troncature au plafond.
- Aucune donnée personnelle brute dans la réponse (pas de `user_id`, email,
  réponse d'un joueur ni secret de configuration transmis au client).
- En cas de mismatch de propriétaire/source, **aucun score n'est publié** pour
  la mission concernée et le statut devient `integrity_error`.
- Aucun `.insert`, `.upsert`, `.update`, `.delete`, ni RPC Supabase.
- La page est non indexable et l'admin reste sous l'authentification serveur.
- Les politiques RLS existantes sur `user_rating_history` restent inchangées.

## Critères de recette

1. `node scripts/test-admin-scoring-history-v4-9-4.mts` passe.
2. `npm run check:local` et `npm run build` passent ; Next.js 16 n'a pas de
   `dynamic='force-dynamic'` dans cette page.
3. Admin : 25 dernières missions (tant qu'il en reste au moins 25),
   enregistrement global et domaines, message « Non reconstituable ».
4. Navigateur InPrivate avec joueur ordinaire : redirection vers `/jeu`, sans
   exposer les scores des autres joueurs.
5. Vérification mobile 390 et 768 px et desktop 1440 px ; aucun débordement.
6. Tests répétés : pas d'écriture en base ; aucune variation de l'XP, du KR
   V0.1 ou des journaux de mission ; limiter les tests à des lectures.

## Étape suivante proposée : V4.9.5

Faire valider le **contrat de capture** et un plan de migration Supabase/RPC
idempotente et transactionnelle, avec table dédiée et politiques RLS, sur un
environnement d'essai. Aucun DDL, aucune migration et aucune écriture de
production ne font partie de V4.9.4.
