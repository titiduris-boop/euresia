# Euresia V4.9 - Candidate 4 (Elo contextualise) : prototype sans activation

Date : 2026-10-16. Base locale attendue : commit `e96f73e` sur `feat/culture-g-v3-integration-staging`.

## Etat et regles de securite

- Prototype **SHADOW, en lecture et en memoire seulement**. AUCUNE integration au jeu, au laboratoire admin, aux tables Supabase ou aux flux XP.
- Les scores V0.1, V4 Candidate 3, historiques, badges, XP, classements, duels, catalogue V2/V3 et politiques d'authentification ne sont pas touches.
- Aucun renommage de slugs, aucun nouveau schema, aucune migration, aucun push, aucun deploiement.
- La formule est *inspiree d'Elo et de l'IRT* : les difficultes, l'incertitude et les parametres ne sont PAS statistiquement calibres.

## Fichiers ajoutes

- `lib/learning/knowledge-rating-v4-candidate-4-config.ts` : deux jeux de parametres immuables et versionnes.
- `lib/learning/knowledge-rating-v4-candidate-4.ts` : probabilite, K degressif, replay, domaine/global, fiabilite heuristique et trace.
- `scripts/test-v4-candidate-4.mts` : tests mathematiques, idempotence, repetition, fiabilite, separation des domaines.
- `scripts/compare-v4-candidate-4.mts` : comparaison SUR LES MEMES REPONSES SYNTHETIQUES, via les vrais modules `mastery-v0`, `knowledge-rating-v0` et `knowledge-rating-v4-candidate-3` du depot local.
- `reports/C4_SYNTHESE_SYNTHETIQUE.md` : resultats des deux variantes Candidate 4 uniquement, executes dans l'environnement de preparation. Les colonnes V0.1 et C3 sont a executer dans le vrai depot local.

## Parametres

### Profil de reference (`v4-c4-spec-2026-10-16`)

Conserve le calcul fourni dans le document de specification :

`P = c + (1-c) * sigmoid((theta-b)/150)`

`delta = K_eff * poids_importance * poids_format * (resultat-P)`

`K_eff = K_contexte * max(0.4, 1/(1+n/40))`

- theta initial = 500, ancres de difficulte `150/300/500/700/850`.
- c = 1 / nombre d'options QCM ; 0.5 vrai/faux ; 0 reponse courte.
- K : initial=80, deep_test=40, review=25, lesson=12.
- Poids importance 1..5 : 0.6 / 0.8 / 1 / 1.2 / 1.4.
- Poids format : QCM=1, vrai/faux=0.7, court=1.2.
- Pas de plafonnement additionnel de delta (hors score 0..1000).

### Profil alternatif (`v4-c4-guarded-2026-10-16`)

Hypotheses non etalonnees pour limiter la volatilite et le farming :

- K initial=60, deep_test=35, review=25, lesson=12.
- Plafond de variation absolue a 32 points par reponse.
- Meme noeud de connaissance dans la meme session : multiplicateur 0.30 apres la premiere reponse.
- Meme interaction revue moins de 24 heures apres : multiplicateur 0.15 ; apres 24 heures : 0.60.
- Reponse avec indice : multiplicateur 0.50 ; plusieurs tentatives : 0.55.
- Une interaction identique deja traitee dans la meme session est ignoree. Un meme `attemptId` avec un payload divergent est rejete.

AUCUN de ces coefficients ne doit etre active en production sans calibration et revue pedagogique.

## Fiabilite et couverture

Le score de maitrise est calcule par domaine. Le global est la moyenne des domaines OBSERVES, et affiche explicitement :

- `breadth` : domaines observes / 7 ;
- `status` : `partial` ou `all-domains-observed` ;
- `reliability` : heuristique basee sur le nombre de connaissances DISTINCTES, le format et le contexte ; **pas une probabilite de justesse ni un sigma IRT** ;
- `scoredAnswers` : nombre de reponses effectivement retenues pour le calcul.

Six domaines non observes ne deviennent PAS six notes artificielles a 500. En revanche, un score global partiel ne se compare pas directement a un score sur sept domaines.

## Contrat d'entree

Chaque tentative candidate requiert :

`attemptId`, `contentReleaseId`, `domainId`, `knowledgeNodeId`, `interactionId`, `sessionId`, `answeredAt` ISO avec zone, `difficulty` 1..5, `importance` 1..5, `format`, `context`, `isCorrect`.

- Pour QCM, `optionCount` est OBLIGATOIRE ; aucune hypothese 4 options par defaut sur l'historique.
- Formats acceptes : `qcm`, `true_false`, `short_answer`.
- Contextes acceptes : `initial`, `deep_test`, `lesson`, `review`.
- `hintUsed` et `attemptNumber` sont optionnels dans l'experimentation (defauts : sans indice, premiere tentative).
- Replay par ordre (`answeredAt`, `attemptId`), stable et non mutateur ; collisions d'identifiants contradictoires rejetees.
- Les traces incluent `paramsVersion`, `contentReleaseId`, theta avant/apres, probabilite attendue, K et delta applique.

## Donnees existantes et compatibilite

Audit en lecture seule du 16 octobre 2026 : 476 tentatives, 23 joueurs, 197 tentatives sans `content_release_id` et 476 sans `presentation_id` ; le contexte `initial` / `deep_test` / `lesson` / `review` et le nombre d'options ne sont pas fiables pour un replay integral sur la seule table `attempts`.

NE PAS affecter arbitrairement `lesson`, `deep_test` ou quatre options aux tentatives historiques manquantes. Les snapshots historiques ne doivent pas etre inventes. Etudier des contrats de journal immutable AVANT tout usage reel.

## Tests et verification

Dans la racine du projet local :

```
node scripts/test-v4-candidate-4.mts
node scripts/compare-v4-candidate-4.mts
npm run check:local
npm run build
```

Le comparateur affiche douze profils de reponses synthetiques et teste notamment l'effet des questions difficiles, du contenu repete et du plafonnement des pertes. Option : `node scripts/compare-v4-candidate-4.mts --write-report` cree `reports/v4-candidate4/comparison.md` et `.json` (de nouvelles sorties locales, a ne pas commiter aveuglement).

Comparer les TENDANCES et les deltas : V0.1 s'ancre initialement a 300 ; Candidate 4 demarre a 500. Le score absolu brut n'est pas directement comparable sans etalonnage. Les exemples de questions du document source sont controles numeriquement a +/- 0.1.

## Critere de passage a V4.9 etapes suivantes

1. Tests Node et TypeScript du VRAI depot local reussis, comparateur V0/C3/C4 complet.
2. Valider les hypotheses de difficulte et de reussite par format avec des donnees bien qualifiees.
3. Definir un journal de tentative/snapshot immutable avant-apres mission, incl. versions, formats/options et contextes.
4. Exposer une comparaison ADMIN, lecture seule, sans activer le calcul Candidate 4 pour les joueurs.
5. Decision distincte, mesure de derive, rollback et validation humaine avant toute mise en production.

Ce paquet ne marque pas V4.9 complet ni le nouveau scoring adopte.
