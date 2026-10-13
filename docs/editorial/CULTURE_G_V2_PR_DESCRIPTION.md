Le catalogue Culture G V2 couvre désormais les **300 fiches et 900 questions** des sept domaines. Les dix dernières fiches Géographie et les 42 fiches Institutions ont été reprises en neuf lots validés, avec questions contextualisées, corrections courtes et variantes examinées. Les apports Mathis sont conservés ; les manifestes explicites couvrent les 50 fiches historiques et leurs contrôles de mutation.

Les nouvelles suites Arts, Géographie, Institutions et diagnostic sont intégrées au test du catalogue. Une correction ciblée du test de profil vérifie les URL publiques déjà introduites et leur correspondance avec les pages internes ; aucune fonctionnalité du jeu ni donnée joueur n’a été modifiée.

Validation locale sur le contenu `6cc8b45` :

- 30 suites réussies, dont correcteur, diagnostics 10/30, missions, sessions, amis, duels, défis, progression et badges.
- Lint, TypeScript et build de production réussis ; 0 erreur de contenu, 30 avertissements et 714 informations.
- 50 historiques toujours protégés ; 157 cas Histoire, 204 Sciences, 308 Arts, 46 Géographie et 241 Institutions réussis.
- Docker est absent localement (`SKIP` diagnostic, `Local Docker required` duels). Les deux suites ont ensuite réussi dans une CI GitHub PostgreSQL 17 isolée, sans aucun accès à la production. La nouvelle CI Duels fournit les prérequis des tests existants sans changer leurs assertions.

**La PR reste Draft : la revue humaine V2 n’a pas encore eu lieu.** Les anciens statuts `approved` ne constituent pas cette revue. Le suivi, les cinq revues de domaine et le bilan final distinguent couverture, contrôle automatisé et approbation humaine.

La synchronisation Supabase et la publication sont autorisées sous conditions, mais **n’ont pas été effectuées**. Le dry-run réel identifie 898 interactions à modifier, 59 sources à ajouter, aucune création de fiche/interaction ni suppression, et 20 fiches legacy à préserver. Il révèle **92 différences de notation** avec les contenus actifs, héritées des reprises antérieures ; 18 missions et un diagnostic en cours utilisent encore les solutions courantes. Un versionnement compatible et une restauration PostgreSQL testée sont nécessaires avant toute écriture.

La sauvegarde éditoriale locale est relue et vérifiée par empreinte, hors Git. L’accès Vercel est indisponible (connecteur 403, CLI sans identifiants). Aucun import, migration, recalcul des scores, fusion ou déploiement de production n’a été exécuté. L’intégration GitHub/Vercel existante demeure le mécanisme prévu pour les prévisualisations et la future publication.

Les contrôles Contenu, Diagnostic PostgreSQL, Duels PostgreSQL et la prévisualisation Vercel sont réussis sur `2d19984`, avec preuves dans `CULTURE_G_V2_RELEASE_CHECKS.json`. La prévisualisation reste protégée par le SSO Vercel : les requêtes publiques testées ne constituent pas une recette applicative authentifiée. La publication demeure bloquée par la revue humaine et les conditions de sécurité du contenu, même si ces contrôles techniques sont verts.

Documents de référence : `CULTURE_G_V2_PROGRESS.md`, `CULTURE_G_V2_FINAL_REVIEW.md`, `CULTURE_G_V2_VALIDATION.json`, `CULTURE_G_V2_RELEASE_CHECKS.json`, `CULTURE_G_V2_FINAL_AUDIT.json` et `CULTURE_G_V2_SUPABASE_DRY_RUN.json` dans `docs/editorial/`.
