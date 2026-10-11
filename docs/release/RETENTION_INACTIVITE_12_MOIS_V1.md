# Eurésia — Conservation des données : 12 mois après inactivité

Statut : décision de principe confirmée le 11 octobre 2026 ; suppression automatisée non mise en service.

## Règle approuvée

- Les données personnelles liées au compte et au jeu seront effacées après 12 mois sans activité du joueur.
- La date de création du compte n'est pas le point de départ.
- L'activité inclut une connexion ou une action volontaire dans le jeu depuis un compte authentifié.
- Un renouvellement automatique de session en arrière-plan ne compte pas.
- Une reprise d'activité repousse l'échéance de 12 mois.

## Constat en base (lecture seule, 11/10/2026)

- 12 comptes Auth, aucun âgé de plus de 12 mois selon la dernière activité d'authentification disponible.
- La table public.profiles ne contient pas de colonne de suivi de dernière activité.
- auth.users.last_sign_in_at ne couvre pas le jeu effectué sous une session prolongée.
- league_memberships et league_point_events ont des liens vers auth.users SANS ON DELETE CASCADE et peuvent bloquer une suppression de compte.
- duels.challenger_id et duels.opponent_id comportent ON DELETE CASCADE : supprimer un compte effacerait également des duels partagés avec un joueur actif.
- Les tentatives, missions, duels, classements, récompenses, profils, historiques et sauvegardes imposent une politique de suppression complète.

## Chantiers techniques avant toute suppression

1. Créer par migration validée un suivi serveur fiable de la dernière activité ; l'utilisateur ne doit jamais choisir son horodatage ni modifier celui d'un autre compte.
2. Vérifier les actions de connexion, mission, défi et duel, avec écriture limitée et exclusion des tâches de fond.
3. Reconstituer prudemment l'activité des comptes existants à partir des événements observables ; ne jamais supposer qu'une absence de ligne de jeu signifie inactivité.
4. Cartographier les clés étrangères et conserver les historiques des joueurs actifs : anonymiser les références croisées avant toute suppression de l'ancien compte.
5. Prévoir la suppression du compte Auth et des données personnelles côté serveur uniquement, avec privilèges minimaux ; ne jamais exposer de clé admin au client.
6. Définir le traitement des journaux et des sauvegardes ainsi que l'exécution des demandes d'effacement anticipées.
7. Concevoir un simulateur en lecture seule, une sauvegarde et un test avec deux comptes de démonstration (dont un duel partagé).
8. Choisir éventuellement un avertissement préalable au joueur ; décision séparée.
9. N'activer une tâche de purge réelle qu'après validation spécifique, tests et contrôle des effets sur les autres joueurs.

## Hors périmètre de la PR #59

Aucune migration, purge, tâche Cron ou modification des comptes Supabase n'est autorisée dans ce chantier de pages publiques. La politique figure dans la notice en indiquant que son automatisation reste à faire.
