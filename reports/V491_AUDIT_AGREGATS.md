# Audit descriptif V4.9.1 — 2026-10-16

> Agrégats extraits en lecture seule ; aucune donnée individuelle incluse. Les taux et intervalles ne constituent PAS une validation IRT, une calibration du niveau des joueurs ou une preuve de causalité.

**476 tentatives** sur 23 comptes ; 111 observations de connaissances déjà rencontrées (23.3 %).
**197 / 476** sans identifiant de version de contenu, **476** sans présentation : replay exact impossible sans enrichissement de nouveaux événements.

## Contexte observé (pas contexte pédagogique garanti)

| Phase / format | Réponses | Réussite observée | Intervalle Wilson descriptif 95 % |
| --- | ---: | ---: | ---: |
| diagnostic / qcm | 7 | non publié (n<15) | — |
| diagnostic / short_answer | 319 | 35.4 % | 30.4 % – 40.8 % |
| diagnostic / true_false | 12 | non publié (n<15) | — |
| mission / qcm | 47 | 78.7 % | 65.1 % – 88.0 % |
| mission / short_answer | 45 | 68.9 % | 54.3 % – 80.5 % |
| mission / true_false | 46 | 82.6 % | 69.3 % – 90.9 % |

## Difficulté éditoriale et format

| Format / difficulté | Réponses | Réussite observée | Intervalle Wilson descriptif 95 % |
| --- | ---: | ---: | ---: |
| qcm / 1 | 28 | 85.7 % | 68.5 % – 94.3 % |
| qcm / 2 | 15 | 60.0 % | 35.7 % – 80.2 % |
| qcm / 3 | 8 | non publié (n<15) | — |
| qcm / 4 | 3 | non publié (n<15) | — |
| short_answer / 1 | 124 | 50.8 % | 42.1 % – 59.4 % |
| short_answer / 2 | 150 | 36.7 % | 29.4 % – 44.6 % |
| short_answer / 3 | 83 | 31.3 % | 22.4 % – 41.9 % |
| short_answer / 4 | 7 | non publié (n<15) | — |
| true_false / 1 | 24 | 91.7 % | 74.2 % – 97.7 % |
| true_false / 2 | 16 | 75.0 % | 50.5 % – 89.8 % |
| true_false / 3 | 16 | 68.8 % | 44.4 % – 85.8 % |
| true_false / 4 | 2 | non publié (n<15) | — |

## Comparaison illustrative de la formule — NON calibrée

Valeurs P calculées avec **theta hypothétique = 500**, contrairement aux taux ci-dessus calculés sur des joueurs de capacités inconnues. Les groupes ne sont donc pas comparables statistiquement.

| Format / difficulté 2 | P hypothétique à theta 500 |
| --- | ---: |
| qcm | 84.4 % |
| true_false | 89.6 % |
| short_answer | 79.1 % |

## Décisions autorisées / non autorisées

- **OK :** tester un amortissement des répétitions et un plafond par session sur données entièrement synthétiques, en gardant les paramètres versionnés.
- **Non :** régler des ancres définitives en comparant ces taux à une prédiction à theta 500 ; les cohortes, formats et questions ne sont pas interchangeables.
- **Non :** rejouer les 476 réponses comme des événements exacts : versions, présentations, choix proposés et contexte pédagogique complet peuvent manquer.
- **À prévoir :** enregistrer sur les NOUVEAUX événements un contexte attesté, une version de contenu, une définition/optionCount immuable et une identité d'interaction/version stable, après revue sécurité et RLS.
- **À mesurer :** stabilité par joueur et connaissance distincte, qualité des distracteurs, justesse de correction des réponses courtes, biais selon l'onboarding et les missions, calibration sur hold-out avant rollout.

Les intervalles Wilson ne sont ici qu'une indication de taille d'échantillon ; les répétitions au sein des mêmes joueurs et items violent leur hypothèse d'indépendance.
