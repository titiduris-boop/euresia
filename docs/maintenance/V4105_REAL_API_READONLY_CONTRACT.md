# Eurésia V4.10.5 — Contrat public entre API de questions et de réponses

## Portée
Les véritables routes POST /api/mission-runs/questions et POST /api/attempts peuvent produire, uniquement à la demande explicite d'un administrateur en environnement non-production, une **empreinte descriptive** d'une question versionnée.

## Verrouillages
- Opt-in dans le corps JSON : \`v4105ReadOnlyPreview: true\`, refusé sauf variable serveur \`V4105_READ_ONLY_PREVIEW=1\`, \`VERCEL_ENV=preview/development (ou NODE_ENV=development hors Vercel), jamais production\`, appartenance côté serveur à \`admin_members_v1\` (\`owner\` ou \`admin\`), mission appartenant à l'acteur et versionnement V2 actif.
- Le réglage est désactivé par défaut. Aucun joueur ordinaire ne reçoit un nouvel attribut de réponse ou de question.
- Le modèle V0.1, ses écritures et les XP restent inchangés ; aucune table ni fonction Supabase ajoutée.
- L'empreinte est dérivée **de la version publique résolue par le serveur**. Solutions privées, explication et réponse ne sont ni copiées ni hachées.
- Même mission + étape + version + contenu public donnent le même digest au chargement et à la soumission, sous réserve d'une même version résolue.
- Une présentation \`preview\` n'est PAS une présentation immuable persistée, encore moins la preuve d'un rendu navigateur : \`persisted:false\`, \`browserDisplayAttested:false\`, \`historicalDeltaAttested:false\`, \`scoringEnabled:false\`.
- Empreinte versionnée \`sha256-node-json-v1\` : **non comparable** au SHA-256 de \`jsonb::text\` PostgreSQL du laboratoire V4.10.4. Une canonicalisation partagée reste à définir.

## Contrôle local
\`\`\`powershell
git pull --ff-only origin feat/v410-scoring-readiness
node scripts/test-v4105-public-contract.mts
npm run check:local
npm run build
\`\`\`

Ne jamais activer le réglage en production. Ne pas créer de vraie mission dans le seul but de tester ce prototype : POST /api/attempts garde ses écritures V0.1 pour une réponse réelle.

## Avant tout shadow persistant
1. Émettre un identifiant de présentation côté serveur lié de façon immuable à l'étape et à la version, et stocker le rendu public exact dans une base d'essai.
2. Remplacer les stockages séparés par une transaction PostgreSQL unique couvrant réponse canonique, présentation, événement et snapshots, avec contrôle du propriétaire et reprise de migration.
3. Tester l'adaptation des anciens clients, les réessais, les conflits, les erreurs partielles et le rollback.
4. Calibration indépendante et décision de mise en service explicite.

V4.10 reste **interdit d'activation** tant que les critères de \`scoring-v410-release-gate.ts\` ne sont pas satisfaits.
