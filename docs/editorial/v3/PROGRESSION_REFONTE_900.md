# Culture G V3 — Progression de la refonte des 900 interactions

État du 14 octobre 2026. **Propositions séparées, aucune publication, aucune validation humaine supposée.**

Branche : `content/culture-g-v3-pilote-70` ; [PR #69](https://github.com/titiduris-boop/euresia/pull/69) Draft. Pilote initial : `b471f0f162cdd9904df67841e00edfb66400c525`. Main audité : `85a93d5`, intégré à la branche de proposition pour conserver les duels de 20 secondes. Les travaux d’authentification présents sur main sont conservés ; les branches non fusionnées restent intactes.

## Couverture réelle

**328/900 interactions examinées et proposées ; 572 restantes.** Les 900 UUID sont inventoriés, mais l’inventaire seul ne vaut pas examen éditorial. Les références proviennent de Git V2 et d’une capture éditoriale locale vérifiée du 13 octobre (empreinte dans le JSON), sans connexion Supabase. Cette capture ancienne sert aux identités, jamais à publier.

| Domaine | Examinées | Total | Restantes | Connaissances entièrement examinées |
| --- | ---: | ---: | ---: | ---: |
| Histoire | 135 | 135 | 0 | 45/45 |
| Géographie | 126 | 126 | 0 | 42/42 |
| Sciences | 19 | 138 | 119 | 3/46 |
| Arts & Culture | 12 | 132 | 120 | 0/44 |
| Politique & Institutions | 12 | 126 | 114 | 0/42 |
| Économie | 12 | 126 | 114 | 0/42 |
| Sport | 12 | 117 | 105 | 0/39 |

Pilote d’accueil réexaminé : **70/70**. Pilote avancé lié à un UUID et réexaminé : **14/14**. Les brouillons initiaux restent préservés dans leurs fichiers ; les nouvelles décisions priment uniquement dans `propositions/`.

## Difficultés et décisions

| Difficulté | 1 | 2 | 3 | 4 | 5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Interactions proposées | 60 | 132 | 108 | 25 | 3 |

Catégories par interaction : A 144, B 130, C 48, D 6. Connaissances concernées : A 107, B 92, C 39, D 2 ; ces ensembles peuvent se recouper et ne s’additionnent pas. Une catégorie D exige une correspondance explicite vers la connaissance de remplacement.

**46 propositions à arbitrer** ; 282 à valider humainement. Aucun résultat bêta ni accord V3 n’est enregistré. Les niveaux sont estimés éditorialement, sans imposer la distribution indicative comme quota.

## Vérifications et limites

Le test `node scripts/test-culture-g-v3-catalog.mts` vérifie 900 références, l’intégrité des 300 fichiers publiés (fins de ligne CRLF/LF neutralisées pour Windows/Linux), les UUID/slugs, les solutions, les options, les changements de type/niveau/notation, les sources et les exemples du correcteur réel. Des sondes de mutation vérifient le refus des références et clés invalides. `--complete` exige 900 propositions et cinq niveaux par domaine : le chantier partiel ne peut pas passer ce contrôle final.

Les accès aux sources sont décrits par question : page consultée, extrait de recherche ou accès refusé. Un extrait ne prouve pas la consultation intégrale. Les QCM restent soumis à une revue humaine sémantique. Les tests ne prouvent ni l’intérêt, ni la difficulté ressentie, ni l’absence de toute réponse défendable.

Les changements de type et niveau restent des propositions : le protocole de release V2 exige actuellement leur stabilité. Une future release V3 demandera une conception compatible avec les sessions et versions historiques ; aucun assouplissement n’est appliqué ici.

## Reprise

Poursuivre d’abord les propositions pilotes restantes, puis l’Histoire et les autres domaines dans l’ordre de mission. Première interaction non examinée dans l’ordre actuel de l’inventaire : `antibiotiques-resistance-selection-qcm` (Sciences). Consulter le rapport de chantier et les fichiers de lots pour les vérifications réellement exécutées.

Ne modifier ni `content/nodes`, ni les versions V1/V2, ni le moteur de progression. Aucune migration, synchronisation, fusion ou publication n’est autorisée.
