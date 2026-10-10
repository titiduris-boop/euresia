# Mathis 195 — Décisions éditoriales provisoires (10 octobre 2026)

Branche : `content/mathis-195-knowledge-v1`. Statut des 195 fiches : **pending**. Aucune publication automatique ni suppression.

## Trois corrections factuelles déjà apportées dans cette branche
- `atome-noyau-electrons` : le noyau peut être dépourvu de neutron (hydrogène-1) ; vrai/faux recentré sur le numéro atomique.
- `natation-nages-reglementation` : distinction nage libre / crawl et contre-exemple explicite ; vrai/faux rendu faux et correction alignée.
- `scrutin-majoritaire-proportionnel` : absence de garantie d'une majorité claire.

Ces corrections sont ciblées et **ne remplacent pas la vérification documentaire de chaque source**.

## Rapprochements : décision sur les sujets, à confirmer sur les questions et contenus

### Doublon factuel probable : examen comparatif prioritaire
- `basketball-regle-24-secondes` / `basketball-24-secondes-possession`
- `football-hors-jeu-regle` / `regle-hors-jeu-football`
- `courants-marins-thermohaline` / `circulation-thermohaline-oceanique`
- `chute-empire-romain-occident` / `empire-romain-occident-476`
- `routes-soie-echanges` / `routes-soie-echanges-eurasiens`
- `mesopotamie-premieres-villes-ecriture` / `premieres-villes-ecriture-mesopotamie`
- `transition-demographique-etapes` / `transition-demographique`
- `avantage-comparatif-specialisation` / `avantage-comparatif`
- `bien-public-non-rival-non-excluable` / `biens-publics-rivalite-exclusion`
- `selection-naturelle-evolution` / `selection-naturelle-variation-hereditaire`

**Instruction** : comparer `core_idea`, le fait évalué et les réponses courtes. Si le même fait est testé, conserver de préférence la fiche historique déjà jouable et enrichir ou retirer la nouvelle ; ne pas supprimer d'ID Supabase ni d'historiques.

### Thèmes liés, connaissances potentiellement distinctes : conserver sous réserve de différenciation explicite
- Offre/demande de biens versus offre/demande de travail
- Déclaration des droits de 1789 versus Déclaration universelle de 1948
- Photosynthèse versus respiration cellulaire
- Gutenberg : invention versus conséquences sociales
- Humanisme versus imprimerie
- Banque centrale versus taux directeurs
- Inflation : définition, mesure versus pouvoir d'achat
- Monnaie : fonctions versus confiance
- Productivité horaire versus facteurs de productivité / valeur ajoutée
- Énergie et puissance versus force et vitesse
- Jeux olympiques antiques, modernes versus symboles et histoire générale
- Nage libre versus quatre nages
- Tennis : structure jeu-set-match versus jeu décisif
- Thermodynamique : premier et second principes versus conservation d'énergie et entropie

**Instruction** : éviter que l'interaction SHORT_ANSWER des deux fiches demande exactement la même chose. Ajouter au référentiel d'équivalences V1.6 uniquement les identités sémantiques démontrées, pas les thèmes voisins.

### Revue ciblée sans décision anticipée
Tous les autres couples recensés dans `scripts/audits/mathis-195-v1.md` restent ouverts. Un recouvrement lexical ne suffit pas à accepter ou refuser une fiche.

## Réserves factuelles à terminer
- `montage-langage-cinematographique` : préférer une formulation neutre quant à la distinction « parallèle / alterné » tant que les sources ne définissent pas clairement les termes.
- `microbiome-humain-ecosysteme` : distinguer microbiote (ensemble des micro-organismes) et microbiome (ensemble avec gènes, fonctions et/ou milieu selon définitions de référence). Réviser QCM, vrai/faux et réponse courte si nécessaire.
- Les trois corrections ci-dessus restent à vérifier contre des sources précises.

## Politique de sources et d'approbation
- Revoir les **585 références** inventoriées, notamment les **253 génériques** et **2 commerciales** signalées par l'audit.
- Exiger au moins une référence *directement pertinente et vérifiée* par fiche avant passage à `approved`.
- Vérifier chaque réponse attendue, la non-ambiguïté de la question ouverte, les distracteurs, et les corrections.
- Ne pas changer automatiquement les statuts des 195 fichiers : **aucune approbation de masse**.

## Gate technique avant fusion et publication
1. `node scripts/validate-all-content.mjs`
2. `node scripts/audit-content-quality-v2.mjs`
3. `node scripts/audit-mathis-195-v1.mjs`
4. `node scripts/import-all-content.mjs --dry-run`
5. Contrôle Git : **105 JSON historiques inchangés**.
6. Revue de la PR #55 et approbations ciblées, puis import ciblé et synchronisation des missions, avec comptages avant/après.

Statut : **revue éditoriale partielle**. Ne pas fusionner ou importer les 195 fiches en tant que contenus validés.

## Revue complémentaire — 10 octobre 2026

### Deux réserves terminologiques corrigées
- `microbiome-humain-ecosysteme` : distinction explicite microbiote/microbiome, QCM, vrai/faux, question libre et corrections réalignés. Statut inchangé `pending`.
- `montage-langage-cinematographique` : suppression de la prétention à une définition universelle des termes « montage parallèle » et « montage alterné ». Questions inchangées, car elles n'examinaient pas directement cette distinction. Statut `pending`.

### Comparaison réelle de deux couples à risque
- **Basketball 24 secondes** : la fiche historique `basketball-24-secondes-possession` teste le délai initial de 24 s et la remise à 14 s après rebond offensif ; la nouvelle `basketball-regle-24-secondes` teste deux fois le délai initial de 24 s et répète ce fait au vrai/faux. **Doublon évaluatif avéré pour la nouvelle fiche** : ne pas approuver telle quelle. Pour l'intégrer, lui donner une connaissance distincte, par exemple les conditions réglementaires de validité du tir au buzzer, avec référence FIBA précise et trois questions différentes.
- **Football hors-jeu** : l'historique `regle-hors-jeu-football` teste notamment l'absence d'infraction pour une simple position, une rentrée de touche et le numéro de la Loi 11 ; la nouvelle `football-hors-jeu-regle` teste l'exception de la rentrée de touche au QCM et en réponse libre. **Doublon partiel confirmé**, avec une même réponse nouvelle répétée dans deux interactions. Ne pas approuver telle quelle ; préférer soit distinguer un cas particulier non déjà testé, soit ne pas publier la nouvelle.

Ces constats proviennent de la lecture effective des champs `core_idea`, `prompt` et `solution` dans les quatre JSON de la branche, et non de la seule proximité des slugs.

### Reste à faire
- Examiner de la même manière les autres couples du rapport de 52 rapprochements.
- Contrôler la pertinence et l'accessibilité des sources avant approbation.
- Relancer tous les validateurs et tests après modifications.
