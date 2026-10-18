# Chantier 2 — Équilibrage adaptatif V3

Date : 15 octobre 2026. Branche de travail : `feat/culture-g-v3-integration-staging`.

## Constat mesuré sur le catalogue V3 actif (lecture seule)
Les 300 connaissances regroupent chacune trois questions. Une mission est classée au niveau maximal de ses trois questions. Distribution vérifiée en SQL : 45 missions de plafond 2, 167 de plafond 3, 80 de plafond 4, 8 de plafond 5.

| Domaine | Total | Plafond 2 | Plafond 4–5 |
| --- | ---: | ---: | ---: |
| Arts & Culture | 44 | 6 | 10 |
| Économie | 42 | 5 | 14 |
| Géographie | 42 | 10 | 7 |
| Histoire | 45 | 9 | 11 |
| Politique & Institutions | 42 | 2 | 15 |
| Sciences | 46 | 6 | 13 |
| Sport | 39 | 7 | 18 |

Le catalogue débutant est donc limité en Politique & Institutions, avec risque de répétition précoce. Les 78/329/388/97/8 interactions par difficulté ne sont **pas** les nombres de missions admissibles, puisque toutes les trois questions d'une mission sont jouées.

## Règle ajoutée (sans migration SQL)
- Le moteur conserve le KR fiable **par domaine**, distinct des XP, des scores de ligue et du KR global.
- Tant qu'au moins trois missions d'un domaine sont accessibles au niveau demandé, aucune augmentation de plafond n'est effectuée.
- Lorsque moins de trois missions sont accessibles, l'algorithme attend **au moins deux missions déjà terminées dans ce même domaine sur sept jours**.
- Après ces deux missions, l'algorithme autorise **un unique niveau adjacent** supplémentaire.
- Sans KR fiable dans le domaine, le plafond absolu reste **3**, quel que soit le KR global.
- Avec KR établi, le plafond ne dépasse jamais 5. En l'absence de candidat admissible, le repli de proximité déjà existant est conservé.
- Les règles ne recalculent ni le KR ni les XP ; elles ne changent pas les duels, le défi du jour, les résultats passés ou les sessions enregistrées.

## Garde-fous de recette
Les tests automatisés couvrent le joueur novice, l'exposition insuffisante, un domaine riche, le plafond 3 sans KR fiable et un joueur expert. Les CI V3, stabilité et PostgreSQL doivent être vertes avant tout nouveau déploiement Vercel.

## À mesurer en bêta
Suivre par domaine : fréquence de répétition des missions, pourcentage de bonnes réponses et évolution des réussites par niveau après deux missions. Corriger les seuils uniquement sur des retours observés ; ne pas attribuer une hausse automatique du KR aux simples complétions de missions.
