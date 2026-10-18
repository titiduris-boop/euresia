# Eurésia — Culture G V3 · Recalibrage éditorial après la bêta fermée

> **ARCHIVE ÉDITORIALE — première version du pilote, avant simplification des sujets.** Les chiffres 21 QCM / 28 réponses courtes / 21 vrai-faux et les six questions P0 décrivent **l'ancien lot**, maintenant remplacé dans `pilote/*.json` par 70 connaissances accessibles (50 QCM / 16 vrai-faux / 4 réponses courtes). Voir `REVUE_PILOTE_70.md` et `CHARTE_CULTURE_G_V3.md` pour l'état actuel. Ne pas interpréter les exemples ci-dessous comme des questions encore proposées à la publication.

**Statut : travail de revue — non approuvé, non publié.**  
**Source :** les 70 propositions de `docs/editorial/v3/pilote/*.json` (7 domaines × 10 questions), rapprochées des formulations et solutions V2 actives conservées dans chaque fichier.

## 1. Diagnostic : nous sommes encore trop près d'un contrôle de connaissances

Le problème révélé par les premiers retours de bêta fermée est **la qualité du jeu**, et pas seulement le français des questions. Réécrire une définition technique sous forme d'une phrase plus longue n'en fait pas une question passionnante.

| Constats sur le pilote préparé | Conséquences |
| --- | --- |
| 70 questions : **21 QCM, 28 réponses courtes, 21 vrai/faux** | Répartition choisie pour comparer les formats, **pas** un objectif de production. |
| **26/28 réponses courtes** reposent sur la restitution d'un terme, d'une notion ou d'une expression ciblée (revue éditoriale manuelle ; deux exceptions orientées faits : Haïti et bouddhisme) | Risque de « récitation scolaire », y compris après reformulation. À rééquilibrer au profit des faits mémorables, déductions et questions à contexte. |
| **6 sujets P0** explicitement problématiques | Ne pas les présenter en bêta comme s'ils avaient été approuvés. |
| Les **21 QCM** ont été relus par rapport à leur option `correct_option_id` : aucune divergence manifeste entre la clé et la réponse formulée dans le pilote | Cela **ne valide pas** les faits ni la qualité des trois distracteurs ; plusieurs sont manifestement trop faibles. |
| Le vrai/faux représente **13 vrais et 8 faux** | Pas d'objectif artificiel de 50/50 question par question ; privilégier un fait intéressant et non un faux produit par « jamais/toujours ». |
| `seismes-magnitude-intensite-reponse-courte` attend seulement **« Intensité »** | « Intensité sismique », réponse raisonnable et plus précise, n'est pas inscrite dans la liste des réponses acceptées. **Bloquant pour cette interaction avant publication V3.** |

**Important :** la correspondance technique des clés QCM ne suffit pas à attester qu'une question est fiable. La vérification factuelle par sources, la revue des distracteurs et la simulation des réponses libres restent à faire pour **les 70**.

## 2. Nouvelle règle : ne plus imposer 40 % de « réponse courte »

Le format doit découler de la **connaissance** et de l'expérience souhaitée, et non d'un quota 3 QCM / 4 réponses courtes / 3 vrai-faux :

- **Réponse courte** : uniquement si une réponse naturelle et suffisamment consensuelle est raisonnablement trouvable, et si le correcteur sait accepter toutes les formulations plausibles. Exemple : « Quel pays devient indépendant en 1804 après la révolution de Saint-Domingue ? » → « Haïti ».
- **QCM** : pour tester un choix, une explication causale, la reconnaissance d'un phénomène, une distinction claire. Proposer **trois distracteurs crédibles**, dans le même registre, sans réponses fantaisistes et sans deux bonnes réponses possibles.
- **Vrai/faux** : affirmation univoque, surprenante et vérifiable. Pas une négation absurde ni un fait déjà évident dans la phrase.
- **Connaissance trop spécialisée** : soit elle apporte une véritable découverte à un niveau annoncé `Exploration` ou `Expert`, soit elle est **remplacée**, au lieu d'être maquillée par une anecdote artificielle.
- **Correction systématique** : **réponse** + **pourquoi** + un petit fait que le joueur aura envie de retenir. Ne pas paraphraser seulement l'énoncé.

La difficulté doit venir de l'information à connaître, **pas de la nécessité de deviner le terme exact auquel le rédacteur pensait**.

## 3. Sept exemples pour calibrer le standard (un par domaine)

**Ces exemples sont des *directions éditoriales*, pas des interactions importables.** Certains changent volontairement de type ou de cible : les identifiants, options et solutions ne doivent **jamais** être réutilisés tels quels sans un versionnement compatible.

### Économie — À conserver, en évitant le scolaire

**Pilote actuel :** « Cette année, les administrations publiques dépensent plus qu'elles ne perçoivent. Quel mot décrit cet écart ? »  
**Proposition à comparer :** « Une ville dépense plus qu'elle ne reçoit cette année. Parle-t-on de sa dette ou de son déficit ? »  
**Réponse :** de son **déficit**.  
**Correction :** « Le déficit mesure le manque de recettes sur une période. La dette, elle, représente les sommes encore dues. »  
**À discuter :** QCM ou réponse courte avec `déficit` + `déficit public` acceptés ? Garder un vrai choix, pas des distracteurs grotesques.

### Sciences — À conserver si le niveau est assumé

**Pilote actuel :** « Dans une petite population, une variante génétique devient courante par hasard, sans avantage particulier. Comment nomme-t-on ce phénomène ? »  
**Proposition :** « Dans une petite population d'oiseaux, une couleur de plumage devient dominante sans aider à survivre. Quel mécanisme peut l'expliquer ? »  
**Réponse :** la **dérive génétique** (QCM avec alternatives `sélection naturelle`, `sélection artificielle`, etc.).  
**Correction :** « Dans une petite population, le hasard peut faire progresser une variante génétique même sans avantage pour la survie. »  
**À discuter :** convient-il au niveau `Exploration`, et les distracteurs sont-ils réellement équivalents ?

### Politique & Institutions — Convertir le jargon en compréhension

**Pilote actuel :** « Dans la tradition juridique anglaise, quel recours permet à un juge de contrôler rapidement la légalité d'une détention ? » → « habeas corpus ».  
**Proposition V3 de remplacement / QCM :** « Un prisonnier demande à un juge de vérifier rapidement si sa détention est légale. Quelle liberté cherche-t-il à protéger ? »  
**Réponse :** être **protégé contre une détention arbitraire**.  
**Correction :** « Dans la tradition juridique anglaise, l'*habeas corpus* sert justement à faire vérifier la légalité d'une détention. »  
**Pourquoi :** le joueur apprend le terme dans la correction plutôt que d'être éliminé parce qu'il ne le connaissait pas.

### Arts & Culture — Faire observer plutôt que réciter

**Pilote actuel :** « Monet cherche à saisir la lumière d'un instant avec des touches de peinture visibles. À quel mouvement appartient-il ? »  
**Proposition à comparer :** « Dans de nombreuses toiles de Monet, les touches de couleur restent visibles. Qu'essaie-t-il notamment de saisir ? »  
**Réponse :** **les variations de lumière et l'impression d'un instant**.  
**Correction :** « Les impressionnistes, dont Monet, cherchent souvent à rendre des sensations visuelles fugitives plutôt que des contours parfaitement lissés. »  
**Pourquoi :** poser une question sur une **observation artistique**, pas seulement demander une étiquette connue. Nécessite une vraie revue des distracteurs.

### Géographie — Remplacer « gyre » par une curiosité concrète

**Pilote actuel :** « Dans certains océans, des courants de surface tournent en vastes circuits. Quel nom donne-t-on à ces ensembles ? » → « gyres océaniques ».  
**Proposition V3 / QCM :** « Pourquoi des déchets plastiques flottants s'accumulent-ils dans certaines zones éloignées des côtes ? »  
**Réponse :** **de grands courants circulaires les concentrent**.  
**Correction :** « Certains gyres océaniques rassemblent progressivement les déchets flottants. Il ne s'agit pas d'îles de plastique compactes. »  
**Pourquoi :** une question de culture environnementale intéressante même si le mot « gyre » est inconnu. Changement de cible à contrôler.

### Histoire — Une vraie découverte, accessible

**Pilote actuel :** « Quel pays devient indépendant en 1804 après la révolution menée à Saint-Domingue contre l'esclavage et la domination coloniale ? »  
**Proposition :** **conserver** la question, avec éventuellement « dans les Caraïbes » comme repère supplémentaire.  
**Réponse :** **Haïti** (et variantes orthographiques).  
**Correction :** « Haïti proclame son indépendance en 1804 après une révolution contre l'esclavage et la domination coloniale française. »  
**Pourquoi :** repère historique précis, intéressant, et réponse libre naturelle. Pas besoin de « premiumiser » artificiellement ce qui fonctionne déjà.

### Sport — Remplacer la définition de « classification sportive »

**Pilote actuel :** « Aux Jeux paralympiques, quel système répartit les athlètes selon l'impact de leur handicap sur leur sport ? » → « classification sportive ».  
**Proposition V3 / QCM :** « Pourquoi la classification des athlètes paralympiques dépend-elle aussi du sport pratiqué ? »  
**Réponse :** **parce qu'un même handicap peut avoir des conséquences différentes selon la discipline**.  
**Correction :** « La classification cherche à comparer les performances en tenant compte de l'impact du handicap dans chaque sport. »  
**Pourquoi :** une connaissance utile sur l'équité sportive, plutôt qu'un nom de procédure administrative à réciter.

## 4. Six questions P0 — décision humaine avant test

| Domaine | Interaction V2 / pilote | Décision envisagée |
| --- | --- | --- |
| Sciences | `entropie-seconde-loi-qcm` | **Remplacer** l'énoncé tautologique « un parfum se diffuse... les molécules se dispersent » ; sinon retirer du pilote. |
| Politique & Institutions | `habeas-corpus-controle-detention-reponse-courte` | **Passer en QCM de compréhension** ou choisir un autre sujet. |
| Arts & Culture | `arcs-voutes-architecture-romaine-qcm` | **Illustration indispensable** pour être honnête ; sinon remplacer. |
| Arts & Culture | `chanson-de-geste-roland-reponse-courte` | Garder le genre comme **découverte dans la correction**, ou remplacer. |
| Géographie | `courants-marins-thermohaline-qcm` | **Question sur les plastiques et les courants**, plutôt qu'un terme technique. |
| Sport | `paralympiques-origines-classification-reponse-courte` | **Question sur l'équité sportive**, pas le nom du système. |

## 5. Portes de validation avant les 900 questions

1. **Valider la direction éditoriale** sur 7 à 14 exemples **sans publication**.
2. Réécrire ou remplacer les 6 P0 et les réponses courtes les moins naturelles, sans imposer un quota de format.
3. Réviser **les 70 questions** avec des distracteurs de qualité, des variantes raisonnables de réponse courte et un niveau explicitement choisi.
4. Faire une **recette qualitative à l'aveugle**, au moins cinq joueurs, sans les réponses affichées initialement. Conserver les verbatims et marquer `clarté / intérêt / équité de correction / difficulté`.
5. Réconcilier **énoncés, choix, solutions privées, corrections, sources et validation automatisée**, avant tout test sur une version de catalogue **isolée**.
6. Seulement après validation, décliner cette méthode sur les 830 questions restantes, versionner le contenu sans modifier la release V2 publiée ni l'historique des joueurs.

**Aucune des propositions de ce fichier ne modifie `content/nodes`, les migrations, la base Supabase ou la production.**
