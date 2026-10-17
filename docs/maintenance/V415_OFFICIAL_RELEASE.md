# Eurésia V4.15 — Activation officielle Candidate 4 (autorisation du propriétaire)

## Décision de mise en production
Le propriétaire a expressément demandé **« Non. Je valide maintenant. On le met en production »** le 17 octobre 2026.
Il autorise ainsi la bascule du score visible de culture générale vers Candidate 4 + stabilité, malgré l'échantillon limité et l'absence de calibration externe. Ce document **ne prétend pas** que les critères scientifiques du gate V4.10 sont passés. Le constat V4.10 du 16 octobre reste une photographie historique ; ne pas modifier ses booléens pour fabriquer des preuves.

## Scope
- Score de culture générale affiché (accueil, profil, cerveau, progression) : V4 C4 stabilité calculé à partir de réponses de mission attestées par les reçus immuables V4.11. Score global V4 partiel **explicitement marqué par les domaines observés**.
- Nouveaux joueurs / anciennes réponses sans preuves V4 : pas de score V4 fabriqué. Les anciennes données V0.1 restent en base (historique non converti).
- XP, streak, badges, ligues, défis et progression métier : inchangés. Les anciennes tables de rating V0.1 restent calculées en arrière-plan pour compatibilité, **ne sont plus la source de score affichée** lorsque V4 est actif.
- L'historique V0.1 n'est plus représenté sur les graphes de progression V4 (séries non comparables). Le score V4 est recalculé sur la chaîne complète des preuves disponibles (limite explicite de 600 événements par joueur : échec sans retour silencieux au score V0.1 au-delà, à étendre ensuite).
- V4 n'intègre pas encore les réponses de diagnostic ou de duel sans présentation versionnée V4. Son périmètre officiel immédiat est le score de culture basé sur les missions.

## Paramètres techniques
- GitHub : `feat/v415-official-c4-production`, puis PR vers `main` si vérifications indépendantes réussies.
- Vercel : `V415_OFFICIAL_SCORING_V4=1` **en production** (et facultativement sur la branche de prévisualisation pour recette).
- `VERCEL_ENV` doit être `production` ou `preview` ; le switch est désactivé par défaut.
- Pour les nouvelles missions, la même bascule active les reçus V4.11 (API questions et soumission). Les missions commencées avant bascule peuvent se terminer en ancien mode ; aucune preuve rétroactive.
- Supabase : les migrations additives V4.11/V4.12/V4.14 sont déjà appliquées. **Aucune nouvelle migration destructrice** pour V4.15 ; la projection officielle est une lecture vérifiée.
- Moteur : `lib/learning/v415-official-rating-loader.ts`, `v415-official-presentation.ts` et `v415-official-scoring.ts`.

## Retour arrière
1. Si panne de score après publication, rétablir `V415_OFFICIAL_SCORING_V4=0` en production, déployer ce réglage, ou republier l'ancien build V0.1 (commit `457eff168ac399c7893dee543ee653efd515e71f`).
2. Aucun remboursement, reset d'XP, UPDATE/DELETE ou conversion d'anciennes données : V0.1 n'a pas été supprimé et les nouveaux reçus V4 sont additifs.
3. Vérifier l'absence d'erreurs runtime après rollback et la présence des compteurs historique `attempts` et `user_global_ratings`.
4. Un changement de variable Vercel exige un nouveau déploiement pour garantir les valeurs de runtime de ce build ; ne pas présenter la mise à jour de la variable seule comme une bascule effective.

## Préflight avant diffusion publique
- Build Vercel sur SHA exact : READY et TypeScript, lint, tests des preuves et modèle V4.15 OK.
- Test de lecture GET connecté en prévisualisation, V4 calculé; observation du KR V0.1 archivé inchangé.
- Base : snapshot/logique de retour arrière ou vérification qu'aucune mutation destructive n'est nécessaire.
- Publication GitHub `main` et déploiement Vercel ciblant `production`, vérifier `READY` et `euresia.vercel.app` pointant vers le SHA V4.
- Contrôle après publication : même données utilisateurs, RLS active, aucun score faux quand données insuffisantes, pas de 5xx.
- Si un de ces contrôles manque, **indiquer explicitement que la publication n'a pas abouti**, même si le propriétaire a validé son principe.

## Risques acceptés explicitement par la décision produit
- Calibration/holdout indépendants non terminés ; C4 demeure une estimation algorithmique expérimentale sur le plan scientifique.
- Un joueur avec moins de sept domaines voit une estimation moyenne partielle clairement indiquée, pas un score scientifique global.
- Ancien score V0.1 conservé sans conversion ; des comptes existants afficheront temporairement « première estimation V4 à venir ».
- L'échantillon initial confirmé reste 18 observations, 1 joueur, 5 domaines, 6 connaissances.
