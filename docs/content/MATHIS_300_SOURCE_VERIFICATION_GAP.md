# Sources documentaires — contrôle de couverture (2026-10-10)

Le fichier d'audit `scripts/audits/mathis-195-v1.json` est l'inventaire **historique du lot initial** de 195 fiches. Ne pas le confondre avec le catalogue final : neuf doublons ont été retirés et neuf sujets différents ajoutés.

Sur le lot initial, **585 références** correspondent à **280 URL distinctes**. Répartition des signalements de cet audit automatique (catégories, pas vérification d'exactitude) :

| Catégorie | Nombre |
|---|---:|
| URL à l'apparence spécifique, **non vérifiée** | 326 |
| Accueil / répertoire générique non probant | 253 |
| Pages commerciales à documenter | 2 |
| Page de prix Nobel mal attribuée au sujet Dostoïevski | 1 |
| Pages dont le thème a été contrôlé, preuve détaillée restant à revoir | 2 |
| Convention UNESCO ne correspondant pas à l'objet | 1 |
| **Total** | **585** |

## Critère pour le passage en `approved`
Pour chaque nouvelle fiche, conserver **au moins une source directement pertinente et documentée**, démontrant le fait central et la bonne réponse, et assurer la concordance des trois corrections. Une page d'accueil ne suffit pas. Le champ `accessed_at` hérité ne prouve pas que la page a été consultée.

## État
- Revue sémantique de 52 rapprochements documentée dans `MATHIS_195_REVIEW_MATRIX.md`.
- Neuf doublons supprimés ; neuf fiches de remplacement en `pending`, avec URL thématique non certifiée par consultation automatisée.
- Les sites Britannica n'ont pas pu être ouverts par l'outil de recherche dans cette session ; le British Museum a renvoyé HTTP 403 dans cette session. Ces erreurs **n'invalident pas** les faits mais ne constituent **pas** une preuve de vérification.
- **Aucune nouvelle fiche n'est encore suffisamment traçable pour être globalement déclarée approuvée** sur la seule base du rapport existant.

La mise en production généralisée demeure bloquée par cette vérification éditoriale ; ne pas déplacer arbitrairement toutes les fiches vers `approved`.

## Vérification spécifique des 9 remplacements (10 octobre 2026)

Les neuf fiches de remplacement possèdent désormais une référence précise et consultable, contre leurs anciennes URL génériques/non accessibles :

| Fiche | Référence éditoriale |
|---|---|
| Osmose | OpenStax Biology 2e, 5.2 Passive Transport |
| Effet Doppler | NASA JPL, Exploring the Doppler Effect With NASA |
| Mitose | NIH NHGRI, Talking Glossary of Genetic Terms |
| Traité de Tordesillas | UNESCO Memory of the World, Treaty of Tordesillas |
| Pierre de Rosette | British Museum, Everything you ever wanted to know about the Rosetta Stone |
| Effet de Coriolis | NOAA, The Coriolis Effect |
| Fugue musicale | Open Music Theory, High Baroque Fugal Exposition |
| Habeas corpus | Cornell Law School, Legal Information Institute |
| Coût marginal | OpenStax Principles of Microeconomics 2e, 7.3 Costs in the Short Run |

Ces neuf pages ont été retrouvées via la recherche documentaire et leur contenu descriptif confronte les affirmations centrales. **Les 186 fiches Mathis conservées ne sont pas automatiquement couvertes par cette vérification.**
