# Eurésia — V4.9.3 / couverture, preuves et interprétation du niveau

## État de départ

- Branche locale attendue : `feat/culture-g-v3-integration-staging`.
- Dernier commit déclaré par l'utilisateur : `02f5ffe` (laboratoire V4.9.2).
- Scores V0.1 et XP réels préservés. C3, C4 et V4.9.1 restent des candidats expérimentaux.
- `/admin/v4-lab/mission?mode=real` : V4.8 à maintenir en lecture seule, non modifiée ici.
- `/admin/v4-lab/scoring` : V4.9.2, calculs *exclusivement synthétiques*, réservé aux administrateurs.

## Ce que V4.9.3 ajoute

Un module d'interprétation pur qui dérive **uniquement** des instantanés V4.9.2 :

1. **Couverture** : nombre de domaines observés / 7. Les domaines non joués restent inconnus.
2. **Variété** : nombre de connaissances distinctes selon leurs IDs. C'est un indicateur de diversité des interactions, **pas** une preuve d'indépendance statistique.
3. **Répétitions** : nombre de réponses hors première occurrence de la même notion ; aucune progression fictive créée.
4. **Lecture qualitative** : avertissement « un seul domaine », « répétitions », « couverture partielle » ou « observations diversifiées ».
5. **Clarification des indices** : les pourcentages de « fiabilité » sont **des indices internes différents** selon les moteurs. Ils ne sont pas calibrés ; on ne peut ni les comparer comme probabilités, ni les confondre avec des taux de bonnes réponses.
6. **Présentation** : messages « Première estimation », lignes V4.9.1 pointillées si courbes superposées, lien V4.8 sans entité HTML mal interprétée.

## Règles d'interprétation exploratoires

| Condition | Message dominant |
| --- | --- |
| Aucune réponse | Pas encore observé |
| Domaine sélectionné non exploré | Domaine inconnu ; aucune note fictive |
| >=5 réponses et moins de 25 % de notions distinctes | Forte répétition |
| Global avec 1/7 domaine exploré | Global partiel : seul ce domaine est couvert |
| Moins de 8 notions distinctes | Échantillon limité |
| Global avec moins de 7/7 domaines et cas ci-dessus exclus | Couverture partielle |
| Autrement | Observations diversifiées, **sans validation statistique** |

Ces seuils sont des **règles éditoriales de prudence**, pas une estimation formelle d'incertitude. Ils ne déclenchent aucune modification du KR. Les scores par domaine restent indépendants ; le « global » agrège seulement les domaines observés selon la méthode propre à chaque moteur.

## Correction de dette technique V4.9.2

La route de scoring utilise Next.js 16 avec `cacheComponents`. L'export `dynamic = "force-dynamic"` est incompatible avec ce mode et a déjà été retiré localement pour permettre le build. Or le test initial V4.9.2 exigeait encore sa présence. L'installateur V4.9.3 **remplace cette assertion obsolète** par l'absence de `export const dynamic`, tout en vérifiant que l'autorisation serveur `requireAdminV1()` est toujours présente.

L'installateur modifie précisément **deux fichiers existants** et n'en remplace aucun en bloc :

- `components/admin/scoring-lab-v4-9-2.tsx` : ajout du nouveau module UI, libellés, distinction de courbes, correction du lien.
- `scripts/test-admin-scoring-v4-9-2.mts` : contrôle de compatibilité Next.js 16.

De nouveaux fichiers portent V4.9.3 (modèle pur, composant, tests, installateur, documentation). Aucun changement de route, de schéma, de RLS, d'authentification, d'API XP, de catalogue ou de version des scores n'est introduit.

## Scénarios de recette indispensables

1. `same-item-repeat` dernière mission : **1/7 domaine, 1 notion distincte, 39/40 reprises**. Ne pas prétendre que le score 515 constitue une maîtrise générale fiable.
2. `specialist` dernière mission : **1/7 domaine, 45 notions distinctes**. Score global observé partiel, sciences fort, six domaines non observés.
3. `generalist` dernière mission : **7/7 domaines**. Mention « observations plus diversifiées, calibration nécessaire », pas « niveau validé ».
4. Autre domaine sélectionné avant sa première réponse : aucune note inventée.
5. Les **12 scénarios et tous leurs instants** doivent être interprétables sans mutation ni écart de couverture entre moteurs.
6. Test de sécurité : un joueur non administrateur ne doit pas accéder à `/admin/v4-lab/scoring`. Le test du code serveur ne remplace pas la recette réelle sous navigateur.
7. Page visuellement lisible en 390, 768 et 1440 px ; pas de débordement horizontal ; fonctionnement du slider de missions conservé.
8. V4.7/V4.8 et les XP des joueurs restent inchangés.

## Limites connues et prochain chantier

- Les indices de fiabilité ne sont pas des intervalles de confiance ni des probabilités étalonnées.
- Les 12 scénarios sont synthétiques et n'évaluent pas les biais de contenu ou la justesse du correcteur.
- Un catalogue peut contenir plusieurs notions fortement liées : « 40 IDs distincts » n'implique pas 40 preuves indépendantes.
- La reconstitution historique des vrais KR « avant/après » reste non garantie sans snapshots fiables : ne pas fabriquer de delta à partir de l'état actuel.
- La calibration sur des données historiques dépendra de la disponibilité de versions, présentations, contextes et distracteurs fiables ; les données anciennes sont incomplètes.
- Avant une activation V5, définir métriques évaluées sur un jeu indépendant, critères de stabilité, effets du contexte, audit sécurité/RLS, snapshots immuables, idempotence, rollback, puis décision d'activation distincte.

**Statut : expérimental, lecture seule, aucune publication ni bascule des moteurs.**
