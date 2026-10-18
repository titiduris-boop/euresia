# Eurésia — CI sobre, développement local et déploiement Vercel

## Pourquoi
L'alerte GitHub Actions du 15/10/2026 indique 1 801/2 000 minutes utilisées (199 restantes avant le 1er novembre 2026). En outre, les workflows V2 et V3 contenant un `on:` vide provoquaient des échecs sur `push`. Ils ont été réparés avec `workflow_dispatch` explicite.

## Depuis le dépôt sur Windows / Codex

Ouvrir PowerShell dans `C:\\Users\\TitouanPETIT\\Dev\\euresia` (ou le répertoire local utilisé), puis :

```powershell
npm ci
npm run check:local
```

Ce contrôle lance TypeScript, ESLint, moteur V3, signalements, moteur de mission et routage ; s'arrête au premier échec. Ne consomme **aucune minute GitHub Actions**.

Avant une release importante :

```powershell
npm run check:local:full
```

Cette variante ajoute le catalogue V3, le diagnostic, les duels UI, le défi du jour et le build Next.js. Elle peut demander davantage de CPU et de temps sur le PC.

## GitHub Actions

### Automatique seulement sur PR avec changements ciblés
- `stability-catalog-300-v1.yml` — sélection de missions et lectures Supabase.
- `public-site-v1.yml` — routes publiques, sécurité des redirections et interface publique.

Chacun utilise `concurrency.cancel-in-progress=true`, pour annuler les exécutions dépassées lorsque de nouveaux commits arrivent sur la même PR.

### Manuel uniquement (onglet Actions → Run workflow)
- `culture-g-v3-staging.yml`, `content-versions-postgres-v2.yml`
- `content-v2-browser.yml`, `anonymous-auth-v1.yml`
- `duels-postgres-v1.yml`, `daily-challenge-postgres.yml`, `diagnostic-postgres-v1-6.yml`
- `culture-g-v3-editorial.yml`, `content-mathis-300.yml`
- `codebase-audit.yml`, `legacy-brain-tests.yml`, `unused-component-cleanup.yml`

Ne pas lancer tous les tests manuels à chaque commit. Pour une release, choisir les parcours touchés, exécuter d'abord les validations locales, puis lancer les recettes PostgreSQL/browser réellement nécessaires.

## Déploiement
Pousser le commit vérifié sur GitHub ; Vercel peut construire une Preview. Vérifier la Preview et publier en production uniquement après les contrôles appropriés. **Vercel n'utilise pas les minutes GitHub Actions**, mais dispose de ses propres quotas/coûts. La limitation de CI ne désactive pas les déploiements Vercel.

## Vigilance
- Si des contrôles GitHub « required » sont imposés par la protection de branche, les adapter : un workflow manuel ne peut pas constituer un contrôle automatique bloquant sans orchestration adaptée.
- Les emails de vieux runs peuvent arriver après les changements ; vérifier les événements GitHub récents avant de conclure que le problème persiste.
- Ne pas supprimer les tests ou les preuves de recette ; seul leur déclenchement change.
- Pour bloquer absolument toute facturation Actions au-delà du quota, définir un budget GitHub Actions à 0 $ dans les paramètres de facturation et vérifier les conditions du plan. Ceci est un réglage du compte, non modifié depuis le dépôt.
