# Eurésia — V4.9.1 : stabilité et audit de calibration (expérimental)

Date : 16 octobre 2026. Dépendance : **commit local `c859d30`** (V4.9 C4) après `e96f73e` (V4.8), branche `feat/culture-g-v3-integration-staging`.

## Objectif et décision

Comparer la V4 Candidate 4 `guarded` à un **profil de stabilité additionnel**, sans changer les scores ou l'experience des joueurs. Il ne s'agit **pas** d'une calibration statistique du modèle. Les paramètres numériques sont des **hypothèses configurables**, versionnées, à mesurer et éventuellement rejeter.

La formule Elo/IRT d'origine reste dans `knowledge-rating-v4-candidate-4.ts` ; Candidate 3, V0.1, XP, jeux, états de connaissances, historiques, slugs et fonctionnalités d'authentification ne sont pas modifiés.

## Fichiers et fonctionnement

- `lib/learning/knowledge-rating-v4-candidate-4-stability.ts` : nouveau moteur pur et versionné ; importe l'ancien Candidate 4 sans le modifier.
- `scripts/test-v4-candidate-4-stability.mts` : vérifie déterminisme, idempotence, anti-double-compte, fiabilité, plafonnement, répétitions, isolation et absence de mutation.
- `scripts/compare-v4-candidate-4-stability.mts` : douze scénarios de réponses **synthétiques**, C4 `guarded` vs stabilité, plus prior hypothétique 400 pour analyse de sensibilité uniquement.
- `scripts/analyse-v4-candidate-4-calibration.mts` : Wilson descriptif et limites des **agrégats** réels ; aucun accès réseau ni base.
- `reports/V491_AGGREGATS_LECTURE_SEULE_2026-10-16.json` : agrégats uniquement, aucun identifiant de joueur ou tentative.
- `reports/V491_AUDIT_AGREGATS.md` : statistiques descriptives et limites.
- `reports/V491_COMPARAISON_12_SCENARIOS.md` : comparaison synthétique calculée.

## Paramètres de stabilité (non retenus pour le jeu)

Le profil conserve le prior de 500, les ancres de difficulté et les paramètres de base `CANDIDATE4_GUARDED_CONFIG`. Il ajoute :

- `nodeRepeatDecay = 0.75` : répétition d'une même **connaissance** moins informative, indépendamment de la variante de question ; multiplicateur `max(0.08, 1/(1 + 0.75 × répétitions antérieures de la connaissance))`.
- `nodeRepeatFloor = 0.08` : ne pas annuler totalement la preuve apportée par les révisions ; ce plancher est encore arbitraire.
- `maxAbsPerDomainSession = 45` : limite la **somme des variations absolues** dans un domaine et une session, en plus de la limite de 32 points par réponse héritée de `guarded`.

L'ordre des événements est déterministe `(answeredAt, attemptId)`. Le moteur **réexécute** le scoring à chaque événement avec la nouvelle valeur `theta`, plutôt que de corriger le score final après coup. La fiabilité du modèle initial est conservée : elle dépend des connaissances distinctes, et non du nombre brut de réponses. Un doublon d'événement ne crée ni variation ni connaissance supplémentaire.

### Limites connues du profil de stabilité

- L'amortissement à vie d'une même connaissance peut sous-pondérer un rappel vraiment indépendant plusieurs mois plus tard. Avant toute activation, tester une prise en compte du délai et des contextes de révision certifiés.
- Une limite de mouvement en valeur absolue par session peut ignorer des observations significatives arrivées en fin de longue session : étudier cap sur mouvement net, rareté des gros deltas et robustesse à la segmentation artificielle des sessions.
- Les valeurs de maîtrise restent sensibles au prior 500 et aux ancres éditoriales non calibrées ; une étude de sensibilité compare un prior 400, mais **ne préconise pas** cette valeur.
- La fiabilité est une heuristique, **pas** une incertitude statistique `sigma` ni un intervalle probabiliste calibré.
- Certains états/progressions originels ont un historique plus complet que les candidats expérimentaux : ne jamais présenter une évolution historique V4 non enregistrée comme un delta réel.

## Lecture agrégée réelle du 16/10/2026

Les requêtes **SELECT uniquement** ont renvoyé 476 tentatives couvrant 23 comptes, dont 111 observations d'une connaissance déjà rencontrée (23,3 %) et 18 répétitions de la même interaction. Les populations du diagnostic et des missions sont différentes : réponses courtes 113/319 en diagnostic (35,4 %) versus 31/45 en mission (68,9 %). Cette différence **ne peut pas** être attribuée à un effet du contexte sans contrôler la difficulté, les questions, les joueurs et le correcteur.

Historique incomplet pour un backtest exact : 197 tentatives sans version de contenu et 476 sans référence de présentation. Une mission ne prouve pas automatiquement que la réponse a été fournie immédiatement après lecture d'une fiche. Le nombre d'options QCM et la version d'énoncé doivent être attestés. Les échantillons de difficulté élevée sont insuffisants.

## Vérifications et critères de passage

Dans la racine du projet, avec les fichiers V4.9.1 copiés :

```powershell
node scripts/test-v4-candidate-4.mts
node scripts/test-v4-candidate-4-stability.mts
node scripts/compare-v4-candidate-4.mts
node scripts/compare-v4-candidate-4-stability.mts
node scripts/analyse-v4-candidate-4-calibration.mts
npm run check:local
npm run build
```

Les tests du moteur V4.9.1 et des agrégats ont été exécutés dans l'environnement de préparation ; **`check:local`, build et l'ancienne comparaison V0/C3 doivent être relancés dans le vrai dépôt local** et ne sont pas prétendus validés ici. Tests de pureté TypeScript vérifiés sur les modules C4/C4.9.1 isolés.

Pour enregistrer des fichiers locaux supplémentaires de comparaison :

```powershell
node scripts/compare-v4-candidate-4-stability.mts --write-report
node scripts/analyse-v4-candidate-4-calibration.mts --write-report
```

Ces commandes écrivent des rapports **dans le dépôt local uniquement**, jamais dans Supabase.

## Étape V4.9.2 après validation

Définir un contrat d'événement immuable et un snapshot avant/après pour **les nouvelles missions** : contexte pédagogique certifié, version de scoring, version éditoriale/release, ID d'interaction, type et nombre d'options, horodatage, déduplication de session, et preuves de domaine/fiabilité. Le définir sous revue RLS et sécurité, **sans migration ou écriture** pour l'instant. Une vue admin 100 % lecture seule pourra comparer V0/C3/C4/C4.9.1 sur données effectivement qualifiées.

**Aucune publication, push, modification de la production ou création de compte test n'est autorisée par ce pack.**
