# Eurésia — Suivi Culture G V2

**État publié le 13 octobre 2026 : 300/300 fiches et 900/900 questions V2 actives en production.** La PR #64 est fusionnée à `733861cf11121c4fe1b68b7bb75d92ebe9ecf843`. Le serveur compatible est déployé sur https://euresia.vercel.app avec le versionnement activé. Les 92 décisions approuvées sont publiées dans un nouveau catalogue immuable ; les parcours existants restent V1. Les dix tables joueurs contrôlées ont des empreintes identiques avant/après. Lire [le rapport de publication et de passation](PASSATION_PUBLICATION_CULTURE_G_V2.md) pour les preuves actuelles. Les observations précédant la publication sont conservées plus bas comme historique.

Réécriture achevée à `6cc8b45` ; correction de métadonnée UNESCO autorisée dans `545681c`. Branche `content/culture-g-editorial-v2`, PR #64 fusionnée. Les contrôles de publication passent sur `9a00501`, avec le même arbre applicatif que le commit fusionné et le checkout de déploiement.

Les reprises sont préparées et vérifiées avec assistance IA. La revue humaine V2 et les 92 comparaisons sont approuvées dans `CULTURE_G_V2_HUMAN_APPROVAL.json`. Les anciens statuts `editorial_review.approved` ne constituent pas cette nouvelle revue. La recette complète a réussi dans GitHub Actions isolé, sans accès à la base hébergée.

## Sécurisation technique du 13 octobre

Les 92 comparaisons de notation sont documentées avant/après dans `CULTURE_G_V2_GRADING_DECISIONS.md` et son manifeste : 75 cibles courtes changées, une reformulation équivalente (externalité), une cible QCM changée et 15 assertions vrai/faux avec vérité différente. L’utilisateur a approuvé ces 92 cas et la revue générale ; la correction UNESCO `answer_kind: date` → `name` possède aussi sa trace distincte.

Le [versionnement](CULTURE_G_V2_VERSIONING.md) conserve les UUID, versions privées immuables et catalogues des parcours, y compris sessions parentes, diagnostics, duels, défis et anciens onglets. La migration est appliquée ; la transaction d’activation a publié les 923 projections, dont 900 cibles, et 59 sources. `CONTENT_VERSIONING_V2=1` est vérifié en production ; sa valeur par défaut reste désactivée dans le code. Les anciens serveurs sans protocole versionné ne peuvent plus enregistrer de tentative après activation.

Une sauvegarde réelle cohérente des neuf tables éditoriales a été restaurée nativement dans PostgreSQL portable 17.11 isolé, avec comparaison exacte de toutes les lignes. Le plan réel de 923 versions et ses 59 sources a été activé deux fois puis annulé localement : 320 fiches conservées et zéro doublon. [Preuve de restauration](CULTURE_G_V2_RESTORE_PROOF.json). Les tests SQL synthétiques couvrent également concurrence, immutabilité, droits et conservation de l’activité récente lors du rollback.

Le contrôle réel relève 19 missions et 3 diagnostics en cours avant/après publication, tous conservés en V1. Les dix tables joueurs contrôlées sont inchangées, dont 617 tentatives historiques. Le compte de vérification production n’a soumis aucune réponse ni changé de score ; ses sessions ont été révoquées. Les accès privés sont refusés aux rôles anon et authenticated ; zéro erreur apparaît dans les journaux contrôlés du nouveau déploiement.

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

Le [journal de validation](CULTURE_G_V2_VALIDATION.json) conserve chaque commande et code de sortie. Trente-deux suites locales de contenu, correction, diagnostic, fiches pédagogiques, missions, sessions, amis, identité, duels, défis, progression, scores et badges passent. Lint, TypeScript et build de production passent également. La synchronisation ciblée testée est simulée ; le plan d’import est hors ligne. La publication réelle utilise les RPC de versionnement, pas ces anciens scripts.

Audit qualité : **0 erreur, 30 avertissements, 714 informations**. Les avertissements portent sur des variantes apparemment redondantes ; ne pas les supprimer en bloc. Certaines variantes, notamment `Joule` et `unesco`, restent nécessaires avec les catégories sensibles à la casse.

Docker est absent localement : trois suites SQL du journal local ne sont pas exécutables avec Docker. Elles passent en CI GitHub isolée, dont les diagnostics et duels. Le versionnement et la restauration réelle passent aussi dans PostgreSQL portable 17.11 local. La recette complète utilise un Supabase local éphémère GitHub Actions ; aucun test SQL de mutation n’a été exécuté sur la production. Les contrôles post-publication sont des lectures et un smoke check avec compte distinct, sans tentative ni score.

## Supabase et Vercel : publication effectuée

Les dernières instructions de l’utilisateur **autorisent** synchronisation et publication après vérification des prérequis. Elles remplacent l’ancienne interdiction de principe, mais imposent un arrêt en cas de différences de bonnes réponses, de risque pour les historiques, de sauvegarde/restauration non vérifiée ou d’approbation obligatoire manquante.

Le projet Supabase est `ishxjyxupdjooiundlfq`. Le [dry-run avant publication](CULTURE_G_V2_SUPABASE_DRY_RUN.json) a établi :

- 320 fiches physiques, 923 interactions et solutions ; les 300/900 attendues sont déjà présentes, avec 20 fiches anciennes hors catalogue à conserver.
- Zéro création de fiche ou interaction, zéro suppression ; 898 interactions à modifier, 59 sources à ajouter et 18 références supplémentaires à conserver.
- **92 conflits de notation** : 76 cibles de réponses courtes différentes, 15 valeurs vrai/faux et une option QCM correcte différente.
- Sauvegarde cohérente des neuf tables éditoriales en une instruction MVCC, restaurée nativement avec comparaison exacte. Archive hors Git ; aucune sauvegarde des joueurs revendiquée.
- 19 missions et 3 diagnostics en cours, désormais conservés en V1 ; le correcteur compatible utilise la solution immuable du parcours.

Migration additive appliquée, V1 capturée et vérifiée, V2 stockée puis activée transactionnellement après déploiement compatible. Le contrôle après publication retrouve 320 fiches, 923 interactions physiques, 1 846 versions immuables et 504 sources. Les dix tables joueurs contrôlées sont inchangées. Un rollback éditorial conserve les parcours V2 et leurs résultats ; un rollback vers un ancien code sans versionnement serait incompatible avec le marqueur SQL irréversible.

PR #64 fusionnée après accord humain et CI vertes, sans règle d’approbation GitHub manquante ni contournement. Le commit fusionné `733861c` est déployé par CLI depuis un checkout isolé propre, sur `titiduris-5419/euresia`. Production : https://euresia.vercel.app ; preview validée : https://euresia-k8gdx4izn-titiduris-5419.vercel.app. La protection Vercel reste active. Le [rapport de publication](PASSATION_PUBLICATION_CULTURE_G_V2.md) recense les preuves et limites.
