# Culture G V3 — Intégration hors ligne et PostgreSQL isolé

Branche `feat/culture-g-v3-integration-staging`, base `6458032`. Aucune modification de production, de Vercel, de `content/nodes` ou du moteur de progression.

## Porte 1 : catalogue reproductible

Le propriétaire accepte les 900 propositions en l'état dans sa demande d'intégration. Cette décision autorise leur préparation technique ; les 96 réserves et les statuts sources restent intacts. Aucun accord de publication n'en découle.

```powershell
node scripts/build-culture-g-v3-staging.mts
node scripts/test-culture-g-v3-staging.mts
node scripts/test-culture-g-v3-catalog.mts --complete
```

Le générateur lit uniquement l'inventaire et les trente lots finaux, et contrôle les empreintes LF des 300 fichiers canoniques sans les modifier. Il n'utilise ni `.env`, ni réseau, ni client de base. Les sept artefacts privés restent dans `artifacts/culture-g-v3/`, ignoré de Git : manifeste, connaissances, interactions publiques, solutions privées, traçabilité éditoriale, correspondance des remplacements, diff exhaustif avant/après. Ne pas servir ce dossier au navigateur. L'empreinte de chaque fichier est figée dans `STAGING_ARTIFACTS_SHA256.json` ; les tests échouent en cas de dérive.

L'export comporte 300 connaissances, 900 interactions, sept domaines. Difficultés : 78 / 329 / 388 / 97 / 8. Le diff contient les 900 lignes, y compris celles dont certains champs restent identiques : 883 énoncés, 895 corrections, 271 payloads publics, 408 solutions et 509 difficultés diffèrent de V2. Les différences de solutions sont des comparaisons JSON, pas un décompte de changements sémantiques de notation. Quatre réponses courtes deviennent QCM ; aucun domaine ne change.

Les 295 connaissances conservées gardent leur UUID ; les cinq remplacements obtiennent des UUIDv5 déterministes dans un namespace dédié, ainsi que leurs quinze interactions. Les anciens UUID et slugs restent dans la correspondance. Il s'agit de 300 emplacements éditoriaux V3, pas d'une suppression des cinq connaissances historiques. Aucun KR ni autre état joueur n'est transféré. Pour une interaction conservée, le nouvel objet immuable se distingue par la clé composée `(release_id, interaction_id)` ; le changement de type ne doit jamais réinterpréter une ancienne version.

Le contrat est volontairement indépendant du format d'import V2 : difficultés et types ne satisfont plus ses invariants. Tous les fichiers portent `NOT_FOR_IMPORT`. Ne pas les passer à `import-all-content`, `stage_content_release_v2` ou une activation réelle. L'identifiant de release dépend du contenu et des sources normalisées LF, sans horodatage ni SHA de commit autoréférent.

Les contrôles couvrent les bonnes clés QCM et les quatre options, les deux valeurs vrai/faux, toutes les variantes courtes et les exemples acceptés/refusés avec le correcteur réel. Les jointures publiques/privées et avant/après sont vérifiées sur les 900 lignes. Quinze sondes rejettent les omissions, doublons, mauvaises identités, dérives de source, niveaux invalides, solutions incohérentes, substitutions erronées et champs privés inattendus. Ces tests ne prétendent pas prouver la vérité factuelle ou la plausibilité de chaque distracteur.

## Suite SQL

Préparation isolée après réussite de la porte 1. Les tests et limites de compatibilité seront consignés ici ; aucune activation applicative ne découle d'un passage SQL local.
