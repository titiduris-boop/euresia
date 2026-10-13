La V2 couvre 300 fiches et 900 questions. Le dry-run relève 92 différences de notation avec le catalogue actif : sans version conservée, une ancienne mission pourrait afficher sa question V1 et recevoir la correction V2.

La PR ajoute des catalogues immuables et conserve la version des sessions, missions, diagnostics, défis, duels et présentations autonomes. Le correcteur utilise la version reçue ; les UUID et les résultats historiques restent conservés. Les anciens clients de mission demandent un rechargement avant de démarrer un parcours V2. L’activation projette questions, solutions et 59 sources dans une transaction, avec contrôle des modifications concurrentes et rollback conservant l’activité nouvelle.

Validation technique : 32 suites locales réussies, lint, TypeScript et build réussis ; protections des 50 historiques conservées. Les CI Contenu, Diagnostic PostgreSQL, Duels PostgreSQL et Versionnement PostgreSQL passent. La sauvegarde réelle des neuf tables a été restaurée nativement dans PostgreSQL 17.11 isolé, avec comparaison de chaque ligne. Le plan réel de 923 interactions / 320 fiches a été activé deux fois puis annulé localement, sans doublon ni perte.

L’utilisateur a approuvé la revue générale V2 et les 92 comparaisons ; cet accord est lié aux empreintes exactes dans `CULTURE_G_V2_HUMAN_APPROVAL.json`. L’accès à quatre pages de la preview Vercel est vérifié dans un navigateur mobile avec OIDC limité à l’origine, sans désactivation de protection.

La PR reste Draft pendant la recette complète navigateur. Le workflow `content-v2-browser.yml` utilise un Supabase local éphémère GitHub Actions, sans accès à la base hébergée. Ses 300 missions et son activation V2 par REST sont préparées ; les parcours de jeu restent à valider. Aucune migration Supabase, activation, fusion ou publication de production n’a encore eu lieu. La bascule attend la recette complète, une sauvegarde et un dry-run frais, puis le code compatible en production.

Références : `CULTURE_G_V2_VERSIONING.md`, `CULTURE_G_V2_GRADING_DECISIONS.md`, `CULTURE_G_V2_RESTORE_PROOF.json`, `CULTURE_G_V2_PREPARED_RELEASE.json`, `CULTURE_G_V2_VERCEL_ACCESS.json`, `CULTURE_G_V2_VALIDATION.json`.
