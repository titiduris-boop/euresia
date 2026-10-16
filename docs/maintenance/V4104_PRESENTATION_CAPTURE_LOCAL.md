# V4.10.4 — Protocole de présentation publique, uniquement PostgreSQL jetable

## Validation du jalon
Le dernier \`check:local\` V4.10.3 a été confirmé vert sur le PC du développeur (16/10/2026).
Cette V4.10.4 est **un prototype transactionnel de base locale** et non une migration Supabase.

## Fonctionnement
1. Catalogue immuable synthétique contenant **uniquement** des éléments publics : énoncé, type de question et **choix QCM dans leur ordre**. Aucune solution privée.
2. Une table de mapping synthetic run/step/interaction empêche la modification de l'identité de question depuis le navigateur.
3. \`issue_presentation_v4104\` photographie le contenu public depuis le catalogue en base, persiste une empreinte \`sha256\` avec la représentation JSONB, et retourne le même résultat en cas de réessai.
4. \`submit_presented_answer_v4104\` exige **une présentation préalablement sauvegardée, du même joueur, run et étape**, puis appelle le wrapper atomique V4.10.2. Le client ne peut pas fournir le hash de présentation à la soumission.
5. Les tables de laboratoire activent RLS sans politique d'accès ; fonctions \`SECURITY INVOKER\`, droits des rôles \`PUBLIC\`, \`anon\` et \`authenticated\` retirés.
6. Tout reste \`provenance=sandbox_only\` et \`browserDisplayAttested=false\`.

**Important** : un hash SHA-256 et une capture persistée prouvent l'intégrité structurale du **contenu préparé par le serveur dans ce laboratoire**. Ils ne prouvent pas que le navigateur l'a rendu, ni qu'un utilisateur y a prêté attention. Ce n'est ni une signature d'origine ni un score calibré.

## Contrôles locaux
\`\`\`powershell
git pull --ff-only origin feat/v410-scoring-readiness
node scripts/test-v410-postgres-static.mjs
powershell -ExecutionPolicy Bypass -File scripts/qa-v410-local-postgres.ps1
npm run check:local
\`\`\`

Attendu dans les logs PostgreSQL :
\`\`\`
PASS V4.10.4: ordered server render, immutable content, owner, step, idempotence, atomic rollback; browser display NOT attested
\`\`\`

Tous les tests V4.9.6 et V4.10.2 restent exécutés par le même runner (sans ports ouverts, réseau Docker interne et nettoyage systématique).

## Non-objectifs et prochaine étape
- Aucune écriture dans le vrai \`public.attempts\`, \`mission_runs\`, XP, KR V0.1, notes V4 ou historique.
- Aucune table SQL ajoutée à Supabase, aucune branche payante.
- La vraie route \`/api/mission-runs/questions\` demeure inchangée : pour l'activer plus tard, il faudra un identifiant de présentation émis serveur et lié au rendu effectif et un stockage transactionnel dans le schéma de jeu.
- Le passage de laboratoire à la production exige la preuve d'une présentation versionnée, une migration sécurité/RLS, le code de lecture et réponse avec compatibilité anciens clients, une recette de concurrence et rollback, une calibration indépendante puis un GO explicite.

La QA exécute également deux requêtes réellement concurrentes sur la présentation, puis deux soumissions identiques concurrentes, et vérifie la présence de deux frontières de mission sans double comptage.
