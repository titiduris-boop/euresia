# V4.9.6 — Rapport de préparation et état de recette

Date : 16/10/2026.

## Vérifications réellement exécutées lors de la préparation

- `node --experimental-strip-types scripts/test-scoring-capture-v4-9-6.mts` : **PASS — 27 cas**.
- `tsc --strict --noEmit --module nodenext --moduleResolution nodenext --target es2022 --skipLibCheck lib/admin/scoring-capture-receipt-v4-9-6.ts` : **PASS**.
- Contrôles statiques embarqués : présence de verrous `FOR UPDATE`, interdiction `SECURITY DEFINER`, fonctions privées sans exécution publique, snapshots score NULL, SQL de QA rollback.

Ce PASS ne vaut **ni exécution SQL, ni validation complète Next.js**, ni preuve de concurrence PostgreSQL.

## Vérifications restant à exécuter dans le projet local

- Tests V4.9.5 et V4.9.6 ; `npm run check:local`, `npm run build`.
- `git diff --cached --check` et création des deux commits sur la branche locale, sans push.
- Test de refus de `/admin/v4-lab/capture` et des autres laboratoires avec un vrai compte joueur ordinaire.
- Facultatif et isolé : QA SQL sur une base PostgreSQL locale jetable nommée `euresia_v496_*`.
- Avant tout déploiement : contrôles PostgreSQL concurrents, configuration de présentation, revue de sûreté et de conformité (non satisfaits actuellement).

## Statut de clôture

V4.9 est « terminé au niveau laboratoire / **non activé en production** » dès que les tests et commits locaux sont confirmés. Le projet Eurésia en production reste sur le moteur actuel V0.1. Aucune migration Supabase n'est incluse dans ce plan.
