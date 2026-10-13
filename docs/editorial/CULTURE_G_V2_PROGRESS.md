# Eurésia — Suivi Culture G V2

**Actualisation du 13 octobre après accord :** revue humaine générale V2 et 92 comparaisons approuvées sans réserve, liées aux empreintes dans `CULTURE_G_V2_HUMAN_APPROVAL.json`. Connexion CLI Vercel `titiduris-5419` confirmée, projet `euresia` vérifié. L’utilisateur choisit une recette isolée GitHub Actions sans branche Supabase facturée. La PR reste Draft pendant cette recette ; aucune écriture Supabase ou publication n’a eu lieu. Les mentions d’approbation ou de connexion absentes ci-dessous décrivent l’étape précédente.

État du **13 octobre 2026**, après reprise du commit `bb73a44ba84e0a91b2dee4744ebfc5d4e241c992`. Réécriture achevée à `6cc8b45` ; correction de métadonnée UNESCO autorisée dans `545681c`. Branche `content/culture-g-editorial-v2`, PR #64. **Catalogue entièrement couvert côté Git ; versionnement préparé et testé ; publication bloquée par la revue et la recette.**

Les reprises sont préparées et vérifiées avec assistance IA. La revue humaine V2 et les 92 comparaisons sont approuvées dans `CULTURE_G_V2_HUMAN_APPROVAL.json`. Les anciens statuts `editorial_review.approved` ne constituent pas cette nouvelle revue. La PR reste Draft pendant la recette technique.

## Sécurisation technique du 13 octobre

Les 92 comparaisons de notation sont documentées avant/après dans `CULTURE_G_V2_GRADING_DECISIONS.md` et son manifeste : 75 cibles courtes changées, une reformulation équivalente (externalité), une cible QCM changée et 15 assertions vrai/faux avec vérité différente. L’utilisateur a autorisé uniquement la correction `answer_kind: date` → `name` d’UNESCO, sans changer ses variantes. Les approbations globales des 92 cas restent absentes.

Le [versionnement](CULTURE_G_V2_VERSIONING.md) conserve les UUID, versions privées immuables et catalogues des parcours, y compris sessions parentes, diagnostics, duels, défis et anciens onglets. Les 59 sources s’ajoutent dans la transaction d’activation. Le réglage applicatif reste désactivé par défaut ; aucune migration ni activation Supabase n’a été exécutée.

Une sauvegarde réelle cohérente des neuf tables éditoriales a été restaurée nativement dans PostgreSQL portable 17.11 isolé, avec comparaison exacte de toutes les lignes. Le plan réel de 923 versions et ses 59 sources a été activé deux fois puis annulé localement : 320 fiches conservées et zéro doublon. [Preuve de restauration](CULTURE_G_V2_RESTORE_PROOF.json). Les tests SQL synthétiques couvrent également concurrence, immutabilité, droits et conservation de l’activité récente lors du rollback.

Le contrôle réel en lecture seule relève 19 missions et 2 diagnostics en cours à la dernière photographie. Les nouvelles activités ne sont ni supprimées ni recalculées. La CLI Vercel et l’accès OIDC à la preview sont vérifiés ; la recette V2 isolée GitHub Actions reste nécessaire avant publication.

## Avancement

| Domaine | Fiches reprises | Total | Questions couvertes | Restant |
| --- | ---: | ---: | ---: | ---: |
| Sport | 39 | 39 | 117 | 0 |
| Économie | 42 | 42 | 126 | 0 |
| Histoire | 45 | 45 | 135 | 0 |
| Sciences | 46 | 46 | 138 | 0 |
| Arts & Culture | 44 | 44 | 132 | 0 |
| Géographie | 42 | 42 | 126 | 0 |
| Politique & Institutions | 42 | 42 | 126 | 0 |
| **TOTAL** | **300** | **300** | **900** | **0** |

Ces chiffres mesurent la couverture des fiches reprises, pas 900 changements littéraux d’énoncés ni une approbation humaine. Trois énoncés Arts ont été conservés ; le catalyseur Sciences déjà terminé est préservé intégralement.

## Dernière reprise

- Géographie : dix fiches et trente énoncés/corrections, en lots de huit protégées puis deux fiches avec apports Mathis ; commits `446fdde` et `3a88243`.
- Institutions : 42 fiches et 126 énoncés/corrections, en sept lots de six ; `813f995`, `851ce74`, `3e6cfad`, `2af4ec8`, `e6eb7f4`, `0a4dffd`, `19999d0`.
- Audit final : correction du QCM Impressionnisme et de deux corrections Diversification, variantes UNESCO réellement équivalentes, suppression d’un doublon de variante ajouté ; `6cc8b45`.
- Un test de profil attendait l’ancienne URL interne. `68ab0ce` vérifie désormais l’URL canonique existante `/jeu/profil`, sa redirection et sa réécriture, sans modifier le jeu ni retirer une vérification des badges.

Les réponses correctes, types, difficultés, slugs et identifiants de la reprise depuis `bb73a44` sont conservés. Les solutions ne sont cependant **pas toutes identiques à celles actives en Supabase**, en raison de changements plus anciens.

## Revues et protections

Les [revues Histoire](CULTURE_G_V2_HISTORY_REVIEW.md), [Sciences](CULTURE_G_V2_SCIENCE_REVIEW.md), [Arts](CULTURE_G_V2_ARTS_REVIEW.md), [Géographie](CULTURE_G_V2_GEOGRAPHY_REVIEW.md) et [Institutions](CULTURE_G_V2_INSTITUTIONS_REVIEW.md) documentent sources et réserves. Le [rapport final](CULTURE_G_V2_FINAL_REVIEW.md) rassemble les conditions de publication.

Les sept manifestes historiques V2 couvrent les 50 fiches originales : Sport 6, Économie 6, Histoire 8, Sciences 8, Arts 8, Géographie 8, Institutions 6. Les nouveaux manifestes ont été écrits avant les modifications protégées. Comparaisons exactes, états initiaux, contrôles des métadonnées et sondes de mutations sont conservés dans `test-content-model-v2.mts`.

Les tests intégrés couvrent **157 cas Histoire, 204 Sciences, 308 Arts, 46 Géographie et 241 Institutions**. Le test de diagnostic utilise le catalogue réel dans trois simulations de 10 puis 30 questions : sept domaines, niveaux initiaux 1–2 et aucune répétition de groupe de connaissances entre les étapes. Ce sont des simulations avec slugs, pas les plans de joueurs en production.

L’audit transversal examine les 900 interactions : aucun énoncé exactement dupliqué, aucun préambule scolaire détecté, aucune correction « Réponse attendue » restante. Il ne prouve pas l’absence de tous les doublons sémantiques. Les sources et champs pédagogiques comparés aux trois branches Mathis sont tous conservés ; leurs interactions sont raccourcies et reformulées avec les nuances recensées dans les revues.

## Validation technique

Le [journal de validation](CULTURE_G_V2_VALIDATION.json) conserve chaque commande et code de sortie. Trente suites locales de contenu, correction, diagnostic, fiches pédagogiques, missions, sessions, amis, identité, duels, défis, progression, scores et badges passent. Lint, TypeScript et build de production passent également. La synchronisation ciblée testée est simulée ; le plan d’import est hors ligne.

Audit qualité : **0 erreur, 30 avertissements, 714 informations**. Les avertissements portent sur des variantes apparemment redondantes ; ne pas les supprimer en bloc. Certaines variantes, notamment `Joule` et `unesco`, restent nécessaires avec les catégories sensibles à la casse.

Docker est absent localement : le test PostgreSQL diagnostic annonce `SKIP` (code 0) ; celui des duels échoue avant connexion avec `Local Docker required` (code 1). **Les deux suites ont ensuite réussi en CI GitHub isolée le 13 octobre** : [diagnostic](https://github.com/titiduris-boop/euresia/actions/runs/38363464228), [duels](https://github.com/titiduris-boop/euresia/actions/runs/38363464171). La nouvelle CI Duels réutilise les tests existants et leur comparateur historique exact, sans retirer d’assertion. Aucun test SQL n’a été exécuté sur la production. La restauration et le versionnement du contenu restent, eux, à tester avant publication.

## Supabase et Vercel : autorisation et blocages

Les dernières instructions de l’utilisateur **autorisent** synchronisation et publication après vérification des prérequis. Elles remplacent l’ancienne interdiction de principe, mais imposent un arrêt en cas de différences de bonnes réponses, de risque pour les historiques, de sauvegarde/restauration non vérifiée ou d’approbation obligatoire manquante.

Le projet Supabase identifié est `ishxjyxupdjooiundlfq`. Le [dry-run](CULTURE_G_V2_SUPABASE_DRY_RUN.json) compare les contenus et sources actifs aux 300 fiches Git :

- 320 fiches physiques, 923 interactions et solutions ; les 300/900 attendues sont déjà présentes, avec 20 fiches anciennes hors catalogue à conserver.
- Zéro création de fiche ou interaction, zéro suppression ; 898 interactions à modifier, 59 sources à ajouter et 18 références supplémentaires à conserver.
- **92 conflits de notation** : 76 cibles de réponses courtes différentes, 15 valeurs vrai/faux et une option QCM correcte différente.
- Sauvegarde locale des neuf tables éditoriales, empreinte SHA-256 et relecture JSON vérifiées. Sauvegarde hors Git dans `.editorial-backups/` ; restauration PostgreSQL non testée et aucune sauvegarde des joueurs revendiquée.
- 18 missions et un diagnostic en cours observés. Le correcteur lit encore les solutions courantes pour ces parcours : une mise à jour directe pourrait noter une question ancienne avec une solution nouvelle.

**Aucune écriture Supabase ni synchronisation réelle effectuée.** Préparer un versionnement compatible, revoir les 92 conflits et tester sauvegarde/restauration sur PostgreSQL local avant d’envisager une transaction de publication. Un rollback Vercel seul ne remettrait pas la base dans son état antérieur.

L’intégration GitHub/Vercel existante produit des prévisualisations. Le connecteur Vercel renvoie 403 pour l’équipe `titiduris-5419` ; la CLI n’a pas d’identifiants. Aucune fusion, promotion ou publication de production effectuée. L’accès, la revue humaine et les contrôles PostgreSQL doivent être rétablis avant publication ; voir le rapport final pour l’URL et les contrôles CI du dernier push.
