# Eurésia V4.10.11 — Précontrôle de clôture authentifiée, en lecture seule

## Ce qui est intégré
La route existante \`POST /api/mission-runs/complete\` accepte **uniquement sur opt-in** un nouveau champ \`v41011ReadOnlyPreview: true\`. La réponse et les effets du flux officiel sont strictement inchangés si ce champ est absent ou \`false\`.

Le nouveau chemin est placé avant les écritures habituelles de clôture, qui déclenchent les XP, la série, le score V0.1 et la finalisation des missions. Il vérifie en lecture seule :
- l'identité obtenue du serveur via \`auth.getUser()\` ;
- le rôle owner/admin dans \`admin_members_v1\` et la correspondance entre mission et propriétaire ;
- la version du catalogue associée à la mission ;
- les étapes officielles dans l'ordre enregistré, et les réponses réellement présentes ;
- la cohérence du préfixe de réponses (aucun saut de question).

Les retours ne présentent que des volumes agrégés, aucun ID de joueur ou contenu de réponse. Le test nécessite **toutes** ces conditions côté serveur :
\`V41011_COMPLETION_READONLY_PREVIEW=1\`, \`CONTENT_VERSIONING_V2=1\`, environnement Vercel preview/development ou Node development local, rôle owner/admin, mission encore en cours.

## Pourquoi une réponse HTTP 409 même lorsque toutes les questions sont répondues ?
Le nouveau score n'est **pas** persistant pour les joueurs réels. L'API peut observer l'existence de réponses officielles, mais ne peut pas attester l'existence des preuves V4.10.9 PostgreSQL locales, ni leur atomicité avec les tables Supabase.
Elle répond donc \`409 / V41011_SHADOW_COMPLETION_NOT_ATTESTED\` avec un objet d'observation seulement :
\`status\` et les décomptes distincts, \`shadowTransactionProofChecked: false\`, \`shadowCompletionAuthorized: false\`, \`officialCompletionPerformed: false\`, \`databaseWritePerformed: false\`, \`scoringEnabled: false\`.

**Les réponses V0.1 déjà enregistrées ne constituent pas rétroactivement une preuve de capture V4.10.9.**

## En production
Le nouveau champ est désactivé ; aucune variable d'environnement n'est ajoutée à la production. Les API officielles ne changent pas. Le moteur de progression V0.1, les XP, les classements et les données Supabase ne sont pas modifiés.

## Recette
~~~powershell
git pull --ff-only origin feat/v410-scoring-readiness
node --experimental-strip-types scripts/test-v41011-completion-readiness.mts
node scripts/test-v410-postgres-static.mjs
powershell -ExecutionPolicy Bypass -File scripts/qa-v410-local-postgres.ps1
npm run check:local
npm run build
$LASTEXITCODE
~~~

Les tests du composant sont synthétiques et statiques ; les tests PostgreSQL ne portent que sur le schéma local jetable. La recette intégrale de l'API authentifiée nécessite ensuite une prévisualisation avec un compte admin/test, puis une inspection ciblée de non-régression des routes. **Aucune activation du score V4 ne découle de ces résultats.**
