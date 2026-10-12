# Eurésia — Suivi de la réécriture Culture G V2

> **État : réécriture préparatoire dans la PR #64 (Draft), sans publication.** Les propositions éditoriales ont été préparées par IA ; la validation factuelle et humaine reste à mener. Les 900 interactions ont été inventoriées ; seules les interactions ci-dessous ont déjà été réécrites.

## Avancement contrôlable

| Domaine | Fiches réécrites | Total fiches | Questions réécrites | Restant |
| --- | ---: | ---: | ---: | ---: |
| Sport | 39 | 39 | 117 | 0 |
| Économie | 42 | 42 | 126 | 0 |
| Histoire | 8 | 45 | 24 | 37 |
| Sciences | 1 | 46 | 3 | 45 |
| Arts & Culture | 0 | 44 | 0 | 44 |
| Géographie | 0 | 42 | 0 | 42 |
| Politique & Institutions | 0 | 42 | 0 | 42 |
| **TOTAL** | **90** | **300** | **270** | **210** |

Il reste **630 questions** à réécrire. Il ne faut pas annoncer « 900 questions révisées » : l'inventaire initial de 900 est une photographie de la base, pas une preuve de réécriture.

## Acquis

- Les **39 fiches Sport** ont été réécrites : énoncés plus naturels, feedback plus courts, propositions QCM corrigées, variantes de réponse libre examinées. Six fiches historiquement protégées sont couvertes par `CULTURE_G_V2_HISTORICAL_SPORT_ALLOWLIST.json`.
- Les **42 fiches Économie** ont été réécrites, en privilégiant les situations concrètes (argent mis de côté, emprunt, salaire, prix, fiscalité, production). Six fiches historiques sont encadrées par `CULTURE_G_V2_HISTORICAL_ECONOMY_ALLOWLIST.json`.
- En **Histoire**, huit fiches ont été reprises, dont les deux questions de test sur Nalanda et la révolution industrielle, qui ont maintenant des réponses moins arbitraires.
- En **Sciences**, la question jugée trop spécialisée sur le « mécanisme réactionnel alternatif » d'un catalyseur a été refondue en une question grand public.
- La suite `scripts/test-content-model-v2.mts` conserve les vérifications historiques strictes et n'autorise que les modifications décrites intégralement dans les manifestes avant/après.
- Les IDs, slugs, types, niveaux, données joueurs, historiques et migrations ne sont pas modifiés par cette PR.

## Risques et limites à contrôler avant validation finale

1. **Relecture humaine des 270 nouvelles interactions** : une validation CI garantit la structure et des invariants, **pas** le style, l'absence d'ambiguïtés ou l'exactitude de tous les faits.
2. **Variantes équivalentes** : évaluer les réponses légitimes refusées ; ne jamais supprimer une protection contre une réponse fausse au seul motif de faciliter la notation.
3. **Redondance** : chaque fiche propose un QCM, un vrai/faux et une réponse courte. Vérifier qu'ils n'interrogent pas trois fois exactement le même fait.
4. **Métadonnées d'approbation** : les statuts `editorial_review.approved` hérités de l'ancien catalogue ne constituent pas un nouvel accord humain pour cette version V2. La PR doit rester **Draft** jusqu'à la revue.
5. **Supabase** : les textes nouveaux se trouvent seulement dans GitHub ; ils ne remplacent pas encore les interactions actives. Une synchronisation devra être validée séparément et préserver les tentatives historiques.
6. **Travaux Mathis** : avant d'éditer Arts & Culture, Géographie et Politique & Institutions, comparer les branches de revue non fusionnées pour éviter d'écraser leurs corrections.
7. **Sélection des diagnostics** : après la réécriture intégrale, contrôler explicitement les 10 premières questions et les 30 questions approfondies pour garder un niveau progressif, intéressant et adapté à la culture générale.

## Reprise conseillée

- Reprendre Histoire sur les **37 fiches restantes**, avec une liste d'exceptions manifestes pour ses **8 fiches historiques protégées** si elles sont modifiées.
- Poursuivre ensuite Sciences (**45 fiches**), en donnant la priorité aux notions trop techniques ou aux réponses libres ambiguës.
- Réconcilier les branches éditoriales Mathis avant de traiter Arts & Culture, Géographie, Politique & Institutions.
- Terminer par une relecture transversale du catalogue (faits, équité, intérêt, doublons, feedback), tests GitHub, prévisualisation, validation explicite, puis synchronisation contrôlée et séparée vers Supabase.

**Aucune fusion dans `main`, aucune migration ni écriture Supabase autorisée à ce stade.**
