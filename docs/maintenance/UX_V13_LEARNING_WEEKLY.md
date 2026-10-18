# Eurésia UX V1.3 — Apprentissage et analyse approfondie hebdomadaire

## Périmètre
- Aide accessible dans Savoirs : les **trois états de maîtrise** et l'échéance de révision sont deux notions indépendantes ; détail des seuils V0 sans changer l'algorithme.
- Diagnostic profond : refaire trente questions inédites après **sept jours révolus depuis la DERNIÈRE fin**. La validation est faite sous verrou PostgreSQL, jamais par une date envoyée par le navigateur.
- Les runs terminés et leurs instantanés sont immuables. Les sessions interrompues se reprennent, sans reset. Le résultat présenté reste celui de la dernière analyse terminée.
- Réservations de connaissances : la sélection existante exclut **toutes les questions/nœuds/groupes** déjà vus dans les diagnostics antérieurs, même interrompus ; si moins de trente questions valides et sept domaines, aucune nouvelle analyse partielle ne doit être prise pour une analyse complète.
- La nouvelle RPC `ensure_deep_retake_v1_7(uuid,text)` est réservée à `service_role`, exige la release V3 courante et utilise le même verrou par joueur que l'ancien flux V1.6.
- Le vieux point d'entrée `ensure_diagnostic_run_v1_6` conserve le comportement « une seule analyse approfondie ». Le nouveau flux est **désactivé par défaut**, activable via `V417_WEEKLY_DEEP_ANALYSIS=1` uniquement sur preview/prod souhaité.
- Changement de schéma à livrer avec le code : `supabase/migrations/20261018124750_weekly_deep_analysis_v1_7.sql`. Retrait du seul index d'unicité qui interdisait toute nouvelle analyse profonde (sans effacer les runs), remplacement par une unicité des runs `initial`. L'unicité `in_progress` par joueur est conservée. Aucune suppression d'événements ou de résultats.
- Le diagnostic **ne produit pas un score V4**. Son instantané demeure une mesure héritée V0.1 et ne peut ni enrichir Candidate 4 par conversion ni modifier ses observations. Le libellé de résultat et la carte Profil le précisent.

## Portée non traitée et limites
- Les états `À consolider / En apprentissage / Maîtrisée` continuent à suivre `mastery-v0.ts`, pas les scores V4. Cette séparation doit rester visible.
- Les nouveaux diagnostics consomment jusqu'à 30 notions jamais réservées. À terme, l'exclusion exhaustive peut épuiser le catalogue : l'API doit bloquer proprement, jamais réutiliser silencieusement les questions.
- Le temps réellement actif dans l'application reste un chantier de mesure distinct. Aucun chronomètre fictif ajouté.
- Vercel Preview et Production partagent actuellement la base Supabase : la migration additive doit être revue avant application, et l'activation Vercel doit cibler la branche de preview uniquement lors de la recette.
- Avant publication de production, contrôler les transactions de concurrence, l'index actif, les permissions RPC, les anciennes analyses et les tests de sécurité. Ne pas promouvoir le build sans `READY` et tests passés.

## Rollback
- Désactiver `V417_WEEKLY_DEEP_ANALYSIS` et redéployer : le comportement ancien de la page et de la RPC reste disponible.
- Ne pas rétablir de force `diagnostic_runs_stage_v1_6_unique` si plusieurs analyses profondes existent ; cela échouerait ou détruirait l'historique. Conserver l'index initial et l'unicité d'analyse active.
- Les nouveaux runs restent conservés sans modifier les anciens snapshots ou XP.
