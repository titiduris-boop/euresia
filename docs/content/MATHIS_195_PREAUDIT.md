# Lot Mathis — pré-audit des 195 connaissances (2026-10-10)

Source historique : [`docs/archive/2026-10/sources/Euresia_progression_195_connaissances.zip`](../archive/2026-10/sources/Euresia_progression_195_connaissances.zip), initialement présent à la racine et fourni séparément par l'utilisateur. Cet instantané de pré-audit est conservé pour la traçabilité ; il ne décrit pas le statut actuel des 300 fiches.

## Contrôles techniques
- 195 JSON dans `content/nodes/`, 195 slugs distincts, 195 noms de fichiers cohérents avec leur slug.
- Aucune collision exacte de **nom de fichier** avec les 105 JSON de `main`. Objectif théorique après intégration : 300 fichiers JSON.
- 585 interactions : 195 QCM, 195 TRUE_FALSE, 195 SHORT_ANSWER.
- 585 sources **listées** (sans vérification indépendante de disponibilité/pertinence).
- Sept domaines : Arts & Culture 26, Économie 29, Géographie 29, Histoire 28, Politique & Institutions 28, Sciences 27, Sport 28.
- Toutes les fiches sont `editorial_review.status = pending` ; **aucune ne peut être publiée en statut validated sans revue éditoriale**.
- Vérification statique des attributs courants, trois interactions, solutions renseignées et points clés : aucune anomalie détectée dans ce contrôle préliminaire.

## Recouvrements sémantiques possibles (relecture obligatoire)

Ces ressemblances de slugs ne prouvent ni identité ni différence des connaissances.

| Nouvelle fiche Mathis | Fiche GitHub actuelle |
|---|---|
| football-hors-jeu-regle | regle-hors-jeu-football |
| routes-soie-echanges | routes-soie-echanges-eurasiens |
| inflation-mesure-pouvoir-achat | inflation-pouvoir-achat |
| transition-demographique-etapes | transition-demographique |
| avantage-comparatif-specialisation | avantage-comparatif |
| chute-empire-romain-occident | empire-romain-occident-476 |
| basketball-regle-24-secondes | basketball-24-secondes-possession |
| monnaie-fonctions-confiance | monnaie-trois-fonctions |
| marathon-origines-distance | marathon-distance-42195 |
| imprimerie-gutenberg-revolution | invention-imprimerie-gutenberg |
| separation-pouvoirs-regimes / separation-pouvoirs-montesquieu | separation-pouvoirs-principe |
| institutions-onu-conseil-securite | conseil-securite-onu-droit-veto |

Attention : `declaration-droits-homme-1789` n'est pas identique à `declaration-universelle-droits-homme` ; `offre-demande-travail` peut porter sur un sujet différent de `offre-demande-prix`.

## Suite
1. Extraire exclusivement les 195 JSON dans cette branche, sans modifier les 105 déjà approuvés.
2. Lancer `node scripts/validate-all-content.mjs`, `node scripts/audit-content-quality-v2.mjs` et `node scripts/import-all-content.mjs --dry-run`.
3. Examiner les risques de doublons sémantiques et de questions trop génériques ; vérifier les sources.
4. Garder le statut `pending` jusqu'à validation éditoriale. Ne pas lancer `--publish-approved` ou `--sync` à ce stade.
5. Ouvrir une PR brouillon, vérifier CI et revue, puis réaliser une publication ciblée des fiches approuvées dans Supabase suivie de `sync-missions`.

**Aucune modification de la base de production n'est autorisée par ce rapport.**
