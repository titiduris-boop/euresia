# Eurésia — Culture G V3 · Ligne éditoriale pour la bêta fermée

**Statut : PROPOSITION pour discussion et essai bêta — aucun contenu publié.**
**Base de départ :** catalogue Culture G V2 actuellement actif dans Supabase (`culture-g-v2-f67f6a8af8591ee4`), 900 interactions canoniques / 300 connaissances / 7 domaines. Les 23 interactions legacy physiques ne font pas partie de ce pilote.

## Pourquoi repartir du fond
Les retours unanimes de la bêta fermée signalent des questions **mal formulées**. Cela ne se résout pas en raccourcissant mécaniquement les phrases. La V2 et le travail « Questions claires » ont déjà relu 900 interactions et reformulé 635 prompts ; cela n'a pas suffi à rendre le jeu agréable. La V3 doit évaluer **l'intérêt de la connaissance, la clarté de la situation, la loyauté de la correction et la qualité de l'expérience de jeu** en même temps.

## Promesse éditoriale
> « Je comprends la question dès la première lecture ; même si je me trompe, j'ai appris quelque chose d'intéressant. »

Le joueur est curieux, pas candidat à un concours. La difficulté doit venir de **la connaissance**, pas du jargon, du piège de formulation, d'une distinction implicite ou d'une réponse refusée à tort. Le jeu n'est pas simpliste pour autant : les joueurs avertis doivent trouver un défi réellement culturel.

## Règles non négociables

1. **Une seule interrogation identifiable**, en français naturel. Priorité aux formulations directes, aux expériences vécues, aux personnages, lieux, œuvres et faits mémorables. Éviter « Comment appelle-t-on... » comme réflexe : ne demander un terme que lorsque le terme lui-même mérite d'être appris.
2. **Question autonome** : contexte nécessaire dans l'énoncé, aucun renvoi invisible à une autre carte ou à la bonne réponse. Une lecture suffit ; viser souvent 10–22 mots sans règle aveugle.
3. **Pas de piège de logique** : bannir les absolus artificiels (« forcément », « tous », « jamais ») comme source principale d'erreur. Un vrai/faux doit tester une idée, pas la capacité à trouver un quantificateur.
4. **Sujet intéressant avant le niveau** : une distinction très spécialisée n'est pas automatiquement une bonne question « difficile ». Soit l'ancrer dans une observation concrète, soit la déplacer vers un niveau expert, soit la remplacer.
5. **QCM honnête** : quatre propositions de même nature (objets/noms/explications cohérents), trois distracteurs crédibles et explicitement faux dans les conditions de l'énoncé ; ne pas mettre une réponse sérieuse face à trois caricatures.
6. **Réponse courte loyale** : demander une réponse identifiable sans « mot magique » arbitraire ; accepter les synonymes, variantes courantes et réponses raisonnables explicitement vérifiés avec le correcteur réel. Si plusieurs réponses correctes sont impossibles à accepter, changer la question ou son type.
7. **Vrai/faux vérifiable** : une affirmation principale, sans exceptions cachées, précise sur la date/le lieu/le cadre quand cela change le verdict. Équilibre vrai/faux à viser **sur un ensemble**, pas en inventant de fausses affirmations pour atteindre un quota.
8. **Correction = découverte** : donner d'abord la réponse clairement, puis un fait utile ou mémorable en une à deux phrases. Éviter une tautologie qui répète seulement la question.
9. **Alignement complet** : chaque nouveau prompt est révisé avec ses options publiques, solution privée, variantes de réponses, explication, niveau et sources. Ne jamais présenter comme équivalente une réponse que la notation refuserait.
10. **Intégrité historique** : ne pas modifier les interactions actuellement publiées, les UUID, les anciennes versions, les tentatives, diagnostics, défis, duels, badges ni points. Toute publication future = nouveau catalogue/version contrôlé, avec autorisation explicite.

## Positionnement par difficulté

| Niveau | Attente au moment de la lecture | Exemple de type |
| --- | --- | --- |
| Découverte | Situation familière, indice culturel honnête, sans vocabulaire préalable | Reconnaître un lieu, phénomène, personnage |
| Curiosité | Relier deux idées, appliquer une connaissance commune | Comprendre pourquoi un fait se produit |
| Exploration | Fait moins connu mais contexte suffisant | Trouver un personnage ou une invention |
| Expert | Détail technique ou historique pertinent *et annoncé comme tel* | Distinction scientifique avancée ou contexte juridique précis |

Le **diagnostic initial** privilégie Découverte et Curiosité. Les questions techniques du pilote sont candidates à une réaffectation de difficulté, voire à un remplacement complet ; leur acceptation n'est pas implicite.

## Lot pilote : 70 questions réelles

- **10 par domaine**, réparties en **3 QCM, 4 réponses courtes, 3 vrai/faux**. Ce choix assure une couverture de formats ; il n'anticipe pas la distribution définitive du jeu.
- Sources : **catalogue actif Supabase** (ancien énoncé, options, bonne réponse, correction) rattaché à son **slug Git** exact. Le fichier pilote conserve la preuve de cette correspondance et les alternatives proposées.
- Sélection orientée risques : jargon, question-définition, trop de mots, réponse courte restrictive, distracteurs caricaturaux, faux « évident » par mot absolu. Pas un échantillon représentatif statistiquement.
- Pour chaque interaction : **avant**, **après proposé**, quatre options quand QCM, réponse ou variantes envisagées, correction V3, risque résiduel et statut de revue.
- Les **solutions nouvelles sont des PROPOSITIONS** : elles doivent être vérifiées sur sources, comparées aux mécanismes de notation et relues humainement avant publication.

## Grille d'évaluation qualitative (chaque proposition)

| Critère | Question de revue | Critère d'acceptation |
| --- | --- | --- |
| Clarté | Un joueur comprend-il précisément ce qu'on lui demande sans relire ? | >= 4/5 par la majorité des testeurs |
| Intérêt | Aurait-il envie de découvrir la bonne réponse ? | >= 4/5 en médiane |
| Loyauté | Réponse plausible mais non prévue ? QCM à deux bonnes réponses ? | **Aucun cas restant** |
| Correction | Apporte-t-elle un fait mémorable, sans être un cours ? | >= 4/5 en médiane |
| Niveau | La difficulté vient-elle du savoir, et non du jargon ? | Affectation explicite avant publication |

**Test** : au moins 5 bêta-testeurs sur différents niveaux, questions mélangées de façon à ne pas dévoiler les réponses, sans modifier les scores des joueurs actuels. Enregistrer `incompréhensible / ambiguë / trop scolaire / inintéressante / mauvaise correction` et les verbatims. Les nombres sont des objectifs de validation, pas des résultats déjà mesurés.

## Validation et déploiement : portes obligatoires

1. **Editorial** : charte validée ; 70/70 correspondances Git/Supabase, 70/70 questions et explications relues ; cas `a_arbitrer` = zéro avant publication.
2. **Vérité/notation** : vérifier l'alignement pour QCM, vrai/faux, réponses courtes et variantes ; contrôler les faits et références pour chaque cible changée.
3. **Technique** : audit de qualité, tests de correction, diagnostics, missions, duels, anciens historiques sur PostgreSQL isolé gratuit. Aucune création de base hébergée payante.
4. **Produit** : testeurs satisfaits des 70 questions ; décider ensuite seulement de l'échelle 900.
5. **Production** : PR revue, sauvegarde/manifestes, version de contenu immuable distincte, plan de rollback, autorisation explicite ; aucune synchronisation depuis ce dossier de proposition.

**Ce dépôt contient une revue proposée, pas une migration ni un import.** Ne pas lancer `import-all-content`, `sync-missions` ou un SQL sur la base active sur la seule base de ces fichiers.
