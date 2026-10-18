# Eurésia V4.10.12 — Recette authentifiée sur mission réelle, sans écritures

## Choix de sécurité
La recette s'effectue sur `/admin/v4-lab/readiness/recette` avec une session **owner/admin** existante. Aucune mission réelle d'un autre joueur n'est lue. Le test ne commence aucune mission, n'achève aucune mission, ne note aucune réponse et n'appelle pas d'API de mutation V4. Le compte test doit disposer d'une mission en cours; si ce n'est pas le cas, le lancement éventuel d'une mission relève d'une action volontaire du testeur, car le jeu officiel enregistre normalement son activité.

Le panneau reste fermé tant que `V41011_COMPLETION_READONLY_PREVIEW=1` n'est pas présent dans la branche de prévisualisation. Il vérifie aussi `VERCEL_ENV=preview` (ou développement). **Aucune variable n'est activée en production.**

## API réutilisée
Le bouton envoie exactement :
```json
{"missionRunId":"<id de la mission du compte connecté>","v41011ReadOnlyPreview":true}
```
à `POST /api/mission-runs/complete`. L'API authentifie le joueur, valide la propriété de la mission et le rôle owner/admin, puis observe les étapes et réponses existantes **avant** la logique officielle XP/streak/KR. La réponse attendue est `409`, code `V41011_SHADOW_COMPLETION_NOT_ATTESTED`, contenant seulement les nombres agrégés.

Le précontrôle ne dépend plus de l'activation générale `CONTENT_VERSIONING_V2` (qui pourrait changer le fonctionnement des missions en prévisualisation). À la place, il vérifie en lecture seule que le `content_release_id` **de cette mission précise** correspond aux `interaction_versions_v2` de toutes ses étapes. Une mission ancienne, un enregistrement incomplet, un rôle insuffisant ou une étape sans version est refusée. Cette observation de données versionnées ne constitue PAS une attestation d'affichage, de capture immuable ou d'atomicité avec la base du site.

## Recette manuelle sur navigateur
1. Ouvrir la prévisualisation de la branche (pas la production) avec un compte administrateur autorisé.
2. Naviguer vers `/admin/v4-lab/readiness/recette`.
3. Sélectionner sa mission personnelle en cours (si disponible).
4. Appuyer sur **Inspecter sans terminer la mission**.
5. Constater une observation agrégée, le refus volontaire de clôture V4 et les drapeaux `scoringEnabled=false`/`databaseWritePerformed=false` /`shadowTransactionProofChecked=false`.
6. Confirmer que le score/les XP du compte et le statut de la mission ne changent pas après inspection.
7. Refaire en session ordinaire non administrateur : le panneau ne doit pas être accessible.

Les interactions normales du jeu (création de mission, réponses) sont des écritures V0.1 : ce banc d'inspection n'en effectue aucune. Ne pas provoquer de complétion réelle pour vérifier ce test.

## Test source et compilation
```powershell
git pull --ff-only origin feat/v410-scoring-readiness
node --experimental-strip-types scripts/test-v41011-completion-readiness.mts
node --experimental-strip-types scripts/test-v41012-readonly-recette.mts
npm run check:local
npm run build
$LASTEXITCODE
```

## Limites conservées
La recette en laboratoire PostgreSQL Docker V4.10.10 a déjà été validée. Cette étape observe des réponses dans Supabase via les API du site mais **ne les transporte pas** vers PostgreSQL local. Le nouveau moteur ne peut pas être déployé tant que l'intégration atomique sur une base persistante accessible à Vercel, l'audit de sécurité et la calibration ne sont pas validés. Aucune option payante n'est nécessaire pour cette recette.
