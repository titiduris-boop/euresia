# Eurésia — Suivi de la réécriture Culture G V2

> **État : réécriture préparatoire dans la PR #64 (Draft), sans publication.** État des lieux réconcilié avec les commits distants jusqu’à `02c0a083ec16d2b047424a59062db44225c813ff`. Les propositions éditoriales ont été préparées par IA. Les reprises Histoire et Sciences ont fait l’objet de vérifications documentées ; la validation humaine de la V2 reste à mener. Les 900 interactions ont été inventoriées ; les chiffres ci-dessous comptabilisent les questions des fiches reprises, y compris les énoncés explicitement conservés dans ces lots.

## Avancement contrôlable

| Domaine | Fiches réécrites | Total fiches | Questions réécrites | Restant |
| --- | ---: | ---: | ---: | ---: |
| Sport | 39 | 39 | 117 | 0 |
| Économie | 42 | 42 | 126 | 0 |
| Histoire | 45 | 45 | 135 | 0 |
| Sciences | 46 | 46 | 138 | 0 |
| Arts & Culture | 44 | 44 | 132 | 0 |
| Géographie | 32 | 42 | 96 | 10 |
| Politique & Institutions | 0 | 42 | 0 | 42 |
| **TOTAL** | **248** | **300** | **744** | **52** |

Il reste **156 questions** dans les fiches non encore reprises intégralement : **30 en Géographie et 126 en Politique & Institutions**. Il ne faut pas annoncer « 900 questions révisées » : l'inventaire initial de 900 est une photographie de la base, pas une preuve de réécriture.

Depuis `46482b8`, neuf commits ajoutent la réconciliation de 32 fiches avec les corrections Mathis, les six lots Arts & Culture et deux lots Géographie. La seule réconciliation de sources ou de corrections antérieures ne compte pas comme une reprise V2 complète. En Arts, les 132 corrections ont été modifiées ; 129 énoncés ont changé et trois sont restés identiques (la réponse courte de Dostoïevski, la date et le vrai/faux de La Nuit étoilée). Leur pertinence reste à confirmer humainement. Le compteur de 696 questions représente donc la couverture des fiches reprises, pas 696 changements littéraux de prompts ni une approbation humaine.

## Acquis

- Les **39 fiches Sport** ont été réécrites : énoncés plus naturels, feedback plus courts, propositions QCM corrigées, variantes de réponse libre examinées. Six fiches historiquement protégées sont couvertes par `CULTURE_G_V2_HISTORICAL_SPORT_ALLOWLIST.json`.
- Les **42 fiches Économie** ont été réécrites, en privilégiant les situations concrètes (argent mis de côté, emprunt, salaire, prix, fiscalité, production). Six fiches historiques sont encadrées par `CULTURE_G_V2_HISTORICAL_ECONOMY_ALLOWLIST.json`.
- Les **45 fiches Histoire** ont été réécrites : les huit antérieures, dont Nalanda et la révolution industrielle, sont conservées ; les 37 restantes ajoutent 111 questions avec des angles diversifiés, des corrections courtes et des variantes examinées. Les huit fiches historiquement protégées sont encadrées par `CULTURE_G_V2_HISTORICAL_HISTORY_ALLOWLIST.json`, avec vérification du `before` contre le commit de départ. Le détail des lots, des sources et des limites figure dans [la revue Histoire](CULTURE_G_V2_HISTORY_REVIEW.md).
- Les **46 fiches Sciences** sont réécrites : la fiche `catalyseur-voie-reactionnelle-alternative` est préservée intégralement ; 45 fiches supplémentaires apportent 135 questions retravaillées en six lots (8, 8, 8, 7, 7, 7). Les réponses canoniques existantes, les valeurs de vérité et les identités sont conservées. Les huit fiches protégées sont couvertes par `CULTURE_G_V2_HISTORICAL_SCIENCE_ALLOWLIST.json`. Voir [la revue Sciences](CULTURE_G_V2_SCIENCE_REVIEW.md) pour les sources et les nuances scientifiques.
- Les **44 fiches Arts & Culture** ont été reprises dans les commits `de406c3` à `d7ae76c`, après la réconciliation Mathis `ce3d338`. Le manifeste `CULTURE_G_V2_HISTORICAL_ARTS_ALLOWLIST.json` couvre les huit fiches protégées. Aucun rapport factuel Arts ni test dédié de variantes Arts n’a encore été ajouté ; la réécriture ne vaut donc pas validation finale.
- Les **32 premières fiches Géographie** sont reprises par `ba70995` et `02c0a08` : agriculture, bassins versants, circulation thermohaline (deux fiches), climat/météo, conteneurisation, désertification, dorsale médio-atlantique, Coriolis, El Niño, mix énergétique, fleuves transfrontaliers, forêts, frontières, inégalités territoriales et coordonnées. Leurs 48 énoncés et 48 corrections ont changé. Les deux autres fiches modifiées par la réconciliation Mathis (Mercator et risques naturels) ne sont pas comptées dans ces lots.
- En **Politique & Institutions**, dix fiches ont reçu des apports Mathis dans `ce3d338`, mais aucune campagne V2 complète n’est encore comptabilisée. Ces apports doivent être conservés au moment de reprendre les 42 fiches.
- La suite `scripts/test-content-model-v2.mts` conserve les vérifications historiques strictes et n'autorise que les modifications décrites intégralement dans les manifestes avant/après.
- La suite Histoire intégrée contrôle les 37 fiches, les 111 prompts/corrections réécrits et 157 exemples positifs/négatifs avec le moteur réel. Les vérifications locales de contenu, correction, diagnostic, fiches pédagogiques, missions, duels TypeScript et défi quotidien passent. Les tests PostgreSQL de diagnostic/duels restent à exécuter avec Docker, indisponible ici.
- La suite Sciences intégrée contrôle les 45 fiches, 135 prompts/corrections, la préservation du catalyseur et 204 cas positifs/négatifs. Les 157 cas Histoire restent inchangés. Galilée conserve ses deux QCM et son vrai/faux : aucun type n’a été converti pour imposer une réponse courte.
- Les IDs, slugs, types, niveaux, données joueurs, historiques et migrations ne sont pas modifiés par cette PR.


## Reprise du 12 octobre — quatre lots de Géographie

Seize nouvelles fiches Géographie ont été retravaillées en trois commits (`ed2918b`, `5e3f1ba`, `dc3c0c2`) : littoral, métropolisation, migrations, mondialisation, Pacifique, PIB/habitant, plaques, relief, ressources minières, ressources renouvelables, séismes, tourisme, urbanisation (deux fiches), volcanisme et ZEE. Soit 48 interactions supplémentaires couvertes ; les réponses exactes, IDs, types et difficultés ont été préservés. Vérifications de structure et d'invariants en mémoire effectuées avant les commits, sans exécution locale de la suite Node/PostgreSQL dans cet environnement : CI GitHub à consulter. Les 8 fiches historiques Géographie nécessitent leur manifeste strict avant/après ; Mercator et risques naturels comportent des apports Mathis et restent à reprendre avec préservation de ces contributions. Aucune écriture Supabase, publication ou fusion.

## Contrôle de la reprise

La branche locale a été mise à jour par avance rapide depuis `46482b8`, sans fusion de PR. Sur `02c0a08`, les tests du modèle et de qualité V2 passent, avec les 157 cas Histoire et 204 cas Sciences préservés. L’audit indique **0 erreur bloquante, 29 avertissements et 713 informations**. La CI GitHub `Content Mathis 300 validation` est également réussie sur ce SHA. Ces résultats ne remplacent pas la revue factuelle et éditoriale.

La PR #64 reste ouverte et Draft. Son titre affiche encore `381/900` : il est obsolète et ne doit pas servir de compteur d’avancement.

## Risques et limites à contrôler avant validation finale

1. **Relecture humaine des 696 interactions des fiches reprises** : les tests locaux garantissent la structure et des invariants, **pas** le style, l'absence d'ambiguïtés ou l'exactitude de tous les faits. Les revues factuelles assistées Histoire et Sciences sont documentées ; elles ne valent pas approbation humaine. Les reprises Arts et Géographie restent à documenter avec leur revue factuelle et leurs tests de variantes.
2. **Variantes équivalentes** : évaluer les réponses légitimes refusées ; ne jamais supprimer une protection contre une réponse fausse au seul motif de faciliter la notation.
3. **Redondance** : chaque fiche propose un QCM, un vrai/faux et une réponse courte. Vérifier qu'ils n'interrogent pas trois fois exactement le même fait.
4. **Métadonnées d'approbation** : les statuts `editorial_review.approved` hérités de l'ancien catalogue ne constituent pas un nouvel accord humain pour cette version V2. La PR doit rester **Draft** jusqu'à la revue.
5. **Supabase** : les textes nouveaux se trouvent seulement dans GitHub ; ils ne remplacent pas encore les interactions actives. Une synchronisation devra être validée séparément et préserver les tentatives historiques.
6. **Travaux Mathis** : la réconciliation `ce3d338` apporte 32 fiches corrigées. Préserver ces apports et vérifier leur exhaustivité contre les branches de revue avant de poursuivre ; ne pas assimiler automatiquement cette réconciliation à la validation V2 des domaines concernés.
7. **Sélection des diagnostics** : après la réécriture intégrale, contrôler explicitement les 10 premières questions et les 30 questions approfondies pour garder un niveau progressif, intéressant et adapté à la culture générale.

## Reprise conseillée

- Histoire est terminée côté réécriture (**45/45**) ; effectuer la relecture humaine des 135 questions et les tests PostgreSQL dans un environnement avec Docker avant validation finale.
- Sciences est terminée côté réécriture (**46/46**) ; effectuer la relecture humaine des 138 questions, notamment des niveaux avancés en pH, entropie et sélection naturelle.
- Documenter la revue Arts (**44/44 fiches reprises**) et vérifier les trois énoncés conservés ainsi que les variantes de réponse.
- Reprendre les **10 fiches Géographie restantes**, en conservant les 16 fiches déjà reprises et les apports Mathis ; documenter ensuite la revue complète du domaine.
- Reprendre ensuite les **42 fiches Politique & Institutions**, en préservant les dix fiches enrichies par Mathis.
- Terminer par une relecture transversale du catalogue (faits, équité, intérêt, doublons, feedback), tests GitHub, prévisualisation, validation explicite, puis synchronisation contrôlée et séparée vers Supabase.

**Aucune fusion dans `main`, aucune migration ni écriture Supabase autorisée à ce stade.**
