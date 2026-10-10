# Eurésia — Validation éditoriale assistée et publication du catalogue 300

**Date : 10 octobre 2026 — PR #55 — branche `content/mathis-195-knowledge-v1`**

## Origine et périmètre

- 105 fiches historiques déjà approuvées, non modifiées par la PR.
- 195 fiches nouvelles : 186 fiches Mathis préparées, 9 connaissances alternatives remplaçant 9 doublons.
- 300 fiches canoniques dans Git. Le total physique de la base Supabase peut être supérieur à 300, car 20 fiches legacy avec historiques joueurs doivent être préservées.
- Les 195 nouvelles fiches sont marquées `approved` avec `reviewed_by = ChatGPT - revue editoriale assistee IA Euresia` et `reviewed_at = 2026-10-10`. **Ceci représente une validation assistée par IA explicitement tracée, et non une signature de relecteur humain.**

## Contrôles éditoriaux réalisés

- Comparaison des 52 rapprochements initiaux : 9 doublons retirés et remplacés ; les 10 recouvrements restants ont été différenciés pédagogiquement.
- Cinq réserves factuelles principales revues et corrigées (atome et hydrogène-1, nage libre, scrutiny majoritaire, microbiote/microbiome, terminologie du montage).
- Les 195 nouvelles fiches contiennent chacune trois interactions `QCM`, `TRUE_FALSE`, `SHORT_ANSWER` ; variantes, solutions et corrections ont été contrôlées structurellement.
- Certaines questions sont volontairement reprises en reconnaissance (QCM) puis en rappel libre. Ce **n'est pas** un doublon de connaissance distincte mais une répétition entre modalités d'apprentissage ; leur variété pédagogique pourra encore être améliorée.
- Sources et liens : l'audit HTTP automatisé sur l'état avant correction a trouvé 143 fiches sur 195 avec une URL directement accessible, 40 fiches dont l'accès n'était pas déterminable (souvent HTTP 403/429), et 16 fiches où un lien au moins renvoyait 404/410. Les 16 liens cassés ont été remplacés par des références documentaires ciblées. L'audit est **un contrôle d'accessibilité, pas une certification de chaque paragraphe**.
- Les sources pertinentes ont été consolidées par domaine, et les références commerciales ou hors sujet identifiées ont été retirées. Pour plusieurs éditeurs, les protections automatisées empêchent la lecture directe ; cela ne garantit pas la validité de chaque URL.

## Contrôles techniques de publication à obtenir

- [ ] GitHub Actions vert sur SHA final *après* changement de statuts.
- [ ] 300 JSON et 900 interactions, aucune modification historique.
- [ ] Tests de validation, qualité, réponses courtes V1.6, modèle de mission, lint et plan d'import hors ligne verts.
- [ ] Vérification des missions (learning card + compréhension + réactivation + challenge).
- [ ] Merge main et déploiement Vercel réussi.
- [ ] Import Supabase **uniquement des 195 slugs nouveaux**, sans écrasement des 105 historiques ni des 20 legacy.
- [ ] Vérifications SQL post-import des 195 missions et 780 étapes attendues, ainsi que des tests de l'application.

## Conservation des données de production

Référence : `docs/content/MATHIS_300_SUPABASE_RECONCILIATION.md`. Les 20 fiches legacy validées et leurs tentatives/diagnostics/missions sont conservées. Le décompte **300 connaissances canoniques** n'impose pas de supprimer les lignes legacy.

## Avertissement de traçabilité

Le statut `approved` représente la revue éditoriale assistée de ce lot. Il n'y a pas de garantie de lecture humaine indépendante ni de vérification documentaire exhaustive pour chaque phrase. L'équipe du projet pourra déclencher un audit externe plus poussé sans interrompre la jouabilité.
