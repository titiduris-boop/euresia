# Eurésia — État consolidé de la revue (10 octobre 2026)

## Périmètre
- **300 JSON sur la branche** = 105 historiques approuvés inchangés + 195 nouveaux JSON encore `pending`.
- 9 doublons initiaux retirés et remplacés par 9 connaissances inédites (voir `MATHIS_195_DUPLICATE_EXCLUSIONS.md`).
- 52 rapprochements originaux examinés ; les neuf paires `DOUBLON` ont été traitées par retrait des nouveaux doublons ; les dix `REVOIR` ont été **réécrites sur un angle d'évaluation distinct**. Le tableau d'origine `MATHIS_195_REVIEW_MATRIX.md` conserve la trace du diagnostic *avant* ces réécritures.

## Les 10 différenciations appliquées
| Slug nouveau | Connaissance distincte désormais évaluée | Source de référence ciblée |
|---|---|---|
| `avantage-comparatif-specialisation` | Application chiffrée des coûts d'opportunité entre deux pays | OMC, World Trade Report 2008 |
| `biens-publics-rivalite-exclusion` | Ressource commune (rivale et non excluable) plutôt que bien public pur | OpenStax, Public Goods |
| `externalites-couts-sociaux` | Calcul coûts sociaux = coûts privés + coûts externes | OpenStax, Economics of Pollution |
| `monnaie-fonctions-confiance` | Confiance dans l'acceptation de monnaie fiduciaire | BCE, What is money? |
| `routes-soie-echanges` | Diffusion du bouddhisme et des idées | UNESCO, About the Silk Roads |
| `selection-naturelle-evolution` | Dérive génétique aléatoire versus sélection naturelle | NHGRI, Genetic Drift |
| `jeux-olympiques-histoire-symboles` | Signification des anneaux olympiques, non plus Athènes/1896 | CIO, Olympic Symbol |
| `courants-marins-thermohaline` | Gyres de courants de surface versus circulation thermohaline profonde | NOAA, What is a gyre? |
| `thermodynamique-premier-second-principe` | Bilan d'énergie interne Q et W sous une convention de signe | OpenStax, First Law of Thermodynamics |
| `energie-puissance-difference` | Joule et watt, unités SI d'énergie et puissance | BIPM, Système international |

Les trois interactions par fiche ont été réorientées avec réponses et corrections cohérentes. **La résolution de chevauchements n'est pas une approbation globale de toutes les affirmations.**

## Sources
- Les 18 fiches de sciences dont les trois sources initiales se limitaient à des pages d'accueil génériques ont reçu **une référence précise** par fiche après recherche de sources scientifiques (OpenStax, CDC, DOE, CBD, NHGRI, ADEME, NASA, NCBI, RSC, USGS).
- Les neuf remplacements possèdent une source thématique documentée.
- Les dix fiches réorientées possèdent une source ciblée.
- En tenant compte des recouvrements entre ces ensembles, **au moins 35 fiches nouvelles** ont désormais une source ciblée examinée. Cela ne garantit pas à soi seul que leurs trois questions sont approuvées.
- **Environ 160 nouvelles fiches restent à revoir en détail** avant un passage généralisé à `approved`.
- L'inventaire `scripts/audits/mathis-195-v1.json` est un **instantané de départ** ; les nombres de liens génériques de ce rapport ne reflètent plus les corrections successives des JSON. Recalculer l'inventaire depuis les 300 JSON avant décision finale.

## Garde-fous techniques
- Nouveau contrôle `scripts/validate-import-plan-mathis-300.mjs` : plan d'import hors-ligne **sans requête ni écriture Supabase**.
- La CI lance aussi validation, contrôle qualité, tests de modèles/contenu/réponse libre et lint.
- Le script `prepare-mathis-195-v1.mjs` ne réécrit plus silencieusement les fiches déjà corrigées ; le mode normal est un contrôle sans modification.
- Une véritable exécution `import-all-content.mjs --dry-run` **nécessite les secrets Supabase** : elle effectue des lectures. Le contrôle CI hors-ligne ne la remplace pas et ne doit pas être présenté comme un test de connectivité.

## Publication
**Toujours bloquée** tant que les fiches destinées aux joueurs ne sont pas éditorialement approuvées une à une. Ne pas modifier les 105 fichiers historiques, les données joueurs ou les anciennes migrations. Conserver la PR #55 brouillon tant que ce gate n'est pas levé.
