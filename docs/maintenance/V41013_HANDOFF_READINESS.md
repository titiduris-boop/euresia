# Eurésia V4.10.13 — Préparation du raccordement transactionnel

## Décision de sécurité

Le jeu officiel écrit les réponses dans PostgreSQL via Supabase (table public.attempts). Le prototype V4.10.9 conserve des preuves et réponses simulées dans un PostgreSQL Docker local jetable, schéma euresia_v496_lab. Les deux bases ne partagent aucune transaction de commit. **Le prototype ne doit ni recevoir des réponses réelles ni calculer un score officiel.**

V4.10.13 ne modifie ni la table attempts, ni la clôture des missions, ni les XP et classements. Il n'ajoute aucune migration Supabase et n'impose aucun abonnement payant. La migration des versions de contenu du 13 octobre interdit, à ce stade, qu'une tentative de mission ait un presentation_id : des réponses versionnées ne sont donc pas des preuves immuables de présentation.

## Fonctionnalité ajoutée

- Route séparée POST /api/admin/v41013-audit : JSON strict contenant uniquement missionRunId (UUID).
- Le contrôle n'est ouvert que dans la prévisualisation ou en développement avec V41011_COMPLETION_READONLY_PREVIEW=1. Le garde ferme systématiquement la production.
- Session obtenue via auth.getUser et vérification du rôle owner/admin. Seules les missions en cours appartenant à ce compte sont consultées.
- Requêtes bornées de métadonnées : mission_runs, mission_steps, attempts (sans answer_payload), interaction_versions_v2 (sans solution_payload).
- Réponse agrégée : nombre d'étapes, réponses versionnées, versions de catalogue retrouvées, références de présentation, doublons et incohérences de mission.
- Le bouton « Auditer le raccordement V4.10.13 » apparaît dans /admin/v4-lab/readiness/recette, sous l'inspection V4.10.12.

Le résultat mode=blocked est **inconditionnel** : même une mission contenant toutes ses réponses ne valide pas un transfert interbases. Tous les indicateurs d'écriture, de capture causale, de preuve transactionnelle et de scoring restent false. Une référence de présentation seule n'atteste pas l'affichage, les options ni leur ordre.

Les lectures Supabase sont séparées et ne sont pas un snapshot SQL unique : si le compte joue pendant l'audit, les nombres peuvent changer. L'audit est une mesure descriptive, non une preuve d'atomicité.

## Tests prévus

Depuis le dossier Eurésia sous PowerShell :

    git pull --ff-only origin feat/v410-scoring-readiness
    node --experimental-strip-types scripts/test-v41013-handoff-readiness.mts
    npm run check:local
    npm run build
    $LASTEXITCODE

Dans une prévisualisation privée, se connecter avec un administrateur de test, ouvrir une mission personnelle en cours et cliquer sur « Auditer le raccordement V4.10.13 ». Les chiffres agrégés s'affichent et l'activation V4 reste bloquée. En compte joueur ordinaire, la route doit refuser. Ne pas terminer une mission uniquement pour ce contrôle.

## Étapes avant un futur vrai shadow

1. Choisir une base PostgreSQL persistante accessible depuis Vercel ; pour limiter les dépenses, évaluer les capacités du projet Supabase gratuit existant **sans** migrer automatiquement ni modifier les données de production. Le Docker local demeure un banc de tests jetable.
2. Concevoir une instruction transactionnelle serveur unique qui enregistre la tentative officielle, l'identité de la présentation, sa version publique et son empreinte, ainsi que l'événement shadow. En cas d'échec d'une pièce, annuler la transaction entière.
3. Prévoir l'idempotence sous concurrence, les droits RLS, les vérifications de propriétaire et des preuves non forgeables. Tester toutes les erreurs injectées et les doubles soumissions.
4. Ajouter les snapshots fiables avant/après sans recréer rétroactivement les preuves absentes, puis calibrer le modèle sur un échantillon indépendant.
5. Ne préparer l'activation qu'après sauvegardes, restauration testée, validation propriétaire et contrôles sécurité. V0.1 reste officiellement utilisé jusque-là.

Ce chantier **ne déploie pas le nouveau moteur de progression** : il documente et mesure le blocage concret à lever sans risquer les joueurs.
