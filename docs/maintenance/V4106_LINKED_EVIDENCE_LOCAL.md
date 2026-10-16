# Eurésia V4.10.6 — Liaison transactionnelle locale des preuves

## Périmètre
Expérimentation sur PostgreSQL 17 en conteneur jetable ; aucun déploiement SQL Supabase, aucun changement au jeu V0.1 ni aux XP, aucune migration production.

**Deux transactions, pas une transaction HTTP longue.** La présentation est préparée puis persistée par le serveur avant l'interaction humaine ; après la réponse, un seul appel SQL regroupe **réponse canonique, événement, snapshot AVANT et lien immuable avec la présentation**. L'achèvement de mission ajoute le snapshot APRÈS. Une erreur d'insertion du lien annule les écritures de réponse et l'avancement de la chaîne.

## Ce que V4.10.6 apporte
- \`answer_evidence_links_v4106\` : correspondance append-only et unique \`attempt_id ↔ presentation_id ↔ run_id/step_id\`, empreintes de contenu public et de réponse, release, propriétaire.
- \`issue_next_presentation_v4106\` : délivrance dans l'ordre canonique, refus des étapes futures ou du compte étranger, réessaies exacts sans nouveau reçu, y compris après clôture.
- \`submit_linked_answer_v4106\` : vérifications de propriétaire/version/étape/empreinte, exécution de la soumission V4.10.4, liaison **dans la même transaction** ; refuse toute liaison ajoutée a posteriori à une réponse déjà enregistrée.
- \`audit_linked_run_v4106\` : audit de toutes les correspondances événement/réponse/présentation ainsi que des deux frontières et de la complétude de la mission.
- \`finish_linked_run_v4106\` : refuse la clôture tant que les liens sont incomplets ou incohérents.
- Tests de mauvais contexte, relectures exactes, liens contradictoires, injection d'échec au dernier INSERT, doubles requêtes simultanées et rollback.

## Sécurité / limites de preuve
- **Local seulement** : schema privé \`euresia_v496_lab\`, RLS actif sans politique publique, \`REVOKE\` sur tables/fonctions, \`SECURITY INVOKER\`.
- La table ne conserve **aucune solution privée, réponse en clair ou score calibré**, seulement les identifiants et les empreintes.
- Le hash n'est ni une signature ni une preuve d'affichage navigateur, et une même empreinte de réponse ne prouve pas la justesse pédagogique.
- La version du digest en base est celle de \`jsonb::text\` PostgreSQL ; elle **n'est pas comparable** au digest JSON Node de V4.10.5.
- Un opérateur de base disposant de privilèges ne représente pas l'authentification Supabase du joueur. Les identités sont **synthétiques**.
- \`envelope_consistent\` garantit une cohérence structurale locale, **pas** une causalité pédagogique. Un diagnostic concurrent doit toujours bloquer l'interprétation de l'évolution historique.

## Exécution Windows — recette locale
\`\`\`powershell
git pull --ff-only origin feat/v410-scoring-readiness
node scripts/test-v410-postgres-static.mjs
powershell -ExecutionPolicy Bypass -File scripts/qa-v410-local-postgres.ps1
npm run check:local
\`\`\`

Attendre :
\`\`\`text
PASS V4.10.6 linked PostgreSQL QA: ordered server receipts, atomic answer+link rollback, idempotence, history not attested
PASS V4.10.6 concurrency: exactly one presentation, answer and evidence link; snapshots stable; no calibrated score
\`\`\`

**Les scripts PostgreSQL n'ont pas été exécutés via l'assistant** : seule la recette Windows de l'utilisateur peut confirmer ce contrôle Docker réel. Ne pas confondre validation statique, compilation Vercel et test SQL exécuté.

## Suite V4.10.7
- Fixer une canonicalisation inter-langages et versionner la preuve.
- Définir un protocole d'émission réelle côté backend avec propriété d'utilisateur issue de la session authentifiée (sans paramètre d'acteur fourni par le navigateur).
- Tester les anciens clients et les clients rechargés, l'ordre d'affichage réellement retourné, les accès, le rollback, et constituer un échantillon indépendant pour la calibration.
- **Activation interdite** sans validation de tous les \`release-gate\` ; V0.1 est le seul moteur officiel.
