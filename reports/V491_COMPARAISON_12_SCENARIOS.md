# Eurésia — V4.9.1, 12 scénarios synthétiques

> Lecture seule, aucun joueur réel. Candidate 4.9.1 = profil EXPÉRIMENTAL, non calibré et non connecté aux parcours joueurs.
> C4 Guarded et V4.9.1 utilisent le même prior 500. La colonne 400 est une sensibilité hypothétique, PAS une recommandation.

| Scénario | N | Notions distinctes (Sciences) | C4 guarded | V4.9.1 | V4.9.1 prior 400 | Fiabilité | Δ max/réponse |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| beginner-regular | 30 | 30 | 428.6 | 428.6 | 360.32 | 0.68 | 32 |
| expert | 40 | 40 | 730.54 | 731.62 | 677.29 | 0.66 | 32 |
| fragile | 28 | 28 | 293.42 | 298.14 | 248.76 | 0.68 | 24.01 |
| irregular | 18 | 18 | 398.22 | 415.59 | 356.53 | 0.72 | 21.53 |
| specialist | 45 | 45 | 740.75 | 741.76 | 691.14 | 0.66 | 32 |
| generalist | 49 | 7 | 536.22 | 536.22 | 458.12 | 0.47 | 32 |
| same-item-repeat | 40 | 1 | 528.18 | 514.96 | 424.13 | 0.14 | 9.39 |
| same-node-variants | 30 | 3 | 480.58 | 475.52 | 402.68 | 0.35 | 32 |
| isolated-error | 21 | 21 | 513.47 | 513.47 | 436.74 | 0.71 | 18.55 |
| perfect-hard | 35 | 35 | 873.57 | 834.64 | 762.34 | 0.66 | 32 |
| perfect-easy | 35 | 35 | 542.19 | 542.19 | 470.44 | 0.66 | 3.98 |
| lesson-only | 25 | 25 | 534.29 | 534.29 | 454.04 | 0.27 | 2.82 |

Profil : version v4-c4-stability-experiment-2026-10-16; nodeRepeatDecay=0.75, floor=0.08, cap par domaine/session=45.

**Réserves** : les difficultés et les réponses sont simulées. Impossible de conclure qu'un prior ou une ancre est calibré. La comparaison avec V0/C3 est assurée séparément par `scripts/compare-v4-candidate-4.mts`.
