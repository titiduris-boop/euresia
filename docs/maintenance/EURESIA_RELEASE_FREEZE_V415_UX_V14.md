# Eurésia — GEL DE DÉVELOPPEMENT / PLAN DE PUBLICATION COORDONNÉE

**Gel demandé : 18 octobre 2026. Ne plus ajouter de fonctionnalités avant la sortie groupée.**

## État de référence

| Périmètre | Révision / branche | Publication |
|---|---|---|
| Site public actuel | `457eff168ac399c7893dee543ee653efd515e71f` | V0.1 officiel ; V4 encore non basculé |
| V4.15 nouveau scoring | `feat/v415-official-c4-production` · `2cb4cf943f43` | Développé, non basculé en production |
| UX V1.1 + cerveau lumineux | PR #76 · `feat/ux-v11-clarity-home-brain-knowledge` · `a108e9a7060d` | Preview validée |
| UX V1.2 Profil unifié | PR #77 · `feat/ux-v12-unified-profile-progression` · `224e79c28ae7` | Preview validée |
| UX V1.3 Révisions / analyse 7 jours | PR #78 · `feat/ux-v13-learning-weekly-analysis` · `866e79798094` | Preview, renouvellement hebdo désactivé |
| UX V1.4 Défi temps / 40 badges | PR #79 · `feat/ux-v14-daily-ranking-30-badges` | Preview ; gel du chantier après recette |

Les PR sont **empilées**, pas destinées à être fusionnées indépendamment sur `main`. Le sommet V1.4 contient V4.15 + toutes les évolutions UX.

## Données PostgreSQL/Supabase déjà migrées

- `20261018124750_weekly_deep_analysis_v1_7` (V1.3) : permet techniquement plusieurs diagnostics approfondis par joueur, sans aucun historique supprimé. Index unique de session active conservé. Nouveau RPC `service_role` privé.
- `20261018130612_daily_challenge_timed_badges_v14` (V1.4) : ajout de 2 lecteurs privés non destructifs pour score+durée et compteurs de badges.
- Les anciennes RPC publiques côté serveur restent opérationnelles, aucun compte ni donnée utilisateur supprimé.
- Production publique : aucun score V4 officiel non-V0.1 écrit lors des contrôles.

## Variables de sécurité

| Variable | Prévisualisation V1.4 | Production actuelle |
|---|---|---|
| `CONTENT_VERSIONING_V2` | `1` | Ne pas inférer, vérifier avant bascule |
| `V415_OFFICIAL_SCORING_V4` | `1` | Ne pas activer avant contrôle V4.15 |
| `V14_TIMED_DAILY_LEADERBOARD` | `1` | Non activée |
| `V417_WEEKLY_DEEP_ANALYSIS` | `0` | Doit rester désactivée jusqu'à lecture multi-run compatible |

**Attention :** les previews partagent la base Supabase publique. Ne jamais tester la réactivation hebdomadaire d'un joueur ayant déjà terminé son analyse profonde tant que le code public est ancien, sinon son profil peut devenir illisible à cause de `.maybeSingle()` dans la version précédente.

## Décisions produit figées

1. Page d'accueil simplifiée avec 7 domaines, médailles expliquées et lien vers Savoirs.
2. Cerveau 3D **centré sur desktop**, domaines directement cliquables et éclairage conservé au survol et au focus clavier. Disposition compacte sur mobile.
3. Savoirs : filtres état/domaine, explication des trois états de maîtrise, révisions indépendantes.
4. Profil + Progression fusionnés : XP, score, 7 domaines, dix badges historiques, statistiques et analyse approfondie.
5. Analyse profonde : renouvellement après 7 jours, résultat historique intact, reprise de session ; activation différée au déploiement compatible.
6. Défi du jour : 7 questions, même correction/médailles/XP, classement de la veille amélioré par durée totale.
7. Profil : 30 nouveaux badges en plus des 10 historiques, répartis en six catégories ; aucun effet sur le score.
8. Ligue et Social V2 avancé : **pas de développement supplémentaire avant publication de ce lot**.

## Procédure de publication en une campagne

1. **Préparer une release candidate depuis le sommet de la pile V1.4**, en revalidant d'abord les invariants du scoring officiel Candidate 4 V4.15 et les règles de rétrocompatibilité. Éviter les merges partiels et les écarts de base.
2. **CI et sécurité** : `npm run prebuild` complet, tests statiques et PostgreSQL disponibles (duels, diagnostics, classements, RLS, accès intercomptes, contenus privés), TypeScript, lint, analyse de dépendances et vérification absence de perte de données.
3. **Recette connectée sur un compte non sensible** : visite mobile/desktop de l'Accueil, Cerveau, Savoirs, Profil, défi du jour et classement veille, trente nouveaux badges, historique XP/V0.1 et prévisualisation V4. Vérifier précisément le hover lumineux, les dix anciens badges et l'ordre du podium.
4. **Prévol Supabase** : comparer migrations appliquées avec GitHub ; vérifier `service_role` sur nouveaux RPC, interdiction `anon/authenticated`, index de session unique, historique des diagnostics et exclusion du contenu déjà vu.
5. **Publication coordonnée du code et du moteur V4.15** : activer `V415_OFFICIAL_SCORING_V4` en environnement production au moment de la release validée. Vérifier le score officiel affiché depuis le même snapshot côté profil/cerveau/historique. Ne pas mélanger silencieusement les échelles V0.1 et C4.
6. **Classement temps** : activer `V14_TIMED_DAILY_LEADERBOARD` à la date souhaitée, après vérification de la sélection de la veille. Le départage change les rangs à égalité, cela doit être assumé dans l'annonce.
7. **Renouvellement hebdomadaire** : maintenir `V417_WEEKLY_DEEP_ANALYSIS=0` durant la bascule ; activer seulement après confirmation que toute la production sait lire plusieurs runs et après recette de disponibilité du catalogue de 30 nouvelles questions / 7 domaines.
8. **Validation finale** : Vercel Production `READY` au commit prévu, URL publique correcte, parcours réel, journal erreurs vide, métriques Vercel dans les limites gratuites, SQL des nouvelles RPC inchangé. Documenter SHA et heure de publication.

## Repli

- En cas d'incident visuel ou d'activation C4, rétablir le précédent déploiement Vercel Production et désactiver les flags nouveaux ; aucun historique C4 ni XP ne doit être « corrigé » par mise à jour manuelle.
- Les RPC V1.4 sont additives : elles peuvent rester en base pendant un repli sans modifier les appels V1.3.
- **Ne pas restaurer à l'aveugle l'ancien index unique `diagnostic_runs_stage_v1_6_unique`** si plusieurs diagnostics deep ont été créés ; cela échouerait. Couper le flag V1.7 suffit.
- Éviter de supprimer des déploiements Vercel en cours ou identifiés comme dernier rollback sûr.

## Reprise de développement

Aucun autre chantier produit n'est ouvert. La prochaine conversation doit reprendre **uniquement** les tests de non-régression, le contrôle de dépendance V4.15 et la publication groupée. Les changements supplémentaires nécessitent un nouvel arbitrage explicite.
