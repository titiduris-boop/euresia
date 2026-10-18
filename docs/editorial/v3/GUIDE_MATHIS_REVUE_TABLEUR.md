# Eurésia — Guide Mathis : relecture des 900 questions V3

Date de préparation : 18 octobre 2026. **Travail éditorial, jamais synchronisation immédiate.**

## 1. Où sont les vraies questions ?

La version actuellement activée dans Supabase est `culture-g-v3-1a211cb333447f7f`. Elle contient **300 connaissances / 900 questions / 7 domaines**.

Les propositions qui ont servi à construire cette version se trouvent dans les 30 lots :
`docs/editorial/v3/propositions/lot-*.json`.

Le dossier `content/nodes/` contient le catalogue historique (V2) ; ce n'est **pas** l'endroit recommandé pour modifier les 900 questions V3 affichées aujourd'hui. Éviter tout changement manuel sur les vues/tables Supabase, car les solutions et résultats joués sont versionnés.

Le tableau de relecture consolidé et figé à la date de cet export est :

**[`REVUE_MATHIS_900_QUESTIONS.csv`](REVUE_MATHIS_900_QUESTIONS.csv)**

- 900 lignes uniques (UUID historique de traçabilité) ;
- 30 fichiers sources ;
- 7 domaines : Histoire 135, Géographie 126, Sciences 138, Arts & Culture 132, Politique & Institutions 126, Économie 126, Sport 117 ;
- 96 lignes portent le statut éditorial historique `A_ARBITRER` (et 804 `A_VALIDER`). **Ces statuts ne valent pas approbation humaine.**
- Contrôle effectué en lecture seule sur Supabase : les **900 énoncés, types et difficultés** de l’export correspondent aux **900 interactions** de la vue active `public.selection_interactions_v3` (0 écart détecté).

### Attention aux identifiants

La colonne `UUID_historique_V2_REFERENCE` est une **clé de rapprochement**, pas systématiquement l'UUID final en production V3. Cinq fiches ont été remplacées à la création du catalogue V3 ; leurs nouvelles identités sont volontairement distinctes. Ne jamais effacer ou modifier cette colonne, ni les colonnes `Slug_interaction_historique` et `Fichier_source_de_tracabilite`.

## 2. Ouvrir le tableau en Google Sheets

1. Télécharger le CSV depuis GitHub (bouton `Raw / Download raw file`). Il s'agit d'un CSV UTF-8 avec séparateur **virgule**, champs cités entre guillemets et en-têtes.
2. Dans le **Google Drive du projet Eurésia**, créer un Google Sheets, puis `Fichier > Importer > Importer` et sélectionner le CSV.
3. Choisir « remplacer la feuille », séparateur **virgule** et laisser les valeurs interprétées en **texte brut** pour les UUID. Ne pas oublier que certaines propositions contiennent les **solutions privées** : ne pas rendre le tableur public.
4. Ajouter un filtre sur toute la ligne d'en-têtes, figer la première ligne, masquer au besoin les colonnes techniques, et filtrer par domaine ou par `Statut_revue_initial_V3 = A_ARBITRER`.
5. Pour travailler à deux, partager ce Google Sheets **seulement** avec les contributeurs autorisés, avec historique des versions. Ne pas le publier sur le web ou dans l'application joueurs.

Le tableau peut aussi être ouvert directement dans Excel (Données > À partir d'un fichier texte/CSV, encodage UTF-8, séparateur virgule).

## 3. Quelles colonnes Mathis peut-il remplir ?

**Ne pas modifier les colonnes source :**
- `Domaine` à `Risques_et_reserves_initiales` (colonnes A–P) ;
- `Slug_interaction_historique` et `Fichier_source_de_tracabilite` (deux dernières colonnes).

**Colonnes de contribution uniquement :**
- `Statut_Mathis` (Q) : `À relire`, `Validé sans changement`, `Correction proposée` ou `À arbitrer` ;
- `Commentaire_Mathis` (R) : exposer l'ambiguïté, le fait contesté, la difficulté ou le manque d'intérêt ;
- `Nouvelle_question` (S), puis éventuellement `Nouveau_QCM_A` à `Nouveau_QCM_D` (T–W) ;
- `Nouvelle_bonne_reponse` (X) : pour QCM, une lettre **a/b/c/d** ; pour vrai/faux, `Vrai` ou `Faux` ; pour réponse libre, la réponse principale ;
- `Nouvelles_variantes_acceptees` (Y), pour réponse libre : réponses séparées par ` | ` ;
- `Nouvelle_correction` (Z), `Nouveau_niveau` (AA), `Nouveau_format_EXCEPTIONNEL` (AB) ;
- `Source_justificative_Mathis` (AC) : URL d'une référence fiable et explication du fait vérifié ;
- `Validation_Titouan` (AD) : laisser vide, réservé à l'arbitrage du propriétaire.

**Une cellule de proposition vide signifie : ne pas changer ce champ.**
Ne jamais effacer les valeurs existantes des colonnes A–P : elles permettent le contrôle des différences.

Niveaux : 1 Découverte ; 2 Curiosité ; 3 Exploration ; 4 Approfondissement ; 5 Expert.
Un changement du type, de la bonne solution ou de l'identité sémantique nécessite une revue technique spécifique avant publication.

## 4. Deux modes de contribution

### A. Le plus simple : Mathis donne ses corrections

Mathis remplit les colonnes Q–AC dans Google Sheets, puis partage le lien privé avec Titouan ou exporte l'onglet en **CSV** / **Excel** et transmet le fichier. Titouan (ou l'intégrateur) :
1. rapproche chaque ligne grâce à l'UUID historique et au fichier source ;
2. relit les réponses, options, sources et corrections ;
3. valide/écarte les modifications et crée une **nouvelle version éditoriale**, sans effacer la V3 publiée ;
4. fait passer les tests de qualité et le correcteur avant toute publication.

### B. Mathis contribue directement via GitHub

1. Depuis la branche `content/mathis-relecture-v3-900`, Mathis crée sa propre branche `content/mathis-lot-histoire-01` (ou équivalent).
2. Il y dépose une version à jour du CSV avec ses colonnes de proposition (ou un sous-tableau clairement identifié avec les UUID), sans altérer les colonnes originales.
3. Il fait un commit `content: revue Mathis histoire lot 01` et ouvre une **Pull Request vers `content/mathis-relecture-v3-900`**.
4. Titouan vérifie les différences dans les colonnes de proposition et accepte la contribution éditoriale **sans** activer le nouveau catalogue automatiquement.

Mathis peut aussi modifier les JSON dans une branche de propositions dédiée s'il préfère travailler en code. Cela demande des validations supplémentaires ; il ne doit pas modifier les versions déjà jouées ni pousser directement sur `main`.

## 5. Recommandation de travail

- Commencer par les **96 questions `A_ARBITRER`**, puis parcourir les autres par domaine.
- Faire des sessions de 20 à 30 questions (ou des lots de 5 à 8 fiches) pour faciliter relecture et commits.
- Pour chaque correction : vérifier **l'énoncé, les choix, la solution privée, les variantes acceptées, l'explication et la difficulté**.
- Les quatre distracteurs QCM doivent rester de même nature, sans double bonne réponse.
- Les réponses libres doivent accepter les variantes raisonnables ; tester le correcteur.
- Ne pas retirer la difficulté experte : la réserver aux joueurs prêts à la rencontrer.
- Ne pas partager publiquement la grille des solutions ou la rendre accessible aux joueurs.

## 6. Publication (hors de cette revue)

La revue Mathis ne change **rien** en Supabase et ne publie aucune question. Seule une campagne ultérieure peut générer une nouvelle release de contenu immuable, prouver la compatibilité des corrections V3, vérifier les données historiques et activer le pointeur de version avec autorisation explicite.

Le gel des développements de V4.15 + UX V1.1–V1.4 reste en vigueur : ce tableur est **un espace de travail éditorial, pas une fonctionnalité à déployer**.
