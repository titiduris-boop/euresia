# Eurésia V4.10.3 — Préparation du raccordement au parcours réel (lecture seule)

**Statut : laboratoire administrateur. Aucun déploiement du scoring joueur.**

## Observation des données actuelles (16/10/2026)
L'inspection SQL agrégée des 25 missions terminées les plus récentes révèle 75 réponses :
- 75 / 75 associées à une version de contenu concordante avec la mission.
- 0 / 75 avec un \`presentation_id\` sauvegardé.
- Les 25 réponses QCM possèdent une liste d'options dans leur version de contenu.
Ceci ne constitue pas une preuve du rendu réellement vu par le joueur.

## Implémentation
- \`/admin/v4-lab/real-source\` : page administrateur avec données agrégées, totalement en lecture seule.
- \`lib/admin/scoring-v4103-real-source-loader.ts\` : authentification et autorisation admin avant de créer le client privilégié.
- \`lib/admin/scoring-v4103-real-source.ts\` : inspection pure du contrat mission ↔ étapes ↔ réponses ↔ catalogue versionné, vérification stricte des options QCM.
- \`scripts/test-v4103-real-source.mts\` : jeux de test de concordance, versions manquantes, doublons, propriétaires, absence de présentation attestée.

Toutes les lectures sont bornées à 25 missions et au plus 500 lignes par table ; la saturation du plafond échoue explicitement.
Aucune \`answer_payload\`, \`solution_payload\`, identité, email ou XP ne rejoint le navigateur.
La liste des options issue de \`interaction_versions_v2.public_payload\` est uniquement une **source de contenu théorique**, pas une attestation de ce qui a été affiché.

### Validations
\`\`\`powershell
git pull --ff-only origin feat/v410-scoring-readiness
node scripts/test-v4103-real-source.mts
npm run check:local
npm run build
\`\`\`

Test manuel obligatoire : compte owner/admin autorisé sur /admin/v4-lab/real-source ; compte ordinaire redirigé vers /jeu ; aucune mutation des scores, XP, contenus.

## Étapes avant une véritable intégration V4
1. Capturer côté serveur et sous identité vérifiée l'exacte présentation affichée (avec ordre de choix et empreinte vérifiable), sans faire confiance au navigateur.
2. Mettre réponse canonique, événement et preuve de présentation dans la même transaction SQL *sur un environnement isolé*, puis tester race conditions, version divergente, IDOR, échec partiel et reprise.
3. Ajouter un calcul shadow persisté et traçable, sans modifier V0.1 ni XP, après recette dédiée et contrôle de charge.
4. Calibration sur cohorte distincte, acceptation des métriques, revue de sécurité et rollback documenté avant toute activation du nouveau score.

Aucune migration live Supabase, aucune branche payante, aucune modification du flux réel /api/attempts dans ce jalon.
