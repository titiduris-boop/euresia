# Eurésia — Bilan final Culture G V2 et état de publication

**Actualisation du 13 octobre après accord :** la revue générale et les 92 comparaisons de notation sont approuvées par l’utilisateur, sans réserve, dans `CULTURE_G_V2_HUMAN_APPROVAL.json`. La CLI Vercel est connectée au compte propriétaire du projet `euresia`. La recette complète passe désormais par un Supabase éphémère GitHub Actions, conformément au choix utilisateur ; la preview reste protégée. Les mentions de revue humaine absente et de CLI non connectée ci-dessous sont historiques. La recette technique reste nécessaire : aucune écriture Supabase, fusion ou publication de production n’a été effectuée.

Reprise des 12 et 13 octobre 2026, depuis `bb73a44`. **300/300 fiches, 900/900 questions couvertes côté Git. Publication non effectuée.** Ce document sert de point de reprise ; les autorisations les plus récentes permettent la synchronisation et le déploiement, sous les conditions de sécurité fixées par l’utilisateur.

**Complément technique du 13 octobre :** le versionnement V1/V2 est maintenant implémenté et testé localement et en CI isolée. Les 92 décisions avant/après sont dans `CULTURE_G_V2_GRADING_DECISIONS.md`. Une nouvelle sauvegarde cohérente, obtenue en une seule instruction SQL de lecture, a été restaurée réellement avec PostgreSQL portable : voir `CULTURE_G_V2_RESTORE_PROOF.json`. Le plan réel de 923 versions et 59 sources a été activé deux fois et annulé uniquement dans cette base locale. Le détail actuel et les conditions restantes figurent dans `CULTURE_G_V2_VERSIONING.md`, qui complète les limites historiques décrites plus bas.

L’utilisateur a approuvé la correction du champ UNESCO `answer_kind: date` → `name`, sans nouvelle réécriture d’énoncé ou modification de variantes. Cet accord ne vaut pas approbation globale des 92 changements. Le contrôle réel le plus récent relève 19 missions et 2 diagnostics en cours ; aucun résultat n’a été modifié en production. Aucun identifiant CLI Vercel n’a encore été trouvé. La PR demeure Draft et la publication reste suspendue à la revue humaine et à la recette authentifiée.

## Travail enregistré

Les dix dernières fiches Géographie et les 42 fiches Institutions sont terminées : **52 fiches, 156 énoncés et corrections supplémentaires**, en deux lots Géographie et sept lots Institutions. Les apports pédagogiques et sources Mathis sont conservés. Les types, niveaux, slugs, options correctes, booléens et réponses canoniques du commit initial de reprise sont inchangés.

Les manifestes Géographie (8 historiques) et Institutions (6 historiques) ont été écrits avant les modifications. Les sept manifestes V2 couvrent désormais les 50 historiques et conservent comparaisons exactes et sondes de mutation.

Les revues [Arts](CULTURE_G_V2_ARTS_REVIEW.md), [Géographie](CULTURE_G_V2_GEOGRAPHY_REVIEW.md) et [Institutions](CULTURE_G_V2_INSTITUTIONS_REVIEW.md) complètent les rapports Histoire et Sciences. Les tests de variantes correspondants sont intégrés au test du catalogue. Trois simulations de diagnostic utilisent les 300 fiches, avec 10 questions faciles puis 30 approfondies et sans répétition des groupes de connaissances.

L’audit a aussi corrigé la formulation du QCM Impressionnisme, les variantes UNESCO et deux corrections Diversification devenues longues ou génériques après une réconciliation antérieure. La correction Économie conserve la distinction entre risque spécifique et risque de marché ; [l’AMF](https://www.amf-france.org/fr/diversification) confirme le rôle de la diversification. Aucun champ de notation n’a été changé par ces corrections finales.

Dernier commit éditorial : **`6cc8b455a30beb2b74a04bbc323166a84cc764d0`**. Les commits suivants concernent les preuves, outils de lecture seule et documents. Le fichier JSON de validation contient aussi l’empreinte du catalogue effectivement testé, pour distinguer le contenu des modifications documentaires ultérieures.

## Contrôles effectués

| Contrôle | Résultat |
| --- | --- |
| Structure | 300 fiches, 900 interactions, zéro erreur |
| Modèle et historiques | 50 originaux protégés ; mutations non autorisées refusées |
| Correction sémantique | Histoire 157, Sciences 204, Arts 308, Géographie 46, Institutions 241 cas réussis |
| Audit transversal | Aucun énoncé exactement dupliqué, préambule scolaire détecté ou correction « Réponse attendue » restante |
| Comparaison des branches Mathis | Aucun manque dans les sources et champs pédagogiques comparés |
| Qualité | 0 erreur, 30 avertissements, 714 informations |
| Suites locales | 30 réussies : contenu, correcteur, diagnostics, missions, sessions, fiches, amis, identité, duels, défis, progression, scores et badges |
| Lint / TypeScript / build | Réussis ; 61 pages générées par le build |
| PostgreSQL diagnostic | Local : `SKIP`, code 0 ; CI isolée : réussite |
| PostgreSQL duels | Local : code 1, Docker absent ; CI isolée : réussite |

Le [journal JSON](CULTURE_G_V2_VALIDATION.json) donne les commandes, codes de sortie et preuves locales. Les [contrôles de publication](CULTURE_G_V2_RELEASE_CHECKS.json) consignent les résultats CI complémentaires. Le test de synchronisation ciblée est simulé ; le plan d’import est hors ligne. Les tests SQL n’ont pas été remplacés par des tests en production.

Le 13 octobre, les suites [Diagnostic PostgreSQL](https://github.com/titiduris-boop/euresia/actions/runs/38363464228) et [Duels PostgreSQL](https://github.com/titiduris-boop/euresia/actions/runs/38363464171) ont réussi sur `2d19984`, dans des conteneurs PostgreSQL 17 éphémères. La nouvelle CI Duels fournit le commit historique `695b05d` conservé dans la PR archivée #29 et ripgrep, requis par les tests existants. Elle ne change pas leurs assertions. Le journal SQL confirme l’immuabilité, les contrôles de concurrence et l’égalité exacte des données d’apprentissage avant/après les duels. Cela ne constitue pas un test de restauration du catalogue de production.

Un test des badges attendait `/protected/profile`, alors que le changement d’URL `e0ab91a` utilise `/jeu/profil`. Le commit `68ab0ce` adapte les assertions à cette URL et vérifie aussi la redirection et la réécriture. Il ne supprime aucun contrôle des badges ni ne modifie l’application.

Les avertissements portent sur des variantes normalisées de façon similaire. Certaines restent nécessaires avec un `answer_kind` sensible à la casse, comme les unités Sciences et l’UNESCO. La présence de 900 questions couvertes ne prouve ni une approbation humaine ni l’absence de tout doublon sémantique. Le [rapport automatique](CULTURE_G_V2_FINAL_AUDIT.json) inclut la bibliographie du catalogue ; toutes ses pages ne sont pas déclarées réouvertes dans cette session.

## Supabase : comparaison réelle, aucune synchronisation

Projet identifié : **`ishxjyxupdjooiundlfq`**, concordant avec la configuration locale et le document de réconciliation production. L’application lit ses questions et solutions dans Supabase ; le déploiement du code seul ne mettrait pas les questions à jour.

Le [dry-run détaillé](CULTURE_G_V2_SUPABASE_DRY_RUN.json) est effectué par un script qui ne réalise que des lectures distantes :

- 320 fiches physiques et 923 interactions/solutions. Les 300 fiches et 900 interactions du catalogue Git existent déjà ; **20 connaissances legacy** supplémentaires sont à préserver.
- **0 création de fiche/interaction, 898 interactions à modifier, 0 suppression**. Les champs pédagogiques des fiches correspondent déjà à Git ; les sources nécessitent 59 ajouts, avec 18 références supplémentaires conservées.
- **92 conflits de notation** : 76 réponses courtes dont la nouvelle cible n’est pas acceptée par la solution active, 15 valeurs vrai/faux différentes et une option correcte QCM différente.
- Ces différences sont héritées de réécritures/réconciliations antérieures à `bb73a44`. Exemples : arc-boutant → vitraux, récitatif → air, 1972 → UNESCO ; le QCM mix énergétique passe de l’option `b` à `c` par rapport à la base active. Elles ne sont ni ignorées ni « corrigées » en modifiant la notation en production.

Sauvegarde éditoriale locale : `.editorial-backups/culture-g-v2-2026-10-12T21-07-39-636Z.json`, neuf tables. Empreinte vérifiée par relecture : `8db467633cd197bb759b7a50983a2929a659697e461679ee908f2ae9e54b2d8c`. Les sauvegardes sont exclues de Git. Ce contrôle vérifie la copie JSON, **pas une restauration PostgreSQL**, ni une sauvegarde des données des joueurs. Les lectures de tables sont successives ; cette copie ne constitue pas un instantané transactionnel de publication.

Les clés étrangères relient interactions et connaissances aux tentatives, états de connaissances, étapes de missions, diagnostics et défis. **18 missions et un diagnostic en cours** ont été observés, sans données personnelles extraites. Le correcteur de `/api/attempts` charge `interaction_solutions` au moment de répondre ; les duels possèdent leurs propres instantanés, mais cela ne protège pas automatiquement les missions ou diagnostics.

Une mise à jour directe risquerait donc de corriger une ancienne question avec une nouvelle solution. Conformément aux conditions d’arrêt explicites de l’utilisateur, **aucun import, upsert, UPDATE, DELETE, migration ou synchronisation réelle n’a été exécuté**. Aucun compte, score, rating ou historique n’a été recalculé.

## Procédure nécessaire avant toute publication

1. Faire examiner les 92 conflits, avec anciens/nouveaux énoncés, options et solutions ; distinguer changement de cible, reformulation inversée et erreur réelle. Une réponse ne doit pas être rendue fausse pour garder artificiellement un booléen ancien.
2. Préparer un versionnement compatible qui fige les énoncés, options, corrections et solutions utilisés par les parties déjà créées ou questions déjà présentées. Conserver les UUID et références existants ; ne pas réaffecter les tentatives ni modifier leurs résultats. Les nouveaux parcours doivent sélectionner explicitement la version publiée.
3. Tester ce mécanisme et la restauration sur PostgreSQL local avec Docker, y compris concurrence, questions présentées, missions interrompues, diagnostics et défi du jour. Aucun schéma de versionnement n’a été appliqué à la production pendant cette reprise.
4. Refaire une sauvegarde cohérente et le dry-run dans la fenêtre de publication. Définir les images avant/après et les empreintes attendues ; arrêter si un contenu a changé entre préparation et transaction.
5. Publier seulement les champs éditoriaux autorisés, de manière transactionnelle et idempotente, sans supprimer les 20 legacy ni toucher les historiques. Vérifier les 300/900 ciblées et les indicateurs d’intégrité avant/après.
6. Pour un retour arrière, vérifier que les lignes correspondent encore à l’image publiée, puis restaurer uniquement les champs éditoriaux par leurs IDs dans une transaction. Ne pas lancer une restauration générale qui écraserait une activité joueur récente. Tester cette procédure avant le premier changement réel.
7. Coordonner la publication du code avec celle du contenu. **Un rollback Vercel seul ne restaure pas Supabase.**

Les scripts d’import actuels mettent à jour les interactions et solutions par requêtes successives ; ils ne fournissent pas à eux seuls une transaction et un gel des parties en cours. Le script de synchronisation Questions claires V1 est lié à une ancienne branche et ne doit pas servir à publier automatiquement la V2.

## GitHub et Vercel

Branche : `content/culture-g-editorial-v2` ; [PR #64](https://github.com/titiduris-boop/euresia/pull/64), conservée **Draft**. L’utilisateur a confirmé que la revue humaine n’est pas encore réalisée. Les statuts hérités ne sont pas remplacés par une approbation inventée.

L’intégration GitHub/Vercel existante crée des prévisualisations de cette branche. L’équipe/projet indiqués par ses statuts sont `titiduris-5419/euresia`. Le connecteur Vercel a renvoyé **403** pour cette portée ; la CLI n’a pas d’identifiants et son attente de connexion a été annulée. Les paramètres de production et variables Vercel ne sont donc pas prétendus vérifiés.

Les endpoints de règles et protection GitHub ont également renvoyé 403 avec une restriction liée au plan du dépôt privé. Cela ne permet pas de déclarer que la branche est dépourvue de protection ; aucune règle n’a été contournée.

Dernier déploiement Production repéré dans l’historique GitHub avant le push final : `b5480c98f9df1241687cdd627b525c16a4602f2c`, [URL du déploiement existant](https://euresia-6812yu7lw-titiduris-5419.vercel.app). **Ce n’est pas une nouvelle publication de la V2.** La recette authentifiée avec les nouvelles questions, le contrôle mobile et les logs Vercel restent à effectuer lorsque l’accès sera disponible et les autres prérequis satisfaits.

Une prévisualisation du contenu final a été créée automatiquement : [euresia-m4p86eeo5](https://euresia-m4p86eeo5-titiduris-5419.vercel.app), commit `e04f015`. Le statut Vercel transmis à GitHub est `SUCCESS`. Les cinq requêtes GET (accueil, connexion, inscription, confidentialité et mentions légales) ont toutes renvoyé **302 vers le SSO Vercel**. Aucun identifiant CLI, jeton OIDC ou projet local lié n’est disponible ; aucune protection n’a été désactivée. Cela ne valide pas les parcours applicatifs ni l’affichage mobile. Les déploiements documentaires suivants sont consultables dans la PR.

La prévisualisation associée aux contrôles SQL réussis sur `2d19984` est [euresia-1tit5bnhp](https://euresia-1tit5bnhp-titiduris-5419.vercel.app). Son statut GitHub/Vercel est réussi ; elle n’a pas fait l’objet d’une recette authentifiée. Les preuves figurent dans `CULTURE_G_V2_RELEASE_CHECKS.json`. Les derniers changements après ce SHA sont documentaires.

Les URL et résultats CI du push final sont à consulter dans la PR et le compte rendu de fin de session. Aucune fusion vers `main` ni promotion de production n’a été effectuée.

## Reprise recommandée

Commencer par relire ce bilan, les revues de domaine et le dry-run. Vérifier Git avant d’agir pour préserver les contributions ultérieures. Les tâches restantes portent sur **la revue humaine, le versionnement et la recette de publication**, pas sur une nouvelle campagne de 52 fiches. Rétablir l’accès Vercel et Docker, résoudre les conflits de notation, puis appliquer les conditions de publication déjà autorisées par l’utilisateur. Ne pas demander une nouvelle autorisation de principe pour Supabase/Vercel ; arrêter seulement une opération dont les prérequis restent insatisfaits.
