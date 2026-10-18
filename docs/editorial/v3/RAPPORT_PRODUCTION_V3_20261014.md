# Mise en production Culture G V3 — 14 octobre 2026

## Déploiement vérifié

- Vercel projet `euresia`, déploiement production `dpl_D87w4P69zVcU1acV85ec2YHPBBWq`, commit `e912e70cc517fe7465cae8157a442d04dd91feab`, statut **READY**, alias `euresia.vercel.app`, `aliasError=null`.
- La variable serveur `CONTENT_CATALOG_V3=1` a été créée pour production et preview. `CONTENT_VERSIONING_V2` existait déjà en production.
- Base Supabase `ishxjyxupdjooiundlfq` : release activée via `culture_g_v3_staging.activate_application('culture-g-v2-f67f6a8af8591ee4','culture-g-v3-1a211cb333447f7f')`.
- SQL post-activation : pointeur `culture-g-v3-1a211cb333447f7f`, 900 versions V3, 300 nœuds, 900 interactions via vue `selection_interactions_v3`, 923 versions V2 conservées, 20 profils et 415 tentatives présents.

## Limite de vérification

Le build Vercel et l'état SQL sont vérifiés. Le contrôle HTTP public depuis l'environnement de travail a échoué pour impossibilité de résoudre le DNS ; cela ne démontre pas une panne du site. Une recette navigateur de connexion, diagnostic, mission, défi du jour et duel sur le domaine de production reste à exécuter. Ne pas annoncer « E2E production PASS ».

## Procédure de rollback (à exécuter uniquement si anomalie)

1. Relever l'état actif et le déploiement Vercel courant.
2. Basculer sous verrou `select culture_g_v3_staging.activate_application('culture-g-v3-1a211cb333447f7f','culture-g-v2-f67f6a8af8591ee4');` (le mécanisme préserve les versions et tentatives existantes).
3. Vérifier `content_activation_v2`, 923 versions V2 et l'absence d'erreurs applicatives ; si nécessaire restaurer le déploiement Vercel précédent via Vercel.
4. Ne pas supprimer les 900 versions V3 ni les enregistrements historiques.

Ce fichier documente l'activation effective, à distinguer des documents antérieurs de préparation de migration.
