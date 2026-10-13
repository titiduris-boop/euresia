# Culture G V2 — Versionnement et conditions de publication

**Publié le 13 octobre 2026.** Migration appliquée à `ishxjyxupdjooiundlfq`, catalogue `culture-g-v2-f67f6a8af8591ee4` actif, serveur compatible sur https://euresia.vercel.app, PR #64 fusionnée. Les dix tables joueurs contrôlées sont inchangées. [Rapport actuel et preuves](PASSATION_PUBLICATION_CULTURE_G_V2.md). L’architecture ci-dessous décrit le code publié ; les listes de conditions et photographies d’accès décrivent leur état avant publication et sont désormais satisfaites.

**Actualisation après accord utilisateur :** la revue générale V2 et les 92 comparaisons sont approuvées sans réserve (« J'ai revu les questions c'est bon tu peux valider »), avec empreintes exactes dans `CULTURE_G_V2_HUMAN_APPROVAL.json`. La CLI Vercel est connectée à `titiduris-5419` et le projet `euresia` est confirmé. L’utilisateur choisit une recette Supabase éphémère GitHub Actions, sans branche facturée. `content-v2-browser.yml` prépare ce contrôle ; sa réussite reste requise. La preview protégée redirige encore vers le SSO, sans désactivation de protection. Les mentions de revue ou de connexion attendues plus bas décrivent l’état précédent et sont remplacées par cette actualisation. La PR reste Draft jusqu’aux contrôles techniques ; aucune publication n’a été effectuée.

## Architecture implémentée

Les UUID d’interactions et de connaissances restent identiques. `interaction_versions_v2` conserve, par catalogue, l’énoncé, les options, le type, la difficulté, la solution privée et la correction. Les versions et présentations sont protégées contre UPDATE/DELETE. Les tables privées activent RLS et ne donnent aucun accès aux rôles navigateur.

La migration capture les interactions et solutions actives dans `legacy-v1`, sous verrou et dans la même transaction que l’ajout des références aux parcours. Les anciennes missions, sessions et analyses reçoivent `legacy-v1` ; les anciennes tentatives restent inchangées, avec référence de version nulle. Les nouveaux parcours choisissent le pointeur actif. Les missions d’une session déjà commencée héritent du catalogue de cette session, même si leur démarrage a lieu après la bascule.

Le correcteur conserve ses règles et utilise désormais la solution du catalogue du parcours. Une présentation autonome reçoit un identifiant appartenant à son joueur. Une ancienne page autonome sans cet identifiant utilise `legacy-v1`. Une référence de version absente ou étrangère échoue ; elle n’est jamais remplacée par une solution active.

Après la première activation V2, la base exige qu’une nouvelle tentative porte la version explicitement résolue par le serveur. Le marqueur `requires_versioned_writes` devient irréversible, y compris lors d’un rollback éditorial. Les anciens onglets continuent de fonctionner avec le serveur compatible, qui fournit leur version V1 ; un ancien déploiement dépourvu de ce protocole ne peut plus enregistrer de résultat calculé avec une solution active différente. Le contrôle prend un verrou partagé sur le pointeur et se sérialise avec l’activation. Les anciennes tentatives ne sont pas modifiées. Les sondes SQL couvrent le déploiement ancien avant activation, son refus après activation et rollback, ainsi que le maintien des écritures V1 explicitement versionnées.

Le runner recharge les questions du parcours après son démarrage, avant affichage. Cette lecture est nécessaire car le rendu de la page peut précéder une activation. Les diagnostics anciens et les nouvelles analyses affichent aussi la version du parcours. Les solutions restent exclusivement côté serveur.

Un onglet de mission ancien qui n’a pas encore démarré peut également conserver un rendu V1. Le nouveau runner annonce le protocole 2. La base refuse la création d’un parcours V2 avec un ancien protocole ; l’API renvoie une demande de rechargement (409). Une reprise V2 depuis un ancien client est refusée de la même manière. Les parcours et sessions V1 restent reprenables. Les tests couvrent explicitement ces cas et l’immutabilité du protocole enregistré.

Les duels conservent leurs instantanés publics et privés existants ; leur création verrouille le pointeur avant la sélection. Pour les défis, l’unicité devient date/catalogue. Un joueur ayant commencé ou terminé le défi du jour retrouve toujours son parcours ; un joueur qui le commence après activation reçoit le nouvel instantané. Le verrou par joueur/date empêche deux démarrages sur des catalogues différents.

`CONTENT_VERSIONING_V2=1` active ces lectures applicatives. Le réglage reste désactivé par défaut. **Ne pas activer un catalogue V2 tant que le code compatible et ce réglage ne sont pas vérifiés dans tous les environnements servant des joueurs.**

## Publication et rollback

`stage_content_release_v2` stocke un catalogue complet, incluant les interactions legacy. Le second appel compare le manifeste et toutes les images ; une différence est refusée. Les identifiants, types et difficultés sont vérifiés avant insertion.

`activate_content_release_v2` verrouille le pointeur, compare chaque champ actif à la version attendue, puis projette énoncés et solutions et change le pointeur dans une seule transaction. Les créations de parcours utilisent un verrou partagé sur le même pointeur. Aucun parcours ne peut enregistrer un catalogue intermédiaire.

Le rollback est une activation de l’ancien catalogue, après la même comparaison stricte. Il ne supprime ni les versions V2 ni les présentations, parcours ou réponses créés entre-temps. Un parcours V2 conserve ses questions V2 après rollback. Une restauration générale en production serait inappropriée : elle pourrait écraser de nouvelles activités.

Le script `prepare-content-release-v2.mjs` prépare hors ligne les 923 images avant/après, dont les 900 cibles et les interactions des 20 fiches legacy. Les 59 ajouts de sources sont stockés dans le catalogue préparé puis insérés par la transaction d’activation. Les références supplémentaires existantes sont conservées ; une URL déjà présente avec des champs différents fait échouer la transaction. Un rollback conserve ces références factuelles ajoutées. Le plan reste explicitement non publiable tant que les contrôles de publication manquent. Les images complètes sont conservées hors Git.

L’isolement et les verrous s’appuient sur la [documentation PostgreSQL 17](https://www.postgresql.org/docs/17/transaction-iso.html). Les droits navigateur et les solutions privées suivent les recommandations de [RLS Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Preuves et limites

Le test HTTP utilise le véritable correcteur : même réponse à une ancienne et une nouvelle version, correction différente, reprise de mission, premier résultat conservé, refus d’une présentation étrangère et absence de solution dans la réponse publique.

Le test PostgreSQL rejoue les migrations réelles dans un conteneur PostgreSQL 17 sans réseau. Il simule 18 missions et un diagnostic ouverts avant migration, les sessions parentes, les présentations, défis et duels ; contrôle les droits, immutabilité, reprises, idempotence, attente réelle de verrou, rollback et conservation des données d’apprentissage. Deux archives natives sont restaurées dans des bases distinctes avec `pg_restore`.

La sauvegarde du 13 octobre est issue d’une seule instruction SQL en lecture seule, donc d’un instantané MVCC cohérent des neuf tables. **Cette sauvegarde réelle a maintenant été reconstruite puis restaurée nativement dans deux PostgreSQL locaux isolés, avec comparaison exacte de chaque ligne et de tous les champs**, dates et précision incluses. Les 923 versions V2 et 59 sources ont ensuite été activées localement : 320 fiches conservées, 504 sources, second appel idempotent et rollback réussis. Les preuves figurent dans `CULTURE_G_V2_RESTORE_PROOF.json` ; aucune donnée joueur n’était incluse.

Docker reste indisponible sur ce poste, mais PostgreSQL portable 17.11 a été téléchargé depuis l’archive EDB référencée par le [site PostgreSQL officiel](https://www.postgresql.org/download/windows/). Le serveur de test était limité à `127.0.0.1:55464`, sans service système, et a été arrêté après les tests. Les binaires, bases et archives restent sous `.editorial-backups`, hors Git. Aucune connexion de test ne pointe vers Supabase. La CI conserve PostgreSQL 17 éphémère avec Docker.

Les 92 décisions sont documentées dans `CULTURE_G_V2_GRADING_DECISIONS.md` et son manifeste. La revue générale V2 et les 92 comparaisons sont approuvées sans réserve dans `CULTURE_G_V2_HUMAN_APPROVAL.json`, avec empreintes exactes. Les sources du catalogue ne sont pas toutes déclarées réouvertes pour cette revue. L’accord UNESCO `answer_kind: date` → `name` reste tracé séparément.

## Travail requis avant toute écriture en production

1. Conserver l’accord humain et vérifier que les empreintes du plan correspondent exactement aux 92 comparaisons approuvées.
2. Achever la recette complète GitHub Actions dans le Supabase local éphémère choisi par l’utilisateur. L’identité CLI Vercel, le projet ciblé et l’accès navigateur protégé sont vérifiés.
3. Renouveler la sauvegarde cohérente dans la fenêtre de publication et réutiliser la procédure de restauration vérifiée ; la photographie actuelle ne prouve pas l’absence de changements ultérieurs.
4. Refaire dry-run et comparaison stricte avec les images approuvées, incluant les sources.
5. Vérifier le schéma et toutes les politiques sur les données réelles en lecture seule, puis appliquer uniquement la migration validée.
6. Déployer le code compatible V1/V2, activer et vérifier le réglage en V1 avant toute bascule de contenu. Tenir compte des anciennes requêtes encore en vol et des instances de code antérieures.
7. Activer la V2, contrôler 300/900 et les 20 legacy, ainsi que les résultats historiques et l’activité concurrente ; garder le rollback éditorial disponible.

Le nouveau contrôle réel en lecture seule relève **19 missions et 2 diagnostics en cours**, avec zéro duel ouvert. Ces compteurs peuvent évoluer avec l’activité des joueurs ; la migration fige tous les parcours existants, sans limite de nombre. `CULTURE_G_V2_PLAYER_INTEGRITY_BEFORE.json` conserve uniquement compteurs et empreintes, sans exporter les lignes des joueurs. Il ne constitue pas une comparaison après publication ; les nouvelles activités peuvent légitimement modifier ces empreintes.

La PR #64 reste Draft jusqu’à la recette technique. Ni fusion, ni écriture Supabase, ni publication de production n’a été effectuée pendant cette phase. La connexion CLI Vercel et la revue humaine sont acquises. L’accès à la preview est désormais confirmé : quatre pages contrôlées dans un navigateur mobile avec OIDC limité à l’origine, HTTP 200, aucune erreur JavaScript ni débordement horizontal (`CULTURE_G_V2_VERCEL_ACCESS.json`). La protection reste active.
