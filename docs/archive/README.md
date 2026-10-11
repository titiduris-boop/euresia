# Archives historiques Eurésia

Cette zone stocke des **instantanés obsolètes comme état opérationnel**, mais utiles à l'historique et à la traçabilité. Une archive n'est pas une source à utiliser pour synchroniser la production.

## Transferts de la passe de maintenance du 11 octobre 2026

| Ancien chemin | Nouveau chemin | Pourquoi |
| --- | --- | --- |
| `Euresia_progression_195_connaissances.zip` | `docs/archive/2026-10/sources/Euresia_progression_195_connaissances.zip` | Lot source historique 195 connaissances ; archive binaire intacte, non réimportée |
| `euresia_nodes.zip` | `docs/archive/2026-10/sources/euresia_nodes.zip` | Ancienne archive de fiches conservée pour traçabilité |
| `content/catalog-scale-plan-v2.json` | `docs/archive/2026-10/plans/catalog-scale-plan-step24E-60-fiches.json` | Plan de croissance à 60 fiches, dépassé par le catalogue actuel de 300 |
| `reports/editorial-review-report.md` | `docs/archive/2026-10/reports/editorial-review-report-50-fiches.md` | Rapport de revue historique portant sur 50 fiches ; peut être régénéré par le script éditorial |

Ces opérations changent les **chemins Git**, pas les contenus des objets archivés. Les anciens commits restent consultables. L'intégrité SHA des quatre blobs d'origine est vérifiable dans le commit de maintenance.

Les exports HTML de `docs/editorial/`, les preuves visuelles de `reports/learning-v3-labels/` et les manifestes éditoriaux volumineux **ne sont pas supprimés** durant cette passe : ils peuvent encore servir aux relectures ou aux tests.

Les fiches actives se trouvent dans `content/nodes/`, les migrations dans `supabase/migrations/`. Aucun contenu joueur ou Supabase n'est archivé ou modifié ici.
