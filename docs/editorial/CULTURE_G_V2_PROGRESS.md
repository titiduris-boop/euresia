# Eurésia — Suivi de la réécriture Culture G V2

> **État : réécriture préparatoire dans la PR #64 (Draft), sans publication.** Les propositions éditoriales ont été préparées par IA. Les reprises Histoire et Sciences ont fait l’objet de vérifications documentées ; la validation humaine de la V2 reste à mener. Les 900 interactions ont été inventoriées ; seules les interactions ci-dessous ont déjà été réécrites.

## Avancement contrôlable

| Domaine | Fiches réécrites | Total fiches | Questions réécrites | Restant |
| --- | ---: | ---: | ---: | ---: |
| Sport | 39 | 39 | 117 | 0 |
| Économie | 42 | 42 | 126 | 0 |
| Histoire | 45 | 45 | 135 | 0 |
| Sciences | 46 | 46 | 138 | 0 |
| Arts & Culture | 0 | 44 | 0 | 44 |
| Géographie | 0 | 42 | 0 | 42 |
| Politique & Institutions | 0 | 42 | 0 | 42 |
| **TOTAL** | **172** | **300** | **516** | **128** |

Il reste **384 questions** à réécrire. Il ne faut pas annoncer « 900 questions révisées » : l'inventaire initial de 900 est une photographie de la base, pas une preuve de réécriture.

## Acquis

- Les **39 fiches Sport** ont été réécrites : énoncés plus naturels, feedback plus courts, propositions QCM corrigées, variantes de réponse libre examinées. Six fiches historiquement protégées sont couvertes par `CULTURE_G_V2_HISTORICAL_SPORT_ALLOWLIST.json`.
- Les **42 fiches Économie** ont été réécrites, en privilégiant les situations concrètes (argent mis de côté, emprunt, salaire, prix, fiscalité, production). Six fiches historiques sont encadrées par `CULTURE_G_V2_HISTORICAL_ECONOMY_ALLOWLIST.json`.
- Les **45 fiches Histoire** ont été réécrites : les huit antérieures, dont Nalanda et la révolution industrielle, sont conservées ; les 37 restantes ajoutent 111 questions avec des angles diversifiés, des corrections courtes et des variantes examinées. Les huit fiches historiquement protégées sont encadrées par `CULTURE_G_V2_HISTORICAL_HISTORY_ALLOWLIST.json`, avec vérification du `before` contre le commit de départ. Le détail des lots, des sources et des limites figure dans [la revue Histoire](CULTURE_G_V2_HISTORY_REVIEW.md).
- Les **46 fiches Sciences** sont réécrites : la fiche `catalyseur-voie-reactionnelle-alternative` est préservée intégralement ; 45 fiches supplémentaires apportent 135 questions retravaillées en six lots (8, 8, 8, 7, 7, 7). Les réponses canoniques existantes, les valeurs de vérité et les identités sont conservées. Les huit fiches protégées sont couvertes par `CULTURE_G_V2_HISTORICAL_SCIENCE_ALLOWLIST.json`. Voir [la revue Sciences](CULTURE_G_V2_SCIENCE_REVIEW.md) pour les sources et les nuances scientifiques.
- La suite `scripts/test-content-model-v2.mts` conserve les vérifications historiques strictes et n'autorise que les modifications décrites intégralement dans les manifestes avant/après.
- La suite Histoire intégrée contrôle les 37 fiches, les 111 prompts/corrections réécrits et 157 exemples positifs/négatifs avec le moteur réel. Les vérifications locales de contenu, correction, diagnostic, fiches pédagogiques, missions, duels TypeScript et défi quotidien passent. Les tests PostgreSQL de diagnostic/duels restent à exécuter avec Docker, indisponible ici.
- La suite Sciences intégrée contrôle les 45 fiches, 135 prompts/corrections, la préservation du catalyseur et 204 cas positifs/négatifs. Les 157 cas Histoire restent inchangés. Galilée conserve ses deux QCM et son vrai/faux : aucun type n’a été converti pour imposer une réponse courte.
- Les IDs, slugs, types, niveaux, données joueurs, historiques et migrations ne sont pas modifiés par cette PR.

## Risques et limites à contrôler avant validation finale

1. **Relecture humaine des 516 nouvelles interactions** : les tests locaux garantissent la structure et des invariants, **pas** le style, l'absence d'ambiguïtés ou l'exactitude de tous les faits. Les revues factuelles assistées Histoire et Sciences sont documentées ; elles ne valent pas approbation humaine.
2. **Variantes équivalentes** : évaluer les réponses légitimes refusées ; ne jamais supprimer une protection contre une réponse fausse au seul motif de faciliter la notation.
3. **Redondance** : chaque fiche propose un QCM, un vrai/faux et une réponse courte. Vérifier qu'ils n'interrogent pas trois fois exactement le même fait.
4. **Métadonnées d'approbation** : les statuts `editorial_review.approved` hérités de l'ancien catalogue ne constituent pas un nouvel accord humain pour cette version V2. La PR doit rester **Draft** jusqu'à la revue.
5. **Supabase** : les textes nouveaux se trouvent seulement dans GitHub ; ils ne remplacent pas encore les interactions actives. Une synchronisation devra être validée séparément et préserver les tentatives historiques.
6. **Travaux Mathis** : avant d'éditer Arts & Culture, Géographie et Politique & Institutions, comparer les branches de revue non fusionnées pour éviter d'écraser leurs corrections.
7. **Sélection des diagnostics** : après la réécriture intégrale, contrôler explicitement les 10 premières questions et les 30 questions approfondies pour garder un niveau progressif, intéressant et adapté à la culture générale.

## Reprise conseillée

- Histoire est terminée côté réécriture (**45/45**) ; effectuer la relecture humaine des 135 questions et les tests PostgreSQL dans un environnement avec Docker avant validation finale.
- Sciences est terminée côté réécriture (**46/46**) ; effectuer la relecture humaine des 138 questions, notamment des niveaux avancés en pH, entropie et sélection naturelle.
- Réconcilier les branches éditoriales Mathis avant de traiter Arts & Culture, Géographie, Politique & Institutions.
- Terminer par une relecture transversale du catalogue (faits, équité, intérêt, doublons, feedback), tests GitHub, prévisualisation, validation explicite, puis synchronisation contrôlée et séparée vers Supabase.

**Aucune fusion dans `main`, aucune migration ni écriture Supabase autorisée à ce stade.**
