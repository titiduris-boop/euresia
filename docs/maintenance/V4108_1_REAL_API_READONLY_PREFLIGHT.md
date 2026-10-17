# Eurésia V4.10.8.1 — Intégration API en précontrôle (lecture seule)

## Portée
Les API de chargement des questions \`POST /api/mission-runs/questions\` et de traitement des réponses \`POST /api/attempts\` acceptent, **sur opt-in explicite**, la nouvelle clé \`v4108ReadOnlyPreview: true\`. Les chemins existants (clé absente/false) ne changent ni leur réponse, ni leurs écritures officielles.

La branche de précontrôle revient AVANT les mutations de l'API de réponses ; elle ne crée pas d'attempt, pas d'XP et pas de score V4. Elle exige : \`V4108_AUTH_SHADOW_LAB=1\`, environnement Vercel preview/development ou Node development **hors Vercel**, \`CONTENT_VERSIONING_V2=1\`, session Supabase vérifiée, membre \`owner\` ou \`admin\` dans \`admin_members_v1\` et mission appartenant au même utilisateur.

## Contexte faisant foi
Le serveur charge :
- mission (propriétaire, statut et version du contenu),
- étapes de cette mission ordonnées par position,
- tentatives déjà enregistrées de cet utilisateur pour la mission,
- question publique immuable de la version liée à la mission.

Le précontrôle refuse une étape future, ancienne, étrangère ou non préfixe du déroulement, ainsi que les faux rôles, versions et corps enrichis (\`userId\`, \`role\`, \`hash\`…). Le calcul utilise directement \`publicQuestionProofV4107\`.

## Réponses API
- Questions : objet \`v4108ReadOnlyPreview\` contenant l'empreinte, l'étape courante et des drapeaux qui indiquent tous que **rien n'est enregistré ni attesté**. Pas de faux \`presentationId\`.
- Tentative de réponse : **409**, code \`V4108_NO_PERSISTED_PRESENTATION\`, avec le même précontrôle. Une réponse ne peut donc pas être prise pour une tentative récompensée ou enregistrée.

Un vrai chemin de capture (préparation en base + liaison transactionnelle de la réponse) **n'est pas encore connecté**. Les schémas du laboratoire PostgreSQL restent locaux et non déployés sur Supabase. Une empreinte n'est pas une preuve d'affichage navigateur.

## Recette
\`\`\`powershell
git pull --ff-only origin feat/v410-scoring-readiness
node --experimental-strip-types scripts/test-v4108-authenticated-shadow-gate.mts
node --experimental-strip-types scripts/test-v4108-live-preflight.mts
npm run check:local
npm run build
\`\`\`
Tests purement locaux du nouveau précontrôle : **33**. Le test V4.10.8 initial garde ses **33** assertions. Le build Vercel vérifie la compatibilité Next/TypeScript, pas l'exécution SQL.

## Interdictions
Ne pas définir \`V4108_AUTH_SHADOW_LAB\` en production, ne pas déployer les migrations de laboratoire dans le tenant Supabase existant et ne pas présenter ce précontrôle comme du shadow scoring actif. V0.1 et les XP restent la seule vérité officielle. Une vraie adaptation au PostgreSQL isolé, avec authentification et transaction atomique, exige une phase ultérieure de validation et de rollback.
