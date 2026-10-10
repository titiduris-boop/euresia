# Correctif de stabilité Eurésia — 10 octobre 2026

## Écart confirmé

Le lot de 195 fiches était bien en base mais le fichier source
`content/trainable-knowledge-catalog-v1.json` conservait les 105 premières.
La lecture des candidates de session faisait aussi un seul filtre Supabase
`in(id, ...)` pour 903 interactions (URL d'environ 35 Ko), ce qui provoquait
des réponses HTTP 400 de `/rest/v1/interactions` visibles dans les logs.

## Modifications ciblées

- Catalogue canonique régénéré à 300 connaissances, contrôlé dans la CI
  par `catalogFromContent(loadApprovedContent())`, provenant des JSON approuvés.
- Chargement des missions paginé par blocs de 500 avec ordre stable.
- Filtres `in()` limités à 120 identifiants, quatre lots au plus en parallèle,
  pour étapes, interactions, connaissances, chapitres, états et thèmes.
- Aucune récupération silencieuse d'une liste partielle en cas d'erreur.
- Tests > 1 000 interactions et 350 missions, contrôle anti-troncature,
  absence de mutations, et suite de non-régression multi-parcours.
- Aucune migration SQL, suppression, recalcul de progression ou réimport.

## Critères de recette

1. GitHub CI et Vercel preview `READY`.
2. Production sur le SHA exact fusionné.
3. Supabase sans 400 sur `/rest/v1/interactions` après appels applicatifs.
4. Vérification réelle avec compte joueur : accueil, connaissances,
   entraînement, mission, révision, classement, social, diagnostic.
   Si cette validation est inaccessible depuis les outils, le signaler
   explicitement plutôt que de conclure qu'elle a été réalisée.

Les 20 fiches legacy et toutes les données joueurs sont préservées.
