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

| Difficulté interne cible | Nom éditorial proposé | Attente au moment de la lecture | Exemple de type |
| --- | --- | --- | --- |
| 1 | Découverte | Situation familière, sans vocabulaire préalable | Reconnaître un lieu, un phénomène ou un personnage |
| 2 | Curiosité | Découverte accessible, fait moins évident | Comprendre une particularité ou une comparaison |
| 3 | Exploration | Fait moins connu, avec un contexte suffisant | Situer une œuvre ou un événement |
| 4 | Approfondissement | Relier plusieurs idées ou connaître un domaine | Comprendre les déformations d'une carte |
| 5 | Expert | Connaissance précise, spécialisée, honnête et sourcée | Expliquer un mécanisme scientifique avancé |

**La complexité doit être progressive, pas supprimée.** Les niveaux 3, 4 et 5 doivent rester présents et stimulants pour les joueurs qui acquièrent une maîtrise satisfaisante, confirmée ou experte. Le **diagnostic initial** reste centré sur les niveaux 1–2 ; le contenu avancé est conservé dans une réserve du catalogue et distribué ensuite selon la maîtrise réellement établie, idéalement **par domaine**. Voir [le modèle de progression](MODELE_PROGRESSIF_DIFFICULTE_V3.md).

## Réponse aux bêta-testeurs : la complexité est le défaut n° 1

La bêta fermée signale que **les sujets eux-mêmes, et pas seulement les phrases**, paraissent excessivement complexes. Une question peut être grammaticale et rester inaccessible si elle exige une notion de thermodynamique ou un terme juridique sans contexte. L'ancien pilote (21 QCM / 28 réponses libres / 21 vrai-faux) avait encore 26 questions libres principalement fondées sur la restitution de mots techniques. Il a été **remplacé** par un pilote d'accueil de 70 nouvelles propositions.

**Deux niveaux seulement dans ce premier pilote de 70 questions :** `Découverte` et `Curiosité`. C'est un **lot d'étalonnage pour débutants**, pas la distribution cible de toutes les parties. Les niveaux `Exploration`, `Approfondissement` et `Expert` font partie intégrante du produit : les conserver, les réviser et les proposer progressivement aux joueurs plus avancés. Prévoir un **second pilote dédié aux sujets difficiles**.

**Expérience de départ à tester** : les premières missions présentent surtout des questions Découverte et une minorité de Curiosité, en variant domaines et types. Ne pas filtrer uniquement avec `base_difficulty` : des connaissances spécialisées peuvent être marquées faciles dans les données. Ajouter à terme une validation humaine du niveau perçu, et n'exposer les connaissances expertes qu'au bon moment, sans casser les tentatives historiques.

**Important :** rendre les sujets accessibles n'autorise ni distracteurs absurdes, ni questions contenant la réponse par accident. Le plaisir repose sur le petit défi *et* sur la correction.

## Lot pilote : 70 questions réelles

- **10 par domaine**, sur **70 connaissances distinctes** : **50 QCM, 16 vrai/faux et 4 réponses courtes**. C'est la distribution de ce **pilote d'accueil accessible**, non un quota imposé au futur jeu. Les réponses libres sont réservées aux faits avec des variantes de correction fiables.
- Sources : **catalogue actif Supabase** (ancien énoncé, options, bonne réponse, correction) rattaché à son **slug Git** exact. Le fichier pilote conserve la preuve de cette correspondance et les alternatives proposées.
- Sélection orientée **accessibilité réelle** : personnages, lieux, histoire connue, phénomènes visibles, sport et situations quotidiennes. Les sujets techniques ont été **écartés de ce lot d'accueil**, **pas supprimés du catalogue**. Ils ont vocation à être relus dans un lot avancé. Ce n'est pas un échantillon représentatif des 900 questions.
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
