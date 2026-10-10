# Exclusion de neuf doublons confirmés — 2026-10-10

## Décision
La comparaison des 52 rapprochements a permis d'identifier **neuf nouvelles fiches** qui évaluent des faits déjà présents dans les 105 fiches historiques. Ces neuf fichiers ont été retirés **de la PR uniquement** : ils ne sont pas publiés dans Supabase et aucun historique joueur ni aucune fiche historique n'a été modifié.

| Nouvelle fiche retirée | Fiche historique conservée | Fait répété |
|---|---|---|
| `chomage-taux-activite-emploi` | `taux-chomage-population-active` | Population active, dénominateur du taux de chômage |
| `productivite-travail-capital` | `productivite-horaire-valeur-ajoutee` | Heures travaillées comme dénominateur |
| `cycle-eau-bassin-versant` | `bassin-versant-exutoire-commun` | Définition du bassin versant |
| `transition-demographique-etapes` | `transition-demographique` | Natalité/fécondité et mortalité faibles à la fin du modèle |
| `institutions-onu-conseil-securite` | `conseil-securite-onu-droit-veto` | Nombre de membres permanents |
| `cour-constitutionnelle-conseil-constitutionnel` | `controle-constitutionnalite-article-61` | Institution française du contrôle constitutionnel |
| `basketball-regle-24-secondes` | `basketball-24-secondes-possession` | Délai normal de 24 secondes |
| `football-hors-jeu-regle` | `regle-hors-jeu-football` | Exception de rentrée de touche |
| `marathon-origines-distance` | `marathon-distance-42195` | Distance officielle 42,195 km |

## Conséquences
- Catalogue Git proposé : **105 historiques + 186 nouveaux = 291 fichiers JSON**, donc 873 interactions si trois interactions par fiche sont conservées.
- Les **186 nouveaux fichiers restent en `pending`**.
- Les scripts d'audit/préparation ont été ajustés pour ce nombre, sans publication.
- `scripts/content/mathis-195-review-questions-v1.mjs` et les rapports `scripts/audits/mathis-195-v1.{json,md}` restent des **artefacts historiques du lot initial** et peuvent encore mentionner les 195 fiches. Il faut **régénérer** les rapports sur la branche avant de considérer ces contrôles comme actualisés.
- Le `dry-run` et les tests **doivent être relancés**, car les derniers résultats précédents portaient sur 300 fiches.
- Les 10 autres recouvrements `REVOIR` et les références documentaires restent à valider avant approbation.

**Aucune fusion de la PR #55 et aucune écriture Supabase.**
