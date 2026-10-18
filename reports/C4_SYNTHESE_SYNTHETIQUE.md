# Candidate 4 - Resultats synthetiques verificables

> Les colonnes ci-dessous proviennent du NOUVEAU moteur Candidate 4 uniquement.
> Les chiffres des anciens moteurs V0.1/Candidate 3 sont volontairement exclus ici :
> ces modules doivent etre executes dans le vrai depot local Windows.
> Aucune donnee personnelle, aucun echantillon de joueurs, aucun parametre calibre.

| Profil synthetique | Tentatives | C4 specification | C4 protegee | Max saut brut | Max saut protege | Couverture |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| beginner-regular | 30 | 417.99 | 428.6 | 41.83 | 32 | 0.1429 |
| expert | 40 | 746.1 | 730.54 | 47.48 | 32 | 0.1429 |
| fragile | 28 | 281.36 | 293.42 | 35.55 | 31.11 | 0.1429 |
| irregular | 18 | 389.18 | 398.22 | 35.55 | 31.11 | 0.1429 |
| specialist | 45 | 755.27 | 740.75 | 47.48 | 32 | 0.1429 |
| generalist | 49 | 542.8 | 536.22 | 48 | 32 | 1 |
| same-item-repeat | 40 | 544.86 | 528.18 | 12.52 | 9.39 | 0.1429 |
| same-node-variants | 30 | 479.6 | 480.58 | 36.92 | 32 | 0.1429 |
| isolated-error | 21 | 517.42 | 513.47 | 18.58 | 18.55 | 0.1429 |
| perfect-hard | 35 | 904.59 | 873.57 | 54.7 | 32 | 0.1429 |
| perfect-easy | 35 | 545.93 | 542.19 | 5.3 | 3.98 | 0.1429 |
| lesson-only | 25 | 534.29 | 534.29 | 2.82 | 2.82 | 0.1429 |

Exemples unitaires du cahier des charges : question facile (b=300) juste = +6.26, fausse = -33.74 ; question difficile (b=700) juste = +23.74, fausse = -16.26 (theta=500, K=40, QCM quatre options).

Une question initiale tres facile ratee (difficulte 1, theta=500) provoque -74.70 points dans le profil de reference contre -32 avec la variante protegee.

Le profil `same-item-repeat` ne cree qu une connaissance distincte et sa fiabilite Candidate 4 demeure faible malgre 40 reponses.

Tous ces calculs sont des simulations mathematiques : pas de verdict de calibration ni de validation pedagogique.
