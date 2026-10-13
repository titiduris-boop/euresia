# Culture G V3 — Revue humaine du pilote (70 questions)

> **Propositions non approuvées** : ce document ne modifie ni la production ni les réponses historiques. Les nouvelles formulations et corrections doivent être relues, sourcées et testées par des joueurs avant publication.

## Contexte

Des retours convergents de bêta-testeurs indiquent que les questions sont mal formulées. Les verbatims détaillés et les taux de satisfaction par question **ne nous ont pas été transmis** ; ce lot est une **sélection de risques éditoriaux**, pas un classement des 70 questions les plus mal notées.

- **Référence** : release active `culture-g-v2-f67f6a8af8591ee4`, catalogues Git et Supabase en lecture seule.
- **70 propositions** : 10 par domaine, 21 QCM / 28 réponses courtes / 21 vrai-faux.
- **6 sujets à réexaminer prioritairement**, plutôt que d'imposer une mauvaise question à un joueur.
- **4 changements de cible** et **10 inversions vrai/faux** expressément repérés : jamais publier sans vérification des solutions.
- **Niveaux proposés (non intégrés au jeu)** : Découverte 21 · Curiosité 31 · Exploration 18.

## Décisions requises avant un test joueur

| Priorité | Domaine | Interaction | Pourquoi elle mérite peut-être d'être remplacée |
| --- | --- | --- | --- |
| P0 | Sciences | `entropie-seconde-loi-qcm` | CHANGEMENT DE CIBLE : remplace une question de thermodynamique très spécialisée par une observation concrète. Distracteurs encore faibles : sujet candidat à remplacement après test. |
| P0 | Politique & Institutions | `habeas-corpus-controle-detention-reponse-courte` | Encore un rappel de vocabulaire spécialisé ; **candidat à un QCM ou à une autre connaissance** si les testeurs ne le trouvent pas captivant. |
| P0 | Arts & Culture | `arcs-voutes-architecture-romaine-qcm` | Terme difficile : proposer une illustration des deux voûtes. Sans visuel, reconsidérer l'intérêt grand public. |
| P0 | Arts & Culture | `chanson-de-geste-roland-reponse-courte` | Le sujet reste spécialisé. À tester : si le terme n'intéresse pas, remplacer plutôt que compliquer l'énoncé. |
| P0 | Géographie | `courants-marins-thermohaline-qcm` | Le terme est très spécialisé et les distracteurs restent imparfaits. Demander un retour explicite des bêta-testeurs ; sujet candidat au remplacement. |
| P0 | Sport | `paralympiques-origines-classification-reponse-courte` | Terme technique peu motivant en réponse libre. Si les joueurs le trouvent arbitraire, préférer un QCM explicatif ou remplacer cette interaction. |

Ces six questions sont conservées **comme contre-exemples de notre ancien réflexe « définir un terme »** : si la nouvelle formulation reste scolaire, il faudra supprimer cette interaction du lot pilote et sélectionner une autre connaissance dans le catalogue, sans changer la taille du lot.

## Avant / après pour les 70 interactions

Les réponses ci-dessous sont **des clés éditoriales proposées**, pas une preuve de leur acceptation par le correcteur. Les quatre propositions et les solutions privées exactes figurent dans les sept fichiers JSON.

### Économie

| Type | Question V2 actuellement active | Proposition V3 | Réponse cible envisagée | Revue |
| --- | --- | --- | --- | --- |
| QCM | Un pays produit davantage, mais ses habitants ne vivent pas forcément mieux. Quelle distinction cela illustre-t-il ? | **Le PIB d’un pays augmente, mais l’accès aux soins reste difficile. Qu’est-ce que cela montre ?** | Produire davantage ne suffit pas à améliorer les conditions de vie | À valider |
| QCM | Si beaucoup de vendeurs proposent le même produit, pourquoi l’un d’eux a-t-il du mal à imposer un prix plus élevé ? | **Deux boulangeries vendent le même pain dans la même rue. Qu'est-ce qui limite le prix demandé par chacune ?** | Les clients peuvent acheter le pain chez l'autre boulangerie | À valider |
| QCM | Si les administrations publiques dépensent plus qu’elles ne reçoivent pendant une année, comment appelle-t-on cet écart ? | **Cette année, les administrations publiques dépensent plus qu'elles ne perçoivent. Quel mot décrit cet écart ?** | Le déficit public | À valider |
| Réponse courte | Comment appelle-t-on la richesse créée par une entreprise après déduction des biens et services achetés pour produire ? | **Une entreprise vend pour 500 € et utilise 200 € de biens et services achetés. Comment appelle-t-on les 300 € de richesse créés ?** | valeur ajoutée | À valider |
| Réponse courte | Comment appelle-t-on le risque de pertes qui touche les investissements lorsque l’ensemble des marchés baisse ? | **Vous avez diversifié vos placements, mais presque toutes les Bourses chutent en même temps. Quel risque reste présent ?** | risque de marché | À valider |
| Réponse courte | Comment appelle-t-on en économie un effet d’une activité sur d’autres personnes, sans qu’il soit pris en compte dans le prix ? | **Une usine pollue le quartier sans que ce coût apparaisse dans le prix de ses produits. Comment nomme-t-on cet effet en économie ?** | externalité | À valider |
| Réponse courte | Comment appelle-t-on l’avantage d’un pays qui produit un bien en renonçant à moins d’autres biens que son partenaire ? | **Un pays renonce à moins de production que son voisin pour fabriquer du blé. Comment appelle-t-on cet avantage relatif ?** | avantage comparatif | À valider |
| Vrai/Faux | La satisfaction apportée par chaque portion supplémentaire diminue forcément, pour tout produit et dans toute situation. | **En économie, l'utilité marginale mesure la satisfaction totale procurée par tous les achats déjà réalisés.** | Faux | À valider |
| Vrai/Faux | Un pays doit forcément produire mieux que tous les autres pour tirer profit du commerce international. | **Un pays moins productif que son voisin dans tous les secteurs ne peut pas bénéficier d'échanges commerciaux.** | Faux | À valider |
| Vrai/Faux | Une demande peu sensible au prix ne change absolument jamais lorsque le prix varie. | **Quand la demande est peu sensible au prix, les ventes varient proportionnellement moins que le prix.** | Vrai | À valider |

### Sciences

| Type | Question V2 actuellement active | Proposition V3 | Réponse cible envisagée | Revue |
| --- | --- | --- | --- | --- |
| QCM | Quel phénomène atmosphérique naturel rend la surface de la Terre plus chaude qu’elle ne le serait sans certains gaz ? | **Sans certains gaz de l'atmosphère, la Terre serait beaucoup plus froide. Quel phénomène naturel explique cet écart ?** | L'effet de serre | À valider |
| QCM | Un système est isolé : il n’échange ni matière ni énergie avec l’extérieur. Selon le deuxième principe, que peut faire son entropie totale ? | **Dans une pièce fermée, un parfum se diffuse peu à peu dans l'air. Quelle évolution observe-t-on ?** | Les molécules se dispersent davantage dans la pièce | **P0 / sujet à reconsidérer** |
| QCM | Dans une petite population, certaines versions de gènes deviennent plus fréquentes par simple hasard. Quel phénomène est à l’œuvre ? | **Dans une petite population, une variante génétique devient courante par hasard, sans avantage particulier. Comment nomme-t-on ce phénomène ?** | La dérive génétique | À valider |
| Réponse courte | Comment appelle-t-on l’énergie associée aux mouvements et aux interactions microscopiques des particules d’un gaz ? | **Quand on chauffe un gaz, ses particules s'agitent davantage. Comment s'appelle l'énergie liée à leurs mouvements et interactions ?** | Énergie interne | À valider |
| Réponse courte | Comment appelle-t-on une substance qui accélère une réaction chimique sans être consommée à la fin ? | **Une substance accélère une réaction chimique et se retrouve disponible à la fin. Comment appelle-t-on cette substance ?** | catalyseur | À valider |
| Réponse courte | Nous n’hébergeons pas des microbes uniquement dans l’intestin : la peau possède aussi sa communauté. Quel terme désigne une telle communauté de micro-organismes ? | **Notre peau abrite toute une communauté de bactéries, de champignons et d'autres micro-organismes. Quel nom donne-t-on à cette communauté ?** | Microbiote | À valider |
| Réponse courte | Une membrane laisse passer l’eau mais retient le sucre. Quel phénomène explique le transfert net d’eau entre deux solutions de concentrations différentes, à pression égale ? | **Un raisin sec gonfle quand on le met dans l'eau. Quel phénomène fait entrer de l'eau à travers les membranes de ses cellules ?** | Osmose | À valider |
| Vrai/Faux | Un gaz qui pousse un piston reçoit forcément de l’énergie de ce piston. | **Quand un gaz pousse un piston vers l'extérieur, c'est le piston qui fournit le travail mécanique au gaz.** | Faux | À valider |
| Vrai/Faux | Dans toutes les publications, les mots « microbiote » et « microbiome » ont une définition parfaitement identique. | **La peau et l'intestin abritent des communautés de micro-organismes différentes.** | Vrai | À valider |
| Vrai/Faux | Si une source sonore et un observateur restent immobiles dans l’air au repos, leur mouvement relatif produit un effet Doppler. | **Le son d'une sirène paraît plus aigu quand l'ambulance approche, puis plus grave quand elle s'éloigne.** | Vrai | À valider |

### Politique & Institutions

| Type | Question V2 actuellement active | Proposition V3 | Réponse cible envisagée | Revue |
| --- | --- | --- | --- | --- |
| QCM | Habiter dans un pays ne signifie pas forcément en être ressortissant. Quel lien juridique unit une personne à un État ? | **Une étudiante possède un passeport espagnol, mais habite à Lyon. Quel lien juridique la rattache à l'Espagne ?** | Sa nationalité | À valider |
| QCM | Un service public doit fonctionner régulièrement, selon sa mission et ses horaires. Quel principe répond à cette exigence ? | **Les urgences d'un hôpital public restent accessibles la nuit. Quel principe du service public cela illustre-t-il ?** | La continuité | À valider |
| QCM | L’État confie une compétence à une collectivité territoriale dotée d’élus et d’une autonomie juridique. Comment appelle-t-on ce transfert ? | **Une région élue reçoit de l'État la gestion d'une compétence. Comment appelle-t-on ce transfert ?** | La décentralisation | À valider |
| Réponse courte | Comment appelle-t-on le va-et-vient d’un texte de loi entre les deux chambres françaises ? | **Un projet de loi passe de l'Assemblée nationale au Sénat, puis revient à l'Assemblée. Comment appelle-t-on cet aller-retour ?** | navette parlementaire | À valider |
| Réponse courte | Pour décider plus près du terrain, l’État donne des pouvoirs à ses préfets et à ses services locaux. Quel mécanisme utilise-t-il ? | **Un préfet prend localement des décisions au nom de l'État. Comment appelle-t-on cette organisation des services de l'État ?** | déconcentration | À valider |
| Réponse courte | Quel recours de la tradition anglaise, au nom latin célèbre, permet de faire vérifier une détention par un juge ? | **Dans la tradition juridique anglaise, quel recours permet à un juge de contrôler rapidement la légalité d'une détention ?** | Habeas corpus | **P0 / sujet à reconsidérer** |
| Réponse courte | Faire les lois relève du législatif, les mettre en œuvre de l’exécutif. Quelle fonction tranche les litiges selon le droit ? | **Le Parlement fait les lois, le gouvernement les applique. Quel pouvoir est chargé de juger les litiges ?** | judiciaire | À valider |
| Vrai/Faux | Puisque le département intervient dans l’aide sociale, une commune n’a jamais le droit de proposer une aide aux habitants. | **En France, une commune peut proposer des aides sociales facultatives, même si le département agit aussi dans ce domaine.** | Vrai | À valider |
| Vrai/Faux | Une habitude répétée entre États devient forcément une coutume juridique, même s’ils ne la considèrent pas comme une obligation. | **Un usage répété entre États suffit, à lui seul, à créer une règle obligatoire de droit international.** | Faux | À valider |
| Vrai/Faux | Selon l’article 21, c’est le Président de la République qui dirige l’action du Gouvernement français. | **Selon la Constitution française, le président de la République dirige officiellement l'action du gouvernement.** | Faux | À valider |

### Arts & Culture

| Type | Question V2 actuellement active | Proposition V3 | Réponse cible envisagée | Revue |
| --- | --- | --- | --- | --- |
| QCM | Comment appelle-t-on la voûte obtenue quand deux voûtes en berceau se croisent ? | **Dans certains thermes romains, deux voûtes en berceau se croisent au-dessus d'une salle. Comment nomme-t-on cette structure ?** | Une voûte d'arêtes | **P0 / sujet à reconsidérer** |
| QCM | Quelle manière de peindre associe-t-on souvent aux impressionnistes, comme Monet ? | **Monet cherche à saisir la lumière d'un instant avec des touches de peinture visibles. À quel mouvement appartient-il ?** | L'impressionnisme | À valider |
| QCM | Quel héros de la mythologie grecque tente de rejoindre Ithaque après la guerre de Troie ? | **Après la guerre de Troie, quel héros met de longues années à rejoindre son île d'Ithaque ?** | Ulysse | À valider |
| Réponse courte | Comment appelle-t-on l’ordre architectural grec au chapiteau généralement le plus sobre ? | **Sur un temple grec, le sommet des colonnes est très sobre, sans volutes. Quel ordre architectural reconnaît-on ?** | dorique | À valider |
| Réponse courte | Comment appelle-t-on l’art de tracer les lettres de manière décorative et expressive ? | **Sur un manuscrit, les lettres deviennent de véritables motifs décoratifs. Comment s'appelle cet art d'écrire ?** | calligraphie | À valider |
| Réponse courte | Comment appelle-t-on l’assemblage des plans d’un film pour en construire le rythme et le récit ? | **Au cinéma, on choisit l'ordre et la durée des plans pour construire le récit. Comment appelle-t-on ce travail ?** | montage | À valider |
| Réponse courte | Comment appelle-t-on le genre de poème médiéval auquel appartient La Chanson de Roland ? | **La Chanson de Roland raconte en vers les exploits d'un héros médiéval. À quel genre de récit appartient-elle ?** | chanson de geste | **P0 / sujet à reconsidérer** |
| Vrai/Faux | Dans les arts du monde islamique, toute image d’un être vivant a toujours été interdite, quel que soit le contexte. | **Les arts du monde islamique se limitent à la calligraphie et aux motifs géométriques.** | Faux | À valider |
| Vrai/Faux | À Java et à Bali, tous les ensembles de gamelan jouent exactement avec les mêmes instruments. | **Les ensembles de gamelan de Java et de Bali peuvent avoir des instruments et des styles musicaux différents.** | Vrai | À valider |
| Vrai/Faux | Les morceaux de blues comptent tous exactement douze mesures. | **La célèbre grille de douze mesures est l'une des formes du blues, mais ce n'est pas la seule.** | Vrai | À valider |

### Géographie

| Type | Question V2 actuellement active | Proposition V3 | Réponse cible envisagée | Revue |
| --- | --- | --- | --- | --- |
| QCM | Comment appelle-t-on un immense mouvement circulaire de courants à la surface des océans ? | **Dans certains océans, des courants de surface tournent en vastes circuits. Quel nom donne-t-on à ces ensembles ?** | Des gyres océaniques | **P0 / sujet à reconsidérer** |
| QCM | Quand les constructions d’une ville gagnent du terrain sur les espaces agricoles alentour, quel phénomène observe-t-on ? | **Autour d'une ville, des lotissements remplacent progressivement les champs. Quel phénomène cela illustre-t-il ?** | L'étalement urbain | À valider |
| QCM | Quand les sièges de grandes entreprises et les centres de décision se concentrent dans quelques grandes villes, de quel phénomène parle-t-on ? | **Les sièges de banques et de grandes entreprises se concentrent dans quelques grandes villes. Quel phénomène observe-t-on ?** | La métropolisation | À valider |
| Réponse courte | Comment appelle-t-on le transport de marchandises passant du bateau au train ou au camion dans le même conteneur ? | **Un conteneur arrive par bateau, puis repart par train sans être vidé. Comment appelle-t-on ce type de transport ?** | transport intermodal | À valider |
| Réponse courte | Comment appelle-t-on couramment une zone où il est particulièrement difficile de trouver un médecin ? | **Dans une zone rurale, il faut parfois parcourir des dizaines de kilomètres pour consulter un médecin. Quelle expression décrit cette situation ?** | désert médical | À valider |
| Réponse courte | Comment appelle-t-on la répartition des différentes sources d’énergie utilisées par un pays ? | **Un pays utilise du pétrole, du nucléaire, du solaire et de l'éolien. Comment appelle-t-on la répartition de ces sources d'énergie ?** | mix énergétique | À valider |
| Réponse courte | Après un tremblement de terre, une carte indique des niveaux de secousses différents selon les communes. Quel indicateur est représenté ? | **Un même séisme est à peine ressenti dans une ville, mais provoque de gros dégâts dans une autre. Quelle mesure décrit les effets observés sur place ?** | Intensité | À valider |
| Vrai/Faux | On peut définir la mousson uniquement par la quantité de pluie, sans tenir compte des vents. | **La mousson est liée à un changement saisonnier des vents, qui peut entraîner une saison très pluvieuse.** | Vrai | À valider |
| Vrai/Faux | Un pays situé à la source d’un fleuve peut toujours l’utiliser sans tenir compte des pays en aval. | **Un barrage construit en amont d'un fleuve ne peut pas modifier la quantité d'eau reçue dans les pays en aval.** | Faux | À valider |
| Vrai/Faux | El Niño provoque exactement les mêmes sécheresses et pluies dans tous les pays. | **El Niño est un phénomène climatique qui prend naissance dans l'océan Atlantique.** | Faux | À valider |

### Histoire

| Type | Question V2 actuellement active | Proposition V3 | Réponse cible envisagée | Revue |
| --- | --- | --- | --- | --- |
| QCM | Comment appelle-t-on une guerre qui mobilise largement les usines et la population civile, en plus des armées ? | **En 1914-1918, les usines et la population civile participent massivement à l'effort militaire. Comment qualifie-t-on ce conflit ?** | Une guerre totale | À valider |
| QCM | En quelle année des pays d’Afrique et d’Asie se réunissent-ils à Bandung pour affirmer leur place dans le monde ? | **En 1955, des pays d'Afrique et d'Asie se réunissent pour affirmer leur place dans le monde. Dans quelle ville ?** | Bandung | À valider |
| QCM | Pendant la guerre froide, quel mouvement cherche à garder son autonomie face aux blocs américain et soviétique ? | **Pendant la guerre froide, certains États refusent de se ranger dans le bloc américain ou soviétique. Quel mouvement les rassemble ?** | Le Mouvement des non-alignés | À valider |
| Réponse courte | Comment appelle-t-on le processus qui transforme, au fil des générations, des espèces sauvages en plantes cultivées ou en animaux d’élevage ? | **Le blé sauvage devient une plante cultivée et certains animaux sauvages sont élevés par les humains. Quel processus explique ces transformations ?** | domestication | À valider |
| Réponse courte | Quel pays des Caraïbes est devenu indépendant en 1804 après une révolution contre l’esclavage à Saint-Domingue ? | **Quel pays devient indépendant en 1804 après la révolution menée à Saint-Domingue contre l'esclavage et la domination coloniale ?** | Haïti | À valider |
| Réponse courte | Quel nom hébreu, couramment utilisé en français, désigne le génocide des Juifs d’Europe par les nazis et leurs collaborateurs ? | **Quel mot venu de l'hébreu désigne, en français, le génocide des Juifs d'Europe perpétré par les nazis et leurs collaborateurs ?** | Shoah | À valider |
| Réponse courte | Quelle religion née en Inde se diffuse vers la Chine, notamment grâce aux moines voyageant sur les routes de la soie ? | **Des moines traversent l'Asie avec des textes venus d'Inde. Quelle religion contribuent-ils à diffuser jusqu'en Chine ?** | bouddhisme | À valider |
| Vrai/Faux | Sur les routes de la soie, les marchands transportaient uniquement du tissu de soie. | **Sur les routes de la soie, on échangeait aussi des idées et des religions, pas seulement des marchandises.** | Vrai | À valider |
| Vrai/Faux | La fin légale de l’esclavage a eu lieu à des dates différentes selon les pays et les empires. | **L'esclavage a été aboli à des moments différents selon les pays et les empires.** | Vrai | À valider |
| Vrai/Faux | Dans l’Athènes antique, les citoyens pouvaient participer directement à l’Assemblée pour prendre des décisions. | **Dans l'Athènes antique, l'Assemblée participait directement aux décisions, mais une partie des habitants n'avait pas le droit d'y voter.** | Vrai | À valider |

### Sport

| Type | Question V2 actuellement active | Proposition V3 | Réponse cible envisagée | Revue |
| --- | --- | --- | --- | --- |
| QCM | Deux sportifs soulèvent la même charge sur la même hauteur, mais l’un est plus rapide. Quelle qualité exprime-t-il davantage ? | **Deux haltérophiles soulèvent la même charge sur la même hauteur, mais l'un va plus vite. Quelle qualité développe-t-il davantage ?** | La puissance | À valider |
| QCM | Quelle ville a accueilli les premiers Jeux olympiques de l’ère moderne en 1896 ? | **En 1896, dans quelle ville ont lieu les premiers Jeux olympiques de l'ère moderne ?** | Athènes | À valider |
| QCM | Quelle organisation internationale tient à jour la liste des substances interdites dans le sport ? | **Quelle organisation internationale actualise la liste des substances et méthodes interdites dans le sport ?** | L'Agence mondiale antidopage | À valider |
| Réponse courte | Comment appelle-t-on la filière qui utilise l’oxygène pour fournir de l’énergie lors d’un effort prolongé ? | **Pendant un effort long comme un marathon, quelle filière énergétique utilise l'oxygène pour alimenter les muscles ?** | Filière aérobie | À valider |
| Réponse courte | Comment appelle-t-on la famille de nutriments à laquelle appartiennent les sucres et l’amidon ? | **Le pain, le riz et les pâtes sont riches en une famille de nutriments utilisée comme énergie. Laquelle ?** | Glucides | À valider |
| Réponse courte | Comment appelle-t-on le système qui répartit les athlètes en catégories aux Jeux paralympiques ? | **Aux Jeux paralympiques, quel système répartit les athlètes selon l'impact de leur handicap sur leur sport ?** | Classification sportive | **P0 / sujet à reconsidérer** |
| Réponse courte | Comment appelle-t-on le nombre de battements du cœur en une minute ? | **Une montre de sport affiche 145 battements de cœur par minute. Quelle mesure indique-t-elle ?** | Fréquence cardiaque | À valider |
| Vrai/Faux | Aux premiers Jeux olympiques modernes de 1896, le marathon mesurait déjà exactement 42,195 kilomètres. | **Aux Jeux d'Athènes en 1896, le marathon était plus court que la distance officielle d'aujourd'hui.** | Vrai | À valider |
| Vrai/Faux | Dans une course de nage libre, utiliser le crawl est toujours obligatoire. | **En nage libre, un nageur peut choisir sa technique, même si le crawl est le plus souvent utilisé.** | Vrai | À valider |
| Vrai/Faux | Avec le Fosbury Flop, un sauteur franchit la barre le dos tourné vers elle. | **Au saut en hauteur, la technique Fosbury consiste à franchir la barre en lui tournant le dos.** | Vrai | À valider |

## Relecture recommandée

1. **Éditorial** : noter sur 5 clarté, intérêt, plaisir d'apprendre, niveau perçu. Un P0 non convaincant est remplacé, pas simplement raccourci.
2. **Notateur** : tester les bonnes réponses et les variantes plausibles, notamment en réponse courte. Aucun nouvel alias n'est activé dans ces propositions tant qu'il n'est pas testé.
3. **Scientifique / culturel** : vérifier la vérité, le contexte et les sources, spécialement quand la cible ou la valeur Vrai/Faux change.
4. **Bêta qualitative** : faire lire un ensemble mixte à au moins cinq joueurs sans afficher la réponse à l'avance ; demander ce qu'ils ont compris et ce qu'ils auraient répondu spontanément.
5. **Go/no-go** : zéro ambiguïté ou rejet injustifié résiduel, retours satisfaisants et relecture des 70 solutions avant d'envisager le chantier des 830 restantes.

## État technique

- Charte : `docs/editorial/v3/CHARTE_CULTURE_G_V3.md`.
- Données source + propositions : `docs/editorial/v3/pilote/*.json`.
- Contrôle local/CI : `node scripts/test-culture-g-v3-pilot.mjs`.
- **Aucun des 300 JSON de connaissances ni aucune table Supabase ne sont modifiés.**
- Aucun import, aucune publication, aucune écriture sur l'historique du joueur.
