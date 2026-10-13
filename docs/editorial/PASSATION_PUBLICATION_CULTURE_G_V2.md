# Eurésia — Publication Culture G V2 et passation

État vérifié le **13 octobre 2026**, après activation à **14:12:30 UTC (16:12 à Paris)**. Ce document remplace la photographie du 12 octobre dans `PASSATION_CULTURE_G_V2.md`.

## Résultat

**Les 300 fiches et 900 questions V2 sont publiées.** Les sept domaines sont terminés : Sport 39, Économie 42, Histoire 45, Sciences 46, Arts 44, Géographie 42, Institutions 42. Il n’y a pas de lot éditorial restant à reprendre.

- Production : https://euresia.vercel.app
- Déploiement : https://euresia-iumnlbqs6-titiduris-5419.vercel.app — `dpl_3M7Sa8rTChWjCBULN16EPeFYkxtR`, READY, protection Vercel conservée.
- Preview du code validé : https://euresia-k8gdx4izn-titiduris-5419.vercel.app
- [PR #64](https://github.com/titiduris-boop/euresia/pull/64) fusionnée le 13 octobre à 14:07:38 UTC, après sortie de Draft et CI vertes.
- Commit fusionné et checkout déployé : `733861cf11121c4fe1b68b7bb75d92ebe9ecf843`.
- Tête de PR validée : `9a00501c84d553625078ac04f0c7d306c7992099`.
- Branche de travail conservée : `content/culture-g-editorial-v2`. Les preuves finales sont poussées uniquement sur cette branche ; aucun push direct vers main.

Le déploiement automatique n’apparaissait pas après fusion. Le commit exact a donc été déployé par CLI depuis un worktree propre et isolé, sans copie des secrets locaux. L’empreinte de son arbre applicatif correspond à celle testée : `e025e400baacf363de78163b1d40b41ddcb0e2a6c06fddfd06fc429e8ad3ab01`. Les métadonnées GitHub du déploiement CLI n’indiquent pas de SHA ; la référence repose sur le checkout vérifié et son transfert, pas sur un champ hébergé inventé.

## Décisions de notation et revue

Les **92 comparaisons** sont approuvées par l’utilisateur : « J'ai revu les questions c'est bon tu peux valider ». L’accord est lié aux empreintes exactes dans [la validation humaine](CULTURE_G_V2_HUMAN_APPROVAL.json). Aucun accord supplémentaire n’a été supposé.

Les cas comprennent 75 nouvelles cibles de réponse courte, une reformulation avec variante équivalente (externalité), un changement de cible QCM et 15 nouvelles assertions vrai/faux avec vérité différente. Les variantes et effets du correcteur sont détaillés dans [les décisions](CULTURE_G_V2_GRADING_DECISIONS.md) et le JSON voisin. UNESCO `answer_kind: date` → `name` a été autorisé séparément ; ses variantes ont été conservées. Aucun conflit de notation ne reste sans décision.

Les 900 questions n’ont pas été réécrites une seconde fois pendant la sécurisation. Empreinte du catalogue publié : `f67f6a8af8591ee4984c7d799b3c64efca715439939cb8f6fd4e54f5f119204f`.

## Versionnement et opérations Supabase

Projet actif : `ishxjyxupdjooiundlfq`. La migration [20261013080035_interaction_catalog_versions_v2.sql](../../supabase/migrations/20261013080035_interaction_catalog_versions_v2.sql) a été appliquée avec l’outil de migration, puis les 923 images V1 capturées ont été comparées exactement au plan approuvé.

`interaction_versions_v2` conserve énoncé, propositions, solution et correction par catalogue. Les anciens parcours, sessions parentes et diagnostics restent `legacy-v1`. Les anciens résultats ne sont jamais recalculés. Les nouveaux parcours utilisent `culture-g-v2-f67f6a8af8591ee4`. Les défis et duels conservent leurs instantanés et la version de leur parcours. Les présentations autonomes appartiennent à leur joueur ; leurs solutions restent privées.

La V2 a d’abord été stockée sans activation. Le serveur compatible a ensuite été déployé avec `CONTENT_VERSIONING_V2=1`, vérifié par une connexion réelle et une requête authentifiée qui distingue l’API active de sa réponse désactivée. L’activation a projeté questions, solutions et 59 sources dans une transaction, avec contrôle des changements concurrents. Les appels et étapes sont tracés dans [les gates](CULTURE_G_V2_PUBLICATION_GATES.json) et [le reçu](CULTURE_G_V2_PUBLICATION_RECEIPT.json).

Contrôle exact après publication : **320 fiches physiques, 923 interactions, 1 846 versions immuables, 504 sources**. Les 300/900 cibles et 20 fiches legacy sont conservées. Tous les champs des fiches et les 445 sources antérieures sont inchangés ; les 59 sources prévues sont ajoutées, sans suppression. [Preuve catalogue](CULTURE_G_V2_PUBLICATION_CATALOG_AFTER.json).

Après activation, `requires_versioned_writes` reste vrai, y compris après rollback. Un ancien serveur sans référence explicite de version ne peut plus enregistrer une tentative ; les anciens onglets servis par le code compatible restent V1. **Ne pas rétablir un ancien code sans versionnement ni désactiver le réglage après publication.** Un rollback éditorial utilise `activate_content_release_v2` avec le catalogue actif attendu et `legacy-v1` comme cible ; il conserve versions et nouvelles activités. Ne pas restaurer globalement la base active. Aucun rollback réel n’a été déclenché en production.

## Sauvegarde et intégrité joueurs

Sauvegarde du **13:53:45 UTC**, neuf tables éditoriales, une seule instruction MVCC. SHA-256 : `17052f854ba76554f673835f1b055b6d4289c9cc2046746aba4c62fcbb5267f6`. Elle a été reconstruite, archivée avec `pg_dump` et restaurée dans une autre base PostgreSQL 17.11 isolée, avec comparaison de chaque ligne et champ. Le plan réel y a été activé deux fois et annulé. [Preuve de restauration](CULTURE_G_V2_RESTORE_PROOF.json). Binaires, archives et sauvegardes restent dans `.editorial-backups`, exclus de Git ; aucune sauvegarde de données joueurs n’est revendiquée.

Les empreintes des dix tables contrôlées avant/après sont identiques : tentatives, XP, séries et événements, ligues et points, ratings de domaine/globaux, historique de ratings et états de connaissances. **617 tentatives, 96 événements XP et 890 entrées de ratings historiques sont inchangés.** Les 19 missions et 3 diagnostics en cours restent V1 ; aucune ancienne tentative ne reçoit de nouvelle métadonnée de version. [Avant](CULTURE_G_V2_PUBLICATION_PLAYER_BEFORE.json), [après](CULTURE_G_V2_PUBLICATION_PLAYER_AFTER.json). Ces constats sont une photographie ; une activité ultérieure peut légitimement changer les compteurs.

Un seul compte distinct a vérifié la production : connexion, API versionnée, présentation V2 réelle et refus d’accès aux quatre tables privées par anon et authenticated. Aucune réponse de jeu, aucun score ni progression de test n’a été enregistré. Ses sessions ont été révoquées ; le profil de test et ses présentations restent conservés. Aucun identifiant de joueur, cookie, mot de passe ou secret n’est publié dans les preuves.

## Vérifications

| Contrôle | Résultat |
| --- | --- |
| Catalogue, qualité, correcteur, diagnostics, missions, sessions, amis, identité, duels, défis, scores et badges | 32 suites locales PASS ; commandes détaillées dans `CULTURE_G_V2_VALIDATION.json` |
| Historiques et variantes | 50 fiches protégées ; Histoire 157, Sciences 204, Arts 308, Géographie 46, Institutions 241 cas PASS |
| Lint, TypeScript, build | PASS ; build Vercel compatible réussi, 62 routes/pages recensées |
| PostgreSQL versionnement | CI PASS et PostgreSQL portable local PASS ; RLS/ACL, immutabilité, concurrence, anciennes sessions, idempotence, restauration et rollback |
| PostgreSQL diagnostic et duels | CI PASS ; Docker indisponible localement, donc leurs contrôles Docker locaux ne sont pas présentés comme exécutés |
| Navigateur V2 isolé | PASS sur la tête de PR : inscription, username, connexion, onboarding, diagnostic 10 questions, mission trois formats, correction/progression, défi 7 réponses, amis, duel 20 réponses, badges, pages privées/légales et mobile |
| Production minimale | PASS : connexion, réglage actif vérifié, pages publiques/mobile, présentation V2 et refus privé `42501` anon/authenticated ; aucune notation de test |
| Journaux du nouveau déploiement | 0 erreur observée sur la fenêtre contrôlée à partir de 14:10 UTC |

La recette complète utilise uniquement un Supabase local éphémère GitHub Actions, selon le choix utilisateur, sans branche Supabase facturée ni accès hébergé. [Run final navigateur](https://github.com/titiduris-boop/euresia/actions/runs/38409542331). La preuve détaillée du premier passage valide est dans [le rapport navigateur](CULTURE_G_V2_BROWSER_PROOF.json), avec le même arbre applicatif.

## Fichiers principaux et suite

Les changements concernent la migration, `lib/learning/content-version-v2.ts`, l’API des tentatives et des questions de mission, les démarrages de missions/diagnostics, leurs composants de questions, les scripts de préparation/publication et les tests PostgreSQL/navigateur. La navigation username a été corrigée pour terminer l’entrée dans l’application. Les documents `CULTURE_G_V2_*` recensent décisions, sources, protections et preuves ; le suivi et cette passation décrivent la publication actuelle.

Les contrôles automatiques conservent **30 avertissements de qualité**, notamment des variantes normalisées proches. Ils ne bloquent pas les tests ; leur présence et les éventuels doublons sémantiques restent des points d’observation éditoriale. Toutes les pages de la bibliographie ne sont pas déclarées réouvertes dans cette session. Aucun problème technique bloquant ou décision humaine manquante n’est connu au terme de la publication. La fenêtre de contrôle des logs est courte et ne constitue pas une surveillance permanente.

Pour une nouvelle conversation : vérifier Git, les nouveaux commits et le pointeur actif avant toute modification ; lire cette passation, le suivi, la charte et les manifestes. **Ne pas rejouer la migration, les anciens imports ou une activation avec une sauvegarde ancienne.** Les travaux postérieurs devront préserver toutes les versions, activités et contributions. Il n’y a plus de domaine à terminer ; toute nouvelle modification éditoriale demandera un nouveau catalogue versionné et les contrôles correspondants.

Deux rejets automatiques ont été résolus sans contournement : attente de réussite des CI de la nouvelle tête avant migration ; preuve API de `main` non protégée, sans règle de revue obligatoire, avant fusion. La revue humaine utilisateur était déjà enregistrée. Aucun `--admin`, désactivation de test, de RLS ou de protection Vercel n’a été utilisé.
