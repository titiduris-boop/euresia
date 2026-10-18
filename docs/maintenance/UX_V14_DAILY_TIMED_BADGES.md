# Eurésia — UX V1.4 : classement du défi et 30 badges supplémentaires

Date du gel : 18 octobre 2026. Branche : `feat/ux-v14-daily-ranking-30-badges`.

## Principes non négociables

- Les dix badges V1 d'origine, leurs clés historiques, conditions et images **ne sont pas supprimés ni réinterprétés**.
- Aucun changement du moteur XP, de l'attribution des médailles ou du scoring officiel V4.15.
- Aucun changement au classement V1.3/V1.4 utilisé par l'ancienne production : la nouvelle méthode est un RPC distinct, uniquement appelé depuis une version V1.4 dotée d'un flag.
- Aucune minuterie côté navigateur : durée dérivée des timestamps PostgreSQL de la partie achevée.

## Nouveaux badges (30)

| Catégorie | Clé | Nom | Critère exact |
|---|---|---|---|
| Sessions | `sessions-5` | Premiers élans | 5 sessions Express terminées |
| Sessions | `sessions-10` | Élan durable | 10 sessions Express terminées |
| Sessions | `sessions-25` | Rendez-vous du savoir | 25 sessions Express terminées |
| Sessions | `sessions-50` | Marathon des idées | 50 sessions Express terminées |
| Connaissances | `knowledge-75` | Collectionneur | 75 connaissances découvertes |
| Connaissances | `knowledge-100` | Cent savoirs | 100 connaissances découvertes |
| Connaissances | `knowledge-200` | Grand explorateur | 200 connaissances découvertes |
| Connaissances | `knowledge-300` | Encyclopédie | 300 connaissances découvertes |
| Régularité | `streak-14` | Deux semaines de feu | Record de 14 jours consécutifs |
| Régularité | `streak-21` | Habitude solide | Record de 21 jours |
| Régularité | `streak-30` | Un mois d'élan | Record de 30 jours |
| Régularité | `streak-60` | Inébranlable | Record de 60 jours |
| Niveaux | `level-10` | Décollage | Niveau 10 |
| Niveaux | `level-15` | En orbite | Niveau 15 |
| Niveaux | `level-20` | Haut sommet | Niveau 20 |
| Niveaux | `level-30` | Constellation | Niveau 30 |
| Duels | `duels-5` | Face-à-face | 5 duels terminés |
| Duels | `duels-20` | L'arène | 20 duels terminés |
| Duels | `duels-50` | Vétéran des duels | 50 duels terminés |
| Duels | `duel-wins-5` | Palmarès | 5 duels remportés |
| Duels | `duel-wins-15` | Tacticien | 15 duels remportés |
| Duels | `duel-wins-30` | Champion des idées | 30 duels remportés |
| Défi quotidien | `daily-1` | Premier défi | 1 défi terminé |
| Défi quotidien | `daily-7` | Sept défis | 7 défis terminés, non nécessairement consécutifs |
| Défi quotidien | `daily-30` | Trente défis | 30 défis terminés, non nécessairement consécutifs |
| Défi quotidien | `daily-100` | Cent défis | 100 défis terminés, non nécessairement consécutifs |
| Défi quotidien | `perfect-daily-1` | Sept sur sept | 1 défi parfait (7/7) |
| Défi quotidien | `perfect-daily-10` | Sans-faute confirmé | 10 défis parfaits |
| Défi quotidien | `daily-correct-25` | L'œil juste | 25 bonnes réponses aux défis |
| Défi quotidien | `daily-correct-100` | Précision remarquable | 100 bonnes réponses aux défis |

Tous les nouveaux badges sont attribués à partir de faits serveurs cumulés. Ils ne reposent pas sur l'estimation du score V0.1/C4, ni sur un état de maîtrise susceptible de régresser. Les nouveaux emblèmes sont des composants vectoriels avec code couleur par catégorie, ce qui évite de stocker trente fichiers d'images. Les dix anciennes illustrations restent utilisées.

Les nouvelles catégories sont navigables dans Profil, avec compteur débloqués/total et barre de progression pour chaque verrouillé.

## Départage du classement quotidien

- Lecture **la veille uniquement**, heure de Paris, filtre de finalisation complète (7 réponses), échéance à minuit Paris.
- Premier critère : nombre de réponses correctes, décroissant.
- Second : durée totale entre `started_at` et `completed_at` enregistrés par PostgreSQL, arrondie à la seconde supérieure, croissante.
- À résultats et durée identiques, rang partagé. Dans ce cas seulement, l'identifiant de run privé stabilise la sélection des dix sièges.
- Les pauses et délais réseau font partie de la durée : ce n'est **pas** une mesure du temps de réflexion actif.
- En cas de durée invalide, elle est affichée « Non mesuré » et classée après les temps disponibles à score identique.
- La médaille dépend uniquement des 7 réponses (Or 7, Argent 6, Bronze 4/5) ; pas des résultats du classement. Aucun XP ajouté par les badges.
- UI accessible : explication repliable, information « durée » dans le podium et le tableau, description adaptée aux ex æquo.

## SQL et sécurité

La migration `supabase/migrations/20261018130612_daily_challenge_timed_badges_v14.sql` est **déjà appliquée** à Supabase. Elle ajoute deux RPC privées et en lecture seule :

- `get_daily_challenge_yesterday_leaderboard_v1_5(uuid)` : rang temps+réponses, pseudonymes publics autorisés, résultat minimal.
- `get_profile_daily_badge_facts_v14(uuid)` : nombre de défis terminés avec 7 réponses, nombre parfaits, total de bonnes réponses.

Les anciennes tables, RPC et fonctions d'évaluation sont inchangées. Les deux nouvelles RPC sont `SECURITY DEFINER`, `search_path=''`, EXECUTE réservé à `service_role`, jamais à `anon` ni `authenticated`. Elles utilisent un identifiant de joueur résolu par le serveur authentifié, sans exposer un choix d'acteur au navigateur.

Vérification réelle après migration : participants identiques entre anciens et nouveaux lecteurs, chiffres de badges identiques au calcul indépendant sur les réponses, aucune donnée privée dans la réponse de classement, aucune modification des notes officielles V4.

## Tests

- `scripts/test-ux-v14-achievements.mts` (lancé dans `prebuild`) vérifie 40 clés uniques, 10 badges inchangés, seuils exacts des 30 nouveaux, états verrouillé/débloqué, catégories, accès clavier, absence de score V4 non comparable, publication des seuls champs autorisés.
- La suite historique `scripts/test-daily-challenge-leaderboard-v1-3.mts` est exécutée **dans le même prebuild**, avec le nouveau flag désactivé, pour garantir l'ancienne méthode.
- Tests V1.1 à V1.3 et V4.11 à V4.15 également présents dans `prebuild`, puis TypeScript et Next.js.
- SQL : une vérification réelle des permissions et des agrégations confirme l'isolation des RPC.

## Publication différée

**Ne pas fusionner indépendamment vers production.** V1.4 suit V1.3, qui suit V1.2, V1.1, puis V4.15. Le flag `V14_TIMED_DAILY_LEADERBOARD=1` s'applique uniquement à la preview V1.4 ; la production n'a pas ce flag et utilise son ancien endpoint.

La migration de données V1.3 (passations hebdomadaires) est elle aussi déjà appliquée, mais `V417_WEEKLY_DEEP_ANALYSIS=0` est impératif tant que la production utilise l'ancienne lecture « une seule analyse profonde ». La montée en production doit être coordonnée selon le document de gel.
