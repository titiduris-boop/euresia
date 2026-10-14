# Eurésia Culture G V3 — Progression de difficulté et défis experts

**Décision produit (14 octobre 2026) : garder des questions réellement exigeantes.**  
**État technique : spécification éditoriale / conception, NON intégrée au moteur, NON publiée.**

> **Promesse** : « Facile à découvrir, difficile à maîtriser. »

## 1. L'accessibilité n'est pas un plafond

Le lot de 70 questions `Découverte` / `Curiosité` sert à réparer l'expérience des débutants. **Il ne remplace pas les thèmes scientifiques, juridiques, historiques ou techniques avancés.** Pour les joueurs de niveau satisfaisant, confirmé puis expert, il doit rester de vraies connaissances à découvrir et des questions qui les obligent à réfléchir.

**Deux problèmes à traiter séparément :**
1. **Difficulté réelle du sujet** : connaître Galilée n'exige pas la même maîtrise que l'effet Doppler, même si une ancienne note `base_difficulty` les rapproche.
2. **Qualité éditoriale** : une question difficile reste limpide, sans piège de formulation, distracteur absurdes ou réponse exacte rejetée. Un joueur expert doit se tromper parce qu'il lui manque une connaissance, pas parce qu'il devine mal l'attente du correcteur.

Interdiction de supprimer mécaniquement les contenus avancés au prétexte qu'ils sont trop complexes pour l'onboarding. Les **retirer de l'accueil** ne signifie pas les supprimer du catalogue.

## 2. Fondations réellement présentes dans le code (main, lecture du 14/10/2026)

| Mécanisme actuel | Source | Conséquence |
| --- | --- | --- |
| Knowledge Rating (**KR**) sur **0–1000**, distinct des XP ; estimations prudentes quand il y a peu de preuves | `lib/learning/knowledge-rating-v0.ts` | La difficulté doit se baser sur la maîtrise, pas sur l'assiduité/XP. |
| Ancres du moteur : difficulté 1 ≈ KR 300, 2 ≈ 450, 3 ≈ 600, 4 ≈ 750, 5 ≈ 900 | `lib/learning/session-planner-v1.ts` | **Repères existants, pas seuils de déblocage déjà implémentés.** |
| Le moteur Express rapproche les candidats de la difficulté cible selon la **notation `baseDifficulty`**, tout en pondérant préférences, révision et variété | `lib/learning/session-planner-v1.ts` | Adaptation partielle, mais insuffisante si les sujets sont mal étiquetés ; pas de filtre éditorial strict constaté. |
| La note propre au domaine n'est utilisée par les candidats Express que si elle est **établie**, avec **confiance ≥ 0,65** et **au moins 8 preuves** | `lib/learning/domain-rating-trust-v1.ts` et `lib/learning/session-candidates-v1.ts` | La spécialité doit être vérifiée par domaine, pas attribuée après une seule bonne réponse. |
| Le diagnostic initial filtre déjà les difficultés **1–2** ; le diagnostic approfondi ne suit pas ce plafond | `lib/learning/diagnostic-exclusions-v1-6.ts` | Conserver un démarrage rassurant, puis ouvrir les niveaux supérieurs. |
| Le moteur possède aussi des intentions `consolidation`, `progression`, `discovery`, `surprise` | `lib/learning/session-planner-v1.ts` | Permet théoriquement de mélanger acquis, difficulté cible et découverte ; la nouvelle politique reste à concevoir/tester. |

**Attention :** les libellés de joueurs `Satisfaisant`, `Confirmé` et `Expert` ci-dessous sont des **paliers de design proposés**, pas des badges ou rangs déjà démontrés comme implémentés.

## 3. Cinq niveaux de difficulté éditoriale, pour les sept domaines

| Difficulté des questions | Nom éditorial proposé | Ce qu'on demande | Exemple représentatif |
| --- | --- | --- | --- |
| **1** | Découverte | Un repère très connu, une situation quotidienne | « Quel est le plus grand océan ? » |
| **2** | Curiosité | Une découverte simple ou une comparaison accessible | « Pourquoi le maillot jaune récompense-t-il le leader ? » |
| **3** | Exploration | Un fait moins connu, mais question compréhensible sans cours | « À quoi servait la pierre de Rosette ? » |
| **4** | Approfondissement | Relier des idées, expliquer une distinction, connaître un domaine | « Pourquoi la projection de Mercator déforme-t-elle les surfaces ? » |
| **5** | Expert | Connaissance spécialisée ou raisonnement plus élaboré, honnête et sourcé | « Quels facteurs expliquent l'effet Doppler ? » |

Le niveau **5 n'est pas une permission d'écrire des énoncés obscurs**. Il doit créer du défi tout en conservant les règles de clarté, de précision et de correction du niveau 1.

**Granularité nécessaire** : noter le **sujet** et chaque **interaction**. Les trois formats d'une même connaissance peuvent avoir des difficultés différentes ; les estimations utilisées par le diagnostic et les missions devront être réconciliées lors de l'implémentation, sans modifier les versions historiques.

## 4. Parcours proposé : de débutant à expert

Les tableaux suivants sont des **cibles de design à calibrer en bêta**, pas des pourcentages actuellement appliqués.

| Profil joueur estimé | Repère indicatif issu des ancres KR | Distribution recherchée des questions (sur un échantillon suffisamment grand) |
| --- | --- | --- |
| **Première visite** | KR non établi | Majoritairement difficulté 1, quelques 2 ; **pas de 4–5 distribuées par défaut** |
| **En progression** | Autour de KR 450 | Beaucoup de 2, premières 3 si réussite ; garder quelques 1 pour consolider |
| **Satisfaisant** | Autour de KR 600 | Majoritairement **2–3**, premières **4** pour entretenir le défi |
| **Confirmé** | Autour de KR 750 | Principalement **3–4**, parfois **5** et quelques questions plus faciles |
| **Expert** | Autour de KR 900 et maîtrise étayée | Majoritairement **4–5**, tout en gardant des 3 pour la variété et l'apprentissage |

**Ce ne sont pas des seuils de verrouillage automatique.** Le placement exact devra utiliser la maîtrise, la confiance, le nombre de preuves, les réussites récentes et la qualité des sujets. Un KR provisoire ou une bonne série isolée ne suffit pas à imposer un pack expert.

### Règles de sélection recommandées

1. **Maîtrise par domaine prioritaire** : être expert en Histoire ne rend pas expert en Sciences. Si un domaine manque de preuves, proposer d'abord un défi abordable dans ce domaine, même lorsque le KR global est élevé.
2. **Progression douce** : monter par étapes, éviter un saut brutal de la difficulté 1 à 5 après deux bonnes réponses ; en cas de difficultés répétées, redescendre temporairement sans perdre le niveau déjà acquis.
3. **Défi sans punition** : garder un mélange de consolidation et de nouvelles questions au bon niveau, plutôt qu'une série épuisante de questions 5.
4. **Découverte volontaire** : proposer plus tard un **« Défi expert » optionnel**, où un joueur motivé peut tester un domaine difficile sans le faire subir aux débutants. Ses effets sur KR, scores et classements doivent être définis et protégés contre le farming.
5. **Duels équilibrés** : décider séparément une règle commune de difficulté pour les deux joueurs d'un duel, sans avantager celui qui a un historique plus riche ; conserver le chrono de **20 secondes** sauf décision explicite.
6. **Diagnostic** : premier diagnostic facile pour permettre l'entrée, puis diagnostic approfondi à difficulté variée ; ne pas confondre une première estimation prudente et une limite définitive des capacités.

### Conséquence pour les sessions courtes

Une session de trois questions ne doit pas être forcée dans un pourcentage théorique. Exemple pour un joueur confirmé : **une consolidation accessible, une question à son niveau, une question plus ambitieuse**. Le mélange est recalibré sur plusieurs missions.

## 5. Réserve avancée vérifiée dans le catalogue Git (14 sujets, deux par domaine)

Les fichiers ci-dessous **existent dans `content/nodes` de `main`** et sont à **conserver comme candidats** pour les niveaux 3, 4 ou 5. Cela ne signifie pas que leurs formulations actuelles, leurs difficultés chiffrées ou leurs corrections sont déjà validées.

| Domaine | Connaissances à préserver (slugs canoniques) | Usage possible |
| --- | --- | --- |
| Économie | `elasticite-prix-demande` · `avantage-comparatif-specialisation` | Analyse économique, compréhension de mécanismes |
| Sciences | `effet-doppler-frequence-onde` · `relativite-restreinte-espace-temps` | Physique avancée, distinctions scientifiques |
| Politique & Institutions | `habeas-corpus-controle-detention` · `decentralisation-deconcentration` | Institutions et droits, niveau confirmé/expert |
| Arts & Culture | `fugue-voix-sujet-musical` · `cubisme-picasso-braque` | Musique et histoire de l'art plus spécialisées |
| Géographie | `effet-coriolis-hemispheres` · `projection-mercator-distortions` | Géographie physique et cartographie |
| Histoire | `pax-romana-empire` · `guerres-mediques-grece-perse` | Contextes historiques moins familiers |
| Sport | `endurance-aerobie-anaerobie` · `force-puissance-vitesse` | Physiologie et mesure de la performance |

Le pilote d'accueil 70 ne contient pas ces 14 sujets avancés. **Ils restent présents dans le catalogue Git** : aucune suppression n'est proposée.

## 6. Critères de validation d'une difficulté vraiment progressive

- **Test débutant** : 5–10 joueurs novices comprennent les questions 1–2 dès la première lecture, sans série d'erreurs dues au jargon.
- **Test confirmé/expert** : 5 joueurs aguerris trouvent de vraies questions 4–5 stimulantes, avec corrections instructives et aucune difficulté « fabriquée » par l'énoncé.
- **Test de progression** : une même personne passant d'une faible maîtrise à une maîtrise étayée reçoit progressivement plus de 3–5 **dans les domaines où elle réussit**, et pas ailleurs.
- **Test de non-régression** : versions historiques des questions, diagnostics, duels, missions en cours, ratings et badges inchangés à travers le déploiement.
- **Mesures produit** : satisfaction/ennui après chaque niveau, abandon, temps de réponse, taux de réponses correctes par difficulté, réponses jugées injustes, rétention ; aucune « difficulté ressentie » inférée des seuls anciens `base_difficulty`.

### Séquencement proposé

1. **Conserver le pilote accessible 70 tel quel** pour valider la porte d'entrée.
2. **Auditer les 14 sujets avancés** et préparer un **second lot pilote avancé** (14 à 28 interactions, différents domaines) avec véritable qualité éditoriale.
3. Reclasser le catalogue entier sur l'échelle éditoriale 1–5, en séparant connaissances et interactions ; relever les questions à replacer au niveau 4–5.
4. Étudier une politique adaptative tenant compte du KR fiable **par domaine**, avec fallback prudent et tests unitaires / PostgreSQL isolé.
5. Tester simultanément auprès de novices et de joueurs avancés, puis décider d'un éventuel **Défi expert**.
6. Publier uniquement une **nouvelle version immuable V3** après contrôles et validation explicite. **Aucun changement de production dans ce document.**

**Objectif final :** un joueur novice n'est jamais accueilli par l'effet Doppler ; un joueur expert n'est pas condamné à répondre éternellement à la planète la plus proche du Soleil.
