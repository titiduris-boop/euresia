# Eurésia UX V1.2 — Profil et Progression unifiés

## Périmètre (sans changement de scoring ni migration)
- Une seule page publique `/jeu/profil` pour suivre le niveau XP, la régularité, le Score de culture (Candidate 4 si activé), l'historique comparable, les sept domaines, les statistiques, les badges et l'analyse approfondie.
- Le tableau de bord reçoit la même `getPlayerProgressionV1()` request-cached que le service de badges via `getProfileDashboardV12()`. Les résultats V0.1 ne sont pas artificiellement convertis en V4 et aucun montant n'est recalculé dans la vue.
- Anciennes routes `/jeu/progression` : redirection temporaire explicite vers `/jeu/profil`. Les anciennes routes protégées et les liens sont conservés.
- Quatrième destination de navigation principale : **Profil**, avec son pictogramme. Ligue et Social restent accessibles dans Plus (mobile) et la barre desktop pendant la période de transition.
- Historique et explique « À propos de ce score » préservés via `GlobalRatingHistory`. Sept domaines compacts et cliquables : `DomainEvolutionList compact`.
- Les dix badges restent visibles (verrouillés et débloqués) et **leurs critères historiques restent inchangés**.
- La carte d'analyse approfondie et la bannière de sécurisation du profil invité restent intactes.
- Statistiques fiables : Sessions Express terminées (RPC badges), connaissances découvertes, maîtrisées selon la maîtrise existante, amis, duels et victoires.
- **Score moyen défi quotidien : moyenne arithmétique des points des sept derniers défis terminés** (ou moins, selon l'historique disponible), pas une moyenne sur la vie du joueur. Si l'API est indisponible, affiche « — », pas une valeur inventée.
- **Temps actif** et relance hebdomadaire du diagnostic non instrumentés : reporter à V1.3, ne pas afficher une estimation artificielle.
- Accès direct aux amis et aux duels, sans déplacer le moteur social ni supprimer Ligue.

## Validation
- Tests de non-régression V1.2 : `scripts/test-profile-dashboard-v12.mts`, `test-profile-badges-v1.mts`, `test-diagnostic-profile-v1-6.mts`, plus toute la chaîne V4/UX V1.1 dans le `prebuild`.
- Fonctionnalités protégées : sélection des 7 domaines, 10 badges, XP et historique, carte d'analyse, navigation profil, récompenses, session anonyme sécurisable et liens de partage.
- Aucun changement de table, RLS ou données utilisateur.
- Branche dédiée `feat/ux-v12-unified-profile-progression`; la fusion/publi au domaine de production n'est **pas** automatique tant que V4.15 + V1.1 ne sont pas synchronisées.
