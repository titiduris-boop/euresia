# Culture G V2 — 92 décisions de notation proposées

Comparaison hors ligne avec la sauvegarde Supabase identifiée et vérifiée par SHA-256. Aucune écriture distante, aucune nouvelle réécriture. Ce rapport prépare la revue humaine ; il ne constitue pas une approbation ni une vérification nouvelle de chaque source.

75 changements de cible de réponse courte, une reformulation avec variante équivalente (externalité), un changement de cible QCM et 15 changements d’assertion accompagnés de changements de vérité. Les 15 cas ne sont pas tous une simple négation mot pour mot de la V1. Aucune différence n’est neutralisée en restaurant artificiellement une réponse.

Les sources et corrections ci-dessous constituent la justification éditoriale existante, à contrôler individuellement. Le manifeste contient les options, variantes, corrections intégrales, résultats du correcteur entre versions et empreintes avant/après. Les 92 approbations sont actuellement nulles. Les contrôles factuels ciblés sont explicitement distingués des références non réouvertes.

Risque commun : corriger une question V1 avec une solution V2. Décision technique proposée : conserver des versions immuables, rattacher chaque parcours à son catalogue et ne recalculer aucun résultat historique.

## 1. angkor-ville-temples-hydraulique-short

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : À Angkor, quel type d’ouvrages gère l’eau, en plus des temples et des villes anciennes ?

Solution V1 : `{"accepted_answers":["les ouvrages hydrauliques","ouvrages hydrauliques","les infrastructures hydrauliques","infrastructures hydrauliques"]}`.

V2 : À Angkor, cite un type d’aménagement construit pour retenir ou faire circuler l’eau.

Solution V2 : `{"accepted_answers":["bassins","un bassin","des bassins","bassin","réservoir","réservoirs","un réservoir","des réservoirs","canal","canaux","un canal","des canaux","digue","digues","une digue","des digues","baray","barays","un baray"]}`.

Justification existante : Des bassins, des réservoirs, des canaux et des digues faisaient partie du système hydraulique d’Angkor.

- [Angkor — World Heritage List](https://whc.unesco.org/en/list/668)

Contrôle ciblé : Les ouvrages hydrauliques d’Angkor comprennent bassins, canaux, barays et digues. [Source](https://www.unesco.org/en/articles/angkor-water-crisis-0). Méthode : Primary indexed text.

## 2. architecture-gothique-caracteristiques-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment s’appelle le support extérieur qui reprend les poussées des voûtes d’une cathédrale gothique ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Arc-boutant"]}`.

V2 : Comment appelle-t-on les fenêtres décorées de morceaux de verre coloré, célèbres dans les cathédrales ?

Solution V2 : `{"accepted_answers":["vitraux","les vitraux","vitrail","un vitrail","des vitraux"],"answer_kind":"term"}`.

Justification existante : Des vitraux. Ils diffusent une lumière colorée et représentent souvent des personnages ou des récits.

- [Gothic architecture, an introduction](https://smarthistory.org/gothic-architecture-an-introduction/)
- [The Gothic style – an introduction](https://www.vam.ac.uk/articles/the-gothic-style-an-introduction)
- [Gothic architecture](https://www.britannica.com/art/Gothic-architecture)

Contrôle ciblé : Les églises gothiques possèdent des fenêtres en verre coloré représentant notamment des récits religieux. [Source](https://www.vam.ac.uk/articles/sacred-stained-glass). Méthode : Primary indexed text.

## 3. arcs-voutes-architecture-romaine-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment s’appelle la voûte formée par l’intersection de deux voûtes en berceau ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Voûte d’arêtes"]}`.

V2 : Quel nom donne-t-on à une longue voûte arrondie, comme un demi-cylindre ?

Solution V2 : `{"accepted_answers":["voûte en berceau","une voûte en berceau","voute en berceau","berceau"],"answer_kind":"term"}`.

Justification existante : Une voûte en berceau : sa forme prolonge celle d’un arc et permet de couvrir un passage ou une salle.

- [Roman architecture](https://www.britannica.com/art/Roman-architecture)
- [Roman Engineering](https://www.metmuseum.org/essays/roman-engineering)
- [Roman concrete and engineering](https://education.nationalgeographic.org/resource/roman-architecture/)

## 4. art-conceptuel-idee-oeuvre-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel courant artistique place l’idée ou le projet au centre de l’œuvre ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Art conceptuel"]}`.

V2 : Quel artiste a présenté l’urinoir intitulé Fontaine en 1917, devenu célèbre dans l’histoire de l’art ?

Solution V2 : `{"accepted_answers":["Marcel Duchamp","Duchamp"],"answer_kind":"term"}`.

Justification existante : Marcel Duchamp. Avec ses « ready-made », il a profondément changé la façon de penser ce qui peut être une œuvre d’art.

- [Conceptual art](https://www.moma.org/collection/terms/conceptual-art)
- [Conceptual Art - Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/entries/conceptual-art/)

Contrôle ciblé : Duchamp soumet l’urinoir Fontaine sous un pseudonyme en avril 1917. [Source](https://www.sfmoma.org/artwork/98.291). Méthode : Primary indexed text.

## 5. chanson-de-geste-roland-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel empereur Roland sert-il dans La Chanson de Roland ?

Solution V1 : `{"answer_kind":"name","accepted_answers":["Charlemagne"]}`.

V2 : Comment appelle-t-on le genre de poème médiéval auquel appartient La Chanson de Roland ?

Solution V2 : `{"accepted_answers":["chanson de geste","une chanson de geste","les chansons de geste"],"answer_kind":"term"}`.

Justification existante : Une chanson de geste : un long poème qui raconte des exploits héroïques.

- [The Song of Roland](https://www.britannica.com/topic/The-Song-of-Roland)
- [La Chanson de Roland - Notice et resume](https://catalogue.bnf.fr/ark:/12148/cb45868686x)

## 6. clair-obscur-peinture-baroque-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment s’appelle la technique qui donne du volume aux formes en jouant sur la lumière et l’ombre ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Clair-obscur"]}`.

V2 : Quel peintre italien du Baroque est célèbre pour ses scènes dramatiquement éclairées ?

Solution V2 : `{"accepted_answers":["Caravage","Le Caravage","Caravaggio","Michelangelo Merisi","Michelangelo Merisi da Caravaggio"],"answer_kind":"name"}`.

Justification existante : Le Caravage. Ses personnages surgissent souvent de l’obscurité sous une lumière très contrastée.

- [Baroque art and architecture](https://www.metmuseum.org/essays/baroque-art-and-architecture)
- [Caravaggio](https://www.nationalgallery.org.uk/artists/michelangelo-merisi-da-caravaggio)
- [Chiaroscuro](https://www.tate.org.uk/art/art-terms/c/chiaroscuro)

Contrôle ciblé : Caravage emploie des contrastes de lumière et d’ombre pour renforcer le drame. [Source](https://www.nationalgallery.org.uk/paintings/michelangelo-merisi-da-caravaggio-the-supper-at-emmaus). Méthode : Primary indexed text.

## 7. composantes-opera-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : À l’opéra, comment s’appelle le chant proche de la parole qui fait souvent avancer l’action ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Récitatif"]}`.

V2 : À l’opéra, comment appelle-t-on le morceau où un personnage chante généralement seul pour exprimer une émotion ?

Solution V2 : `{"accepted_answers":["air","un air","aria","une aria","air d’opéra"],"answer_kind":"term"}`.

Justification existante : Un air, ou une aria. À la différence du récitatif, il met souvent l’expression musicale au premier plan.

- [The Language of Opera](https://www.operaphila.org/your-visit/opera-101/the-language-of-opera/)
- [Opera](https://www.britannica.com/art/opera-music)
- [10 Essential Musical Terms - Recitative](https://www.metopera.org/discover/education/educator-guides/agrippina/10-essential-musical-terms/)

## 8. grande-mosquee-djenne-architecture-terre-short

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : De quel matériau sont faites les briques de la Grande Mosquée de Djenné ?

Solution V1 : `{"accepted_answers":["terre","architecture de terre","briques de terre"]}`.

V2 : Dans quel pays d’Afrique de l’Ouest se trouve la Grande Mosquée de Djenné ?

Solution V2 : `{"accepted_answers":["Mali","le Mali","au Mali"]}`.

Justification existante : Au Mali. Cette mosquée est l’un des exemples les plus connus d’architecture monumentale en terre.

- [Old Towns of Djenné (Mali)](https://whc.unesco.org/en/urban-heritage-atlas/djenne/)

## 9. impressionnisme-mouvement-short

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel mouvement pictural du XIXe siècle est notamment associé à Monet, Renoir, Morisot et Pissarro ?

Solution V1 : `{"accepted_answers":["impressionnisme","l'impressionnisme","l impressionnisme"]}`.

V2 : Quel peintre a réalisé Impression, soleil levant, tableau qui a donné son nom à l’impressionnisme ?

Solution V2 : `{"accepted_answers":["Claude Monet","Monet"]}`.

Justification existante : Claude Monet. Le titre de cette toile a inspiré le nom du mouvement.

- [L'impressionnisme : caractéristiques, artistes](https://histoiredesarts.culture.gouv.fr/Mouvements-artistiques/L-impressionnisme)

Contrôle ciblé : Impression, soleil levant est une œuvre de Claude Monet liée au nom du mouvement. [Source](https://histoiredesarts.culture.gouv.fr/Mouvements-artistiques/L-impressionnisme). Méthode : Primary indexed text.

## 10. mahabharata-epopee-indienne-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment s’appelle le dialogue entre Arjuna et Krishna intégré au Mahabharata ?

Solution V1 : `{"answer_kind":"name","accepted_answers":["Bhagavad-Gita"]}`.

V2 : À quel pays et à quelle tradition culturelle est associée l’épopée du Mahabharata ?

Solution V2 : `{"accepted_answers":["Inde","l’Inde","en Inde","la tradition indienne","culture indienne"],"answer_kind":"name"}`.

Justification existante : À l’Inde. Ce récit ancien occupe une place majeure dans la culture et les traditions de l’Asie du Sud.

- [Mahabharata](https://www.britannica.com/topic/Mahabharata)
- [The Mahabharata](https://www.worldhistory.org/Mahabharata/)
- [The Bhagavad Gita](https://www.oxfordreference.com/)

## 11. ordres-architecturaux-grecs-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel ordre architectural grec possède un chapiteau à volutes ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Ionique"]}`.

V2 : Comment appelle-t-on l’ordre architectural grec au chapiteau généralement le plus sobre ?

Solution V2 : `{"accepted_answers":["dorique","ordre dorique","l’ordre dorique","le dorique"],"answer_kind":"term"}`.

Justification existante : L’ordre dorique. Il est plus simple dans sa décoration que les ordres ionique et corinthien.

- [Greek architectural orders](https://smarthistory.org/greek-architectural-orders/)
- [Greek Art: From Prehistoric to Classical — Greek Orders of Architecture](https://resources.metmuseum.org/resources/metpublications/pdf/Greek_Art_From_Prehistoric_to_Classical.pdf)
- [Ancient Greek architecture, an introduction](https://smarthistory.org/introduction-to-greek-architecture/)

## 12. periodes-musique-classique-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Les dates qui séparent les périodes de la musique classique occidentale sont-elles strictes ou conventionnelles ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Conventionnelles"]}`.

V2 : Quel compositeur autrichien a écrit l’opéra La Flûte enchantée ?

Solution V2 : `{"accepted_answers":["Mozart","Wolfgang Amadeus Mozart","Wolfgang Mozart","W. A. Mozart"],"answer_kind":"term"}`.

Justification existante : Wolfgang Amadeus Mozart. Cet opéra a été créé à Vienne en 1791.

- [Baroque music](https://www.britannica.com/art/Baroque-music)
- [Classical period (music)](https://www.britannica.com/art/Classical-period)
- [Romanticism in music](https://www.metmuseum.org/essays/romanticism-in-music)

Contrôle ciblé : Le Metropolitan Opera identifie Mozart comme compositeur de La Flûte enchantée. [Source](https://www.metopera.org/discover/synopses/the-magic-flute/). Méthode : Primary indexed text.

## 13. racines-blues-histoire-musicale-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Dans quel pays le blues s’est-il développé au sein de communautés afro-américaines du Sud ?

Solution V1 : `{"answer_kind":"name","accepted_answers":["États-Unis"]}`.

V2 : Quel genre musical né notamment à La Nouvelle-Orléans a été fortement nourri par le blues ?

Solution V2 : `{"accepted_answers":["jazz","le jazz"],"answer_kind":"name"}`.

Justification existante : Le jazz. Il partage certaines racines et pratiques musicales avec le blues, même s’il a aussi d’autres influences.

- [The Blues](https://nmaahc.si.edu/explore/stories/blues)
- [Blues](https://www.britannica.com/art/blues-music)
- [The Blues: A Very Short Introduction](https://global.oup.com/academic/product/the-blues-a-very-short-introduction-9780199730255)

## 14. surrealisme-inconscient-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel mouvement artistique explore notamment les rêves et l’automatisme ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Surréalisme"]}`.

V2 : Quel procédé surréaliste consiste à écrire ou dessiner spontanément, sans plan préparé ?

Solution V2 : `{"accepted_answers":["automatisme","l’automatisme","écriture automatique","l’écriture automatique","dessin automatique"],"answer_kind":"term"}`.

Justification existante : L’automatisme, notamment l’écriture automatique, qui cherche à laisser surgir les associations d’idées.

- [Surrealism](https://www.moma.org/collection/terms/surrealism)
- [Surrealist Strategies](https://www.moma.org/collection/terms/surrealism/surrealist-strategies)
- [Surrealism and Dreams](https://www.moma.org/collection/terms/surrealism/surrealism-and-dreams)

## 15. theatre-nogaku-noh-kyogen-short

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel nom désigne la forme comique et dialoguée associée au Nô dans le nôgaku ?

Solution V1 : `{"accepted_answers":["Kyôgen"]}`.

V2 : Dans quel pays sont nés les arts du Nô et du Kyôgen ?

Solution V2 : `{"accepted_answers":["Japon","le Japon","au Japon"]}`.

Justification existante : Au Japon. Ces traditions théâtrales y sont transmises depuis plusieurs siècles.

- [Nôgaku theatre](https://ich.unesco.org/en/RL/nogaku-00012)

## 16. toy-story-animation-ordinateur

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel type d'animation a été utilisé pour réaliser entièrement Toy Story ?

Solution V1 : `{"accepted_answers":["animation par ordinateur","animation informatique","animation 3D","animation par ordinateur 3D"]}`.

V2 : Quel studio d’animation américain a réalisé Toy Story ?

Solution V2 : `{"accepted_answers":["Pixar","studio Pixar","les studios Pixar"]}`.

Justification existante : Pixar. Le studio a produit ce film avant de devenir l’un des grands noms du cinéma d’animation.

- [Pixar — Our story](https://www.pixar.com/our-story)

Contrôle ciblé : Pixar présente Toy Story comme son long métrage de 1995 réalisé en animation informatique. [Source](https://www.pixar.com/our-story). Méthode : Primary indexed text.

## 17. unesco-protection-patrimoine-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : En quelle année la Convention du patrimoine mondial est-elle adoptée ?

Solution V1 : `{"answer_kind":"date","accepted_answers":["1972"]}`.

V2 : Quelle organisation internationale tient la Liste du patrimoine mondial ?

Solution V2 : `{"accepted_answers":["UNESCO","unesco","l'unesco","Organisation des Nations unies pour l’éducation, la science et la culture","l’UNESCO","Organisation des Nations unies pour l’éducation la science et la culture"],"answer_kind":"name"}`.

Justification existante : L’UNESCO, une organisation des Nations unies pour l’éducation, la science et la culture.

- [Convention concernant la protection du patrimoine mondial, culturel et naturel](https://whc.unesco.org/fr/conventiontexte/)

Métadonnée corrigée avec accord explicite de l’utilisateur le 13 octobre : `answer_kind: date` → `name`, sans changement des variantes. Cet accord porte uniquement sur cette métadonnée.

## 18. wayang-theatre-ombres-indonesie-short

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel ensemble musical accompagne traditionnellement le théâtre wayang ?

Solution V1 : `{"accepted_answers":["gamelan"]}`.

V2 : Dans quel pays d’Asie le théâtre de marionnettes wayang est-il particulièrement traditionnel ?

Solution V2 : `{"accepted_answers":["Indonésie","l’Indonésie","en Indonésie"]}`.

Justification existante : En Indonésie, notamment sur les îles de Java et de Bali.

- [Wayang puppet theatre](https://ich.unesco.org/en/RL/wayang-puppet-theatre-00063)

## 19. actions-obligations-differences-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on un titre financier qui donne une part de propriété dans une entreprise ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Action"]}`.

V2 : Quel titre financier correspond à un prêt consenti à une entreprise ou à un État ?

Solution V2 : `{"accepted_answers":["obligation","une obligation","titre obligataire","un titre obligataire"],"answer_kind":"term"}`.

Justification existante : C’est une obligation. Contrairement à une action, elle ne donne pas de part de propriété dans l’émetteur.

- [Stocks and bonds](https://www.investor.gov/introduction-investing/investing-basics/investment-products/stocks)
- [Obligations](https://www.amf-france.org/fr/espace-epargnants)
- [Bonds](https://www.finra.org/investors/investing/investment-products/bonds)

## 20. avantage-comparatif-specialisation-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Pour produire un tissu, A renonce à 2 unités de blé et B à 4. Quel pays a l’avantage comparatif ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Pays A","A"]}`.

V2 : Comment appelle-t-on l’avantage d’un pays qui produit un bien en renonçant à moins d’autres biens que son partenaire ?

Solution V2 : `{"accepted_answers":["avantage comparatif","un avantage comparatif","l’avantage comparatif"],"answer_kind":"term"}`.

Justification existante : C’est l’avantage comparatif : on compare les coûts relatifs, plutôt que la seule quantité produite.

- [World Trade Report 2008 — comparative advantage and opportunity cost](https://www.wto.org/english/res_e/booksp_e/anrep_e/world_trade_report08_e.pdf)

## 21. chomage-structurel-conjoncturel-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on le chômage principalement lié aux variations de l’activité économique ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Chômage conjoncturel"]}`.

V2 : Des emplois existent, mais les compétences recherchées ne correspondent pas à celles des candidats. Quel type de chômage cela peut-il alimenter ?

Solution V2 : `{"accepted_answers":["chômage structurel","le chômage structurel","structurel"],"answer_kind":"term"}`.

Justification existante : Cela peut relever du chômage structurel, lié à des difficultés durables d’adaptation entre emplois et compétences.

- [21.3 What Causes Changes in Unemployment over the Short Run](https://openstax.org/books/principles-economics-3e/pages/21-3-what-causes-changes-in-unemployment-over-the-short-run)

## 22. cout-opportunite-meilleure-alternative-short

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Dans le calcul du coût d’opportunité, quelle alternative faut-il considérer ?

Solution V1 : `{"accepted_answers":["la meilleure alternative abandonnée","la meilleure option abandonnée"]}`.

V2 : Comment appelle-t-on la valeur de la meilleure option à laquelle on renonce en faisant un choix ?

Solution V2 : `{"accepted_answers":["coût d’opportunité","le coût d’opportunité","cout d opportunite","coût d'opportunité"]}`.

Justification existante : C’est le coût d’opportunité : choisir une possibilité revient aussi à abandonner la meilleure autre possibilité.

- [2.1 How Individuals Make Choices Based on Their Budget Constraint](https://openstax.org/books/principles-microeconomics-2e/pages/2-1-how-individuals-make-choices-based-on-their-budget-constraint)

## 23. croissance-extensive-intensive-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on la croissance fondée sur une utilisation plus efficace du travail et du capital ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Croissance intensive"]}`.

V2 : Comment appelle-t-on une croissance obtenue surtout en utilisant davantage de travailleurs et de machines ?

Solution V2 : `{"accepted_answers":["croissance extensive","la croissance extensive","extensive"],"answer_kind":"term"}`.

Justification existante : C’est la croissance extensive, à la différence de la croissance intensive fondée sur une meilleure efficacité.

- [20.2 Labor Productivity and Economic Growth](https://openstax.org/books/principles-economics-3e/pages/20-2-labor-productivity-and-economic-growth)

## 24. cycle-economique-recession-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel nom donne-t-on à la phase d’augmentation de l’activité dans un cycle économique ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Expansion"]}`.

V2 : Comment appelle-t-on une période où l’activité économique recule de manière marquée ?

Solution V2 : `{"accepted_answers":["récession","une récession","phase de récession"],"answer_kind":"term"}`.

Justification existante : Une récession. Elle peut s’accompagner d’une baisse de la production, de l’emploi ou de l’investissement.

- [Recession: When Bad Times Prevail](https://www.imf.org/en/Publications/fandd/issues/Series/Back-to-Basics/recession)

## 25. deficit-public-dette-publique-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : La dette publique représente-t-elle un stock ou un flux ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Stock"]}`.

V2 : Comment appelle-t-on l’ensemble des sommes empruntées par les administrations publiques et qui restent à rembourser ?

Solution V2 : `{"accepted_answers":["dette publique","la dette publique","endettement public"],"answer_kind":"term"}`.

Justification existante : C’est la dette publique : contrairement au déficit annuel, elle correspond à un encours accumulé.

- [Dette et déficit publics au sens de Maastricht](https://www.insee.fr/fr/statistiques/8988843)

## 26. externalite-effet-hors-marche-short

Classification : `EQUIVALENT_VARIANT_WITH_REFRAMING`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Dans le prix de marché, quel type d’effet sur les tiers n’est pas pris en compte dans une externalité ?

Solution V1 : `{"accepted_answers":["effet externe","les effets externes"]}`.

V2 : Comment appelle-t-on en économie un effet d’une activité sur d’autres personnes, sans qu’il soit pris en compte dans le prix ?

Solution V2 : `{"accepted_answers":["externalité","une externalité","effet externe","un effet externe"]}`.

Justification existante : C’est une externalité : elle peut être positive ou négative pour des personnes extérieures à l’échange.

- [Externalities: OECD Handbook on Measuring the Space Economy, 2nd Edition](https://www.oecd.org/en/publications/oecd-handbook-on-measuring-the-space-economy-2nd-edition_8bfef437-en/full-report/component-10.html)

Point à résoudre : Le terme « effet externe » reste accepté en V2, mais le pluriel historique « les effets externes » ne l’est plus. Cas de reformulation équivalente avec une variation des réponses admises, à examiner humainement.

## 27. impots-directs-indirects-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : À quelle catégorie d’impôts appartient la TVA ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Impôt indirect"]}`.

V2 : Dans la distinction entre impôts directs et indirects, comment classe-t-on l’impôt sur le revenu ?

Solution V2 : `{"accepted_answers":["impôt direct","un impôt direct","impots directs","les impôts directs"],"answer_kind":"term"}`.

Justification existante : C’est un impôt direct, calculé sur les revenus du contribuable.

- [Les impôts : directs et indirects](https://www.impots.gouv.fr/www2/minisite/kezako/document/depliant_kesako.pdf)

## 28. inflation-mesure-pouvoir-achat-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel nom donne-t-on à une hausse générale et durable des prix ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Inflation"]}`.

V2 : Si les prix montent mais pas votre revenu, qu’est-ce qui diminue : votre capacité à acheter des biens, autrement dit votre… ?

Solution V2 : `{"accepted_answers":["pouvoir d’achat","le pouvoir d’achat","pouvoir d achat","capacité d’achat"],"answer_kind":"term"}`.

Justification existante : Votre pouvoir d’achat : avec la même somme, vous pouvez acheter moins de biens et de services.

- [Définition : inflation](https://www.insee.fr/fr/metadonnees/definition/c1473)

## 29. mecanismes-panique-bancaire-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel phénomène se produit quand de nombreux clients cherchent à retirer leur argent d’une banque en même temps ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Panique bancaire"]}`.

V2 : Dans beaucoup de pays, quel dispositif protège les dépôts des clients jusqu’à un certain montant si leur banque fait faillite ?

Solution V2 : `{"accepted_answers":["garantie des dépôts","la garantie des dépôts","assurance des dépôts","garantie bancaire des dépôts"],"answer_kind":"term"}`.

Justification existante : C’est la garantie des dépôts : elle vise à protéger les épargnants dans les limites prévues par la réglementation.

- [Bank runs](https://www.federalreservehistory.org/essays/bank-panic-of-1930-31)
- [Deposit guarantee schemes](https://finance.ec.europa.eu/banking/banking-regulation/deposit-guarantee-schemes_en)
- [Financial stability](https://www.banque-france.fr/fr/stabilite-financiere)

## 30. monnaie-trois-fonctions-short

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quelle fonction de la monnaie utilise-t-on quand on la conserve pour plus tard ?

Solution V1 : `{"accepted_answers":["réserve de valeur","la réserve de valeur"]}`.

V2 : Vous mettez une partie de votre argent de côté pour un futur achat. Comment appelle-t-on cette pratique ?

Solution V2 : `{"accepted_answers":["épargne","l’épargne","epargne","épargner","mettre de côté","mettre de l’argent de côté"]}`.

Justification existante : C’est l’épargne : vous gardez de l’argent pour plus tard. Dans ce cas, la monnaie joue son rôle de réserve de valeur.

- [What is money?](https://www.ecb.europa.eu/ecb-and-you/explainers/tell-me-more/html/what_is_money.en.html)

## 31. offre-demande-travail-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Qui représente l’offre de travail : les travailleurs ou les employeurs ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Travailleurs"]}`.

V2 : Sur le marché du travail, comment appelle-t-on les organisations qui cherchent à embaucher ?

Solution V2 : `{"accepted_answers":["employeurs","les employeurs","entreprises","les entreprises","recruteurs","les recruteurs"],"answer_kind":"term"}`.

Justification existante : Ce sont les employeurs : entreprises, associations ou administrations qui recrutent des salariés.

- [14.1 The Theory of Labor Markets](https://openstax.org/books/principles-economics-3e/pages/14-1-the-theory-of-labor-markets)

## 32. pret-taux-fixe-fonctionnement-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on un taux de prêt qui ne change pas pendant la période convenue ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Taux fixe"]}`.

V2 : Comment appelle-t-on la somme versée chaque mois pour rembourser un prêt ?

Solution V2 : `{"accepted_answers":["mensualité","une mensualité","la mensualité","échéance mensuelle","une échéance mensuelle"],"answer_kind":"term"}`.

Justification existante : C’est une mensualité. Elle comprend généralement une part de capital et des intérêts dans un prêt amortissable.

- [Prêt d'accession sociale — taux fixe ou variable](https://www.service-public.fr/particuliers/vosdroits/F22158)

## 33. progres-technique-productivite-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on l’indicateur qui rapporte la production aux facteurs utilisés ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Productivité"]}`.

V2 : Comment appelle-t-on l’arrivée d’une nouvelle méthode ou d’une nouvelle technologie qui améliore la production ?

Solution V2 : `{"accepted_answers":["innovation","une innovation","innovation technique","innovation technologique","progrès technique","le progrès technique"],"answer_kind":"term"}`.

Justification existante : C’est une innovation. Une nouvelle machine, un procédé ou une meilleure organisation peuvent transformer la production.

- [Productivity and growth](https://www.oecd.org/en/topics/productivity.html)
- [The Solow Growth Model](https://www.econlowdown.org/)
- [Economic growth](https://ourworldindata.org/economic-growth)

## 34. risque-diversification-portefeuille-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on la répartition des investissements entre plusieurs actifs pour limiter la dépendance à un seul ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Diversification"]}`.

V2 : Comment appelle-t-on le risque de pertes qui touche les investissements lorsque l’ensemble des marchés baisse ?

Solution V2 : `{"accepted_answers":["risque de marché","le risque de marché","risque systématique","le risque systématique"],"answer_kind":"term"}`.

Justification existante : C’est le risque de marché : diversifier les placements peut réduire certains risques, mais pas supprimer celui-ci.

- [Diversification](https://www.investor.gov/introduction-investing/investing-basics/investment-products/mutual-funds-and-exchange-traded-funds)
- [Portfolio diversification](https://www.finra.org/investors/investing/investing-basics/diversification)
- [Portfolio Selection](https://doi.org/10.1111/j.1540-6261.1952.tb01525.x)

## 35. salaire-brut-net-cout-travail-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on le salaire avant déduction des cotisations salariales ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Salaire brut"]}`.

V2 : Comment appelle-t-on la dépense totale d’un employeur qui comprend le salaire et les cotisations patronales ?

Solution V2 : `{"accepted_answers":["coût du travail","le coût du travail","coût employeur","coût total employeur","coût total du travail"],"answer_kind":"term"}`.

Justification existante : C’est le coût du travail : pour l’employeur, il dépasse généralement le salaire brut seul.

- [Le coût du travail](https://www.insee.fr/fr/metadonnees/definition/c1357)
- [Comprendre sa fiche de paie](https://www.service-public.fr/particuliers/vosdroits/F2308)
- [Labour costs](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Labour_costs)

## 36. agriculture-intensive-agroecologie-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : L’agroécologie s’appuie sur les principes de l’écologie pour les appliquer à l’agriculture.

Solution V1 : `{"value":true}`.

V2 : L’agroécologie ne concerne que les plantes cultivées et ne s’intéresse pas aux conditions sociales.

Solution V2 : `{"value":false}`.

Justification existante : Faux. Elle prend aussi en compte les agriculteurs, l’alimentation et les relations avec les milieux naturels.

- [Qu'est-ce que l'agroécologie ?](https://www.fao.org/agroecology/overview/what-is-agroecology/fr)

Contrôle ciblé : L’agroécologie intègre dimensions écologiques et sociales et préservation de la biodiversité. [Source](https://www.fao.org/agroecology/overview/what-is-agroecology/fr). Méthode : Primary page opened and relevant passages read.

## 37. agriculture-intensive-agroecologie-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on l’approche qui applique les principes de l’écologie à l’agriculture ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Agroécologie"]}`.

V2 : Comment appelle-t-on la diversité des êtres vivants que l’agroécologie cherche notamment à préserver ?

Solution V2 : `{"accepted_answers":["biodiversité","la biodiversité","diversité biologique","la diversité biologique"],"answer_kind":"term"}`.

Justification existante : La biodiversité. Elle comprend les plantes, les animaux, les champignons et les micro-organismes.

- [Qu'est-ce que l'agroécologie ?](https://www.fao.org/agroecology/overview/what-is-agroecology/fr)

Contrôle ciblé : L’agroécologie intègre dimensions écologiques et sociales et préservation de la biodiversité. [Source](https://www.fao.org/agroecology/overview/what-is-agroecology/fr). Méthode : Primary page opened and relevant passages read.

## 38. bassin-versant-exutoire-commun-short

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on le territoire dont les eaux de ruissellement rejoignent le même point de sortie ?

Solution V1 : `{"accepted_answers":["bassin versant","un bassin versant","le bassin versant","bassin de drainage","un bassin de drainage","bassin hydrographique","un bassin hydrographique"]}`.

V2 : Comment appelle-t-on la ligne de relief qui sépare deux bassins versants ?

Solution V2 : `{"accepted_answers":["ligne de partage des eaux","la ligne de partage des eaux","partage des eaux","ligne de crête","une ligne de crête"]}`.

Justification existante : La ligne de partage des eaux. La pluie qui tombe de chaque côté peut rejoindre des cours d’eau différents.

- [drainage basins — USGS Thesaurus](https://apps.usgs.gov/thesaurus/term-simple.php?code=331&thcode=3)

## 39. climat-meteo-difference-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : La météo décrit l’état de l’atmosphère à court terme.

Solution V1 : `{"value":true}`.

V2 : Une seule journée froide suffit à prouver que la Terre ne se réchauffe pas sur plusieurs décennies.

Solution V2 : `{"value":false}`.

Justification existante : Faux. La météo d’un jour ne permet pas de conclure sur l’évolution du climat à long terme.

- [Climate](https://wmo.int/topics/climate)
- [What is climate change?](https://science.nasa.gov/climate-change/what-is-climate-change/)
- [Climate normals](https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals)

Contrôle ciblé : Le changement climatique concerne l’évolution durable des moyennes météorologiques ; une journée ne permet pas de conclure sur des décennies. [Source](https://science.nasa.gov/climate-change/what-is-climate-change/). Méthode : Primary page opened; application to the assertion is an inference.

## 40. climat-meteo-difference-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on l’état de l’atmosphère à court terme, par opposition au climat ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Météo"]}`.

V2 : Sur combien d’années calcule-t-on généralement les normales climatiques utilisées par les météorologues ?

Solution V2 : `{"accepted_answers":["30","30 ans","trente","trente ans","30 années"],"answer_kind":"term"}`.

Justification existante : Sur 30 ans. Cette durée permet de comparer des tendances plutôt que des événements isolés.

- [Climate](https://wmo.int/topics/climate)
- [What is climate change?](https://science.nasa.gov/climate-change/what-is-climate-change/)
- [Climate normals](https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals)

## 41. conteneurisation-commerce-mondial-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Un conteneur facilite le passage des marchandises d’un mode de transport à un autre.

Solution V1 : `{"value":true}`.

V2 : Pour passer d’un navire à un camion, il faut toujours ouvrir un conteneur et vider sa marchandise.

Solution V2 : `{"value":false}`.

Justification existante : Faux. Un conteneur peut rester fermé pendant les transferts, sauf contrôle ou nécessité particulière.

- [How Container Shipping Works](https://www.worldshipping.org/how-container-shipping-works)

Contrôle ciblé : Le conteneur débarqué peut être chargé sur un camion ou transporté par train ; il n’a pas besoin d’être vidé systématiquement. [Source](https://www.worldshipping.org/how-container-shipping-works). Méthode : Primary page opened and transfer description read.

## 42. conteneurisation-commerce-mondial-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on l’usage d’unités de chargement standard pour transférer les marchandises entre navire, train et camion ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Conteneurisation"]}`.

V2 : Comment appelle-t-on le transport de marchandises passant du bateau au train ou au camion dans le même conteneur ?

Solution V2 : `{"accepted_answers":["transport intermodal","le transport intermodal","intermodalité","l’intermodalité"],"answer_kind":"term"}`.

Justification existante : Le transport intermodal. Le conteneur change de véhicule, mais les produits restent à l’intérieur.

- [How Container Shipping Works](https://www.worldshipping.org/how-container-shipping-works)

Contrôle ciblé : Le conteneur débarqué peut être chargé sur un camion ou transporté par train ; il n’a pas besoin d’être vidé systématiquement. [Source](https://www.worldshipping.org/how-container-shipping-works). Méthode : Primary page opened and transfer description read.

## 43. courants-marins-thermohaline-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel nom porte un grand système de courants océaniques tournants ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Gyre","Gyre océanique","Un gyre"]}`.

V2 : Quel phénomène atmosphérique met directement en mouvement de nombreux courants marins de surface ?

Solution V2 : `{"accepted_answers":["vent","le vent","vents","les vents"],"answer_kind":"term"}`.

Justification existante : Le vent. Il pousse les eaux superficielles et contribue à l’organisation des grands courants.

- [What is a gyre?](https://oceanservice.noaa.gov/facts/gyre.html)

## 44. desertification-causes-consequences-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : La désertification touche les terres des zones sèches.

Solution V1 : `{"value":true}`.

V2 : La désertification se résume à l’avancée naturelle des dunes sur les terres cultivées.

Solution V2 : `{"value":false}`.

Justification existante : Faux. Elle peut aussi toucher les sols et la végétation sans progression visible d’un désert de sable.

- [UNCCD FAQ: desertification](https://www.unccd.int/unccd-faq)

Contrôle ciblé : Dégradation des terres arides, semi-arides et subhumides sèches, distincte d’une simple expansion naturelle des déserts. [Source](https://www.unccd.int/unccd-faq). Méthode : Primary page opened and definition read.

## 45. desertification-causes-consequences-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel nom désigne la dégradation des terres dans les zones arides, semi-arides et subhumides sèches ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Désertification"]}`.

V2 : Dans quels milieux climatiques la désertification peut-elle se produire ?

Solution V2 : `{"accepted_answers":["zones sèches","les zones sèches","régions sèches","les régions sèches","zones arides","régions arides","zones semi-arides","zones arides et semi-arides"],"answer_kind":"term"}`.

Justification existante : Dans les régions sèches, notamment arides et semi-arides.

- [UNCCD FAQ: desertification](https://www.unccd.int/unccd-faq)

Contrôle ciblé : Dégradation des terres arides, semi-arides et subhumides sèches, distincte d’une simple expansion naturelle des déserts. [Source](https://www.unccd.int/unccd-faq). Méthode : Primary page opened and definition read.

## 46. energie-renouvelable-mix-energetique-qcm

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on la répartition des sources d’énergie utilisées par un territoire ?

Solution V1 : `{"correct_option_id":"b"}`.

V2 : Parmi les sources d’énergie suivantes, laquelle se renouvelle naturellement grâce au vent ?

Solution V2 : `{"correct_option_id":"c"}`.

Options V1 : `{"options":[{"id":"a","label":"Bilan migratoire"},{"id":"b","label":"Mix énergétique"},{"id":"c","label":"Solde commercial"},{"id":"d","label":"Densité urbaine"}]}`.
Options V2 : `{"options":[{"id":"a","label":"Le charbon"},{"id":"b","label":"Le pétrole"},{"id":"c","label":"L’énergie éolienne"},{"id":"d","label":"Le gaz naturel"}]}`.

Justification existante : L’énergie éolienne. Elle utilise le mouvement de l’air pour produire de l’électricité.

- [Chiffres clés de l'énergie, édition 2026](https://www.statistiques.developpement-durable.gouv.fr/chiffres-cles-de-lenergie-edition-2026?rubrique=18)
- [L’énergie en France et dans le monde : deux bouquets bien différents](https://www.notre-environnement.gouv.fr/actualites/breves/article/l-energie-en-france-et-dans-le-monde-deux-bouquets-bien-differents)

Contrôle ciblé : Le mix concerne l’ensemble des sources d’énergie, comprenant notamment l’éolien renouvelable, et dépasse la seule production d’électricité. [Source](https://www.notre-environnement.gouv.fr/actualites/breves/article/l-energie-en-france-et-dans-le-monde-deux-bouquets-bien-differents). Méthode : Primary page opened and definition read.

## 47. energie-renouvelable-mix-energetique-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Le mix énergétique décrit la répartition des sources utilisées pour répondre aux besoins énergétiques d’un territoire.

Solution V1 : `{"value":true}`.

V2 : Le mix énergétique d’un pays se limite à l’électricité qu’il produit.

Solution V2 : `{"value":false}`.

Justification existante : Faux. Il prend aussi en compte les énergies utilisées pour le chauffage, les transports et l’industrie.

- [Chiffres clés de l'énergie, édition 2026](https://www.statistiques.developpement-durable.gouv.fr/chiffres-cles-de-lenergie-edition-2026?rubrique=18)
- [L’énergie en France et dans le monde : deux bouquets bien différents](https://www.notre-environnement.gouv.fr/actualites/breves/article/l-energie-en-france-et-dans-le-monde-deux-bouquets-bien-differents)

Contrôle ciblé : Le mix concerne l’ensemble des sources d’énergie, comprenant notamment l’éolien renouvelable, et dépasse la seule production d’électricité. [Source](https://www.notre-environnement.gouv.fr/actualites/breves/article/l-energie-en-france-et-dans-le-monde-deux-bouquets-bien-differents). Méthode : Primary page opened and definition read.

## 48. fleuves-transfrontaliers-enjeux-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Les aménagements en amont peuvent modifier la quantité et la qualité de l’eau en aval.

Solution V1 : `{"value":true}`.

V2 : Un pays situé à la source d’un fleuve peut toujours l’utiliser sans tenir compte des pays en aval.

Solution V2 : `{"value":false}`.

Justification existante : Faux. La coopération internationale prévoit notamment de prévenir les dommages importants aux autres États.

- [Convention on International Watercourses](https://legal.un.org/ilc/texts/instruments/english/conventions/8_3_1997.pdf)
- [Transboundary waters](https://unece.org/environment-policy/water)
- [Transboundary waters](https://www.unwater.org/water-facts/transboundary-waters)

## 49. forets-deforestation-fragmentation-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : La fragmentation divise les habitats forestiers en parcelles isolées.

Solution V1 : `{"value":true}`.

V2 : Une forêt fragmentée a forcément perdu la totalité de ses arbres.

Solution V2 : `{"value":false}`.

Justification existante : Faux. Des morceaux de forêt subsistent, mais ils sont séparés les uns des autres.

- [Manual on deforestation, degradation and fragmentation](https://www.fao.org/4/ap163e/ap163e.pdf)

## 50. forets-deforestation-fragmentation-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on la division d’une forêt en parcelles isolées ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Fragmentation"]}`.

V2 : Comment appelle-t-on la disparition durable d’une forêt remplacée par des cultures ou des bâtiments ?

Solution V2 : `{"accepted_answers":["déforestation","la déforestation"],"answer_kind":"term"}`.

Justification existante : La déforestation. Elle ne doit pas être confondue avec la fragmentation, où des parcelles forestières restent présentes.

- [Manual on deforestation, degradation and fragmentation](https://www.fao.org/4/ap163e/ap163e.pdf)

## 51. frontieres-etats-trace-fonctions-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel nom donne-t-on à la limite entre des territoires soumis à des autorités politiques différentes ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Frontière"]}`.

V2 : Quel document de voyage permet souvent de prouver son identité lorsqu’on franchit une frontière internationale ?

Solution V2 : `{"accepted_answers":["passeport","un passeport","le passeport"],"answer_kind":"term"}`.

Justification existante : Un passeport. Les exigences varient selon les pays et les accords de circulation.

- [Tracés et bornages des frontières](https://geoconfluences.ens-lyon.fr/glossaire/traces-et-bornages-des-frontieres/%40%40openPDF?id=traces-et-bornages-des-frontieres&uid=f777016bf38dee1d779448e41e61363b)

## 52. inegalites-territoriales-acces-services-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel adjectif désigne les inégalités d’accès aux services liées au lieu de vie ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Territoriales"]}`.

V2 : Comment appelle-t-on couramment une zone où il est particulièrement difficile de trouver un médecin ?

Solution V2 : `{"accepted_answers":["désert médical","un désert médical","desert medical","zone sous-dotée en médecins","zone sous dotée en médecins"],"answer_kind":"term"}`.

Justification existante : Un désert médical. L’expression désigne les territoires insuffisamment pourvus en professionnels de santé.

- [Geographic disparities and essential services — Employment Outlook 2026](https://www.oecd.org/en/publications/oecd-employment-outlook-2026_7e710f54-en/full-report/workers-households-regions-geographic-disparities-in-labour-market-outcomes-and-the-distribution-of-income_1e6f0949.html)

## 53. latitude-longitude-coordonnees-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : La latitude est mesurée depuis l’équateur.

Solution V1 : `{"value":true}`.

V2 : Le méridien de Greenwich correspond à zéro degré de latitude.

Solution V2 : `{"value":false}`.

Justification existante : Faux. Il correspond à zéro degré de longitude ; la latitude zéro est celle de l’équateur.

- [Prime Meridian](https://education.nationalgeographic.org/resource/prime-meridian/)

## 54. latitude-longitude-coordonnees-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment s’appelle la coordonnée qui situe un point au nord ou au sud de l’équateur ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Latitude"]}`.

V2 : Quel méridien sert de référence internationale pour mesurer la longitude ?

Solution V2 : `{"accepted_answers":["Greenwich","méridien de Greenwich","le méridien de Greenwich","prime méridien"],"answer_kind":"term"}`.

Justification existante : Le méridien de Greenwich, qui correspond à 0° de longitude.

- [Prime Meridian](https://education.nationalgeographic.org/resource/prime-meridian/)

## 55. projection-mercator-distortions-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : La projection de Mercator conserve les angles localement.

Solution V1 : `{"value":true}`.

V2 : Sur une carte de Mercator, comparer directement la taille dessinée du Groenland et celle de l’Afrique donne une comparaison fiable de leurs superficies.

Solution V2 : `{"value":false}`.

Justification existante : Faux. Les régions proches des pôles sont agrandies davantage. Le Groenland paraît donc disproportionné par rapport à l’Afrique.

- [Mercator — projection properties and distortion](https://pro.arcgis.com/en/pro-app/3.3/help/mapping/properties/mercator.htm)

Contrôle ciblé : Mercator conserve localement les angles ; ses superficies se déforment davantage vers les pôles. [Source](https://pro.arcgis.com/en/pro-app/3.3/help/mapping/properties/mercator.htm). Méthode : Original technical documentation opened and distortion section read.

## 56. projection-mercator-distortions-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment s’appelle la projection qui conserve localement les angles mais agrandit les surfaces près des pôles ?

Solution V1 : `{"answer_kind":"name","accepted_answers":["Mercator"]}`.

V2 : Pour la navigation, Mercator préserve localement une propriété géométrique essentielle. Laquelle : les angles, les distances ou les superficies ?

Solution V2 : `{"accepted_answers":["les angles","angles","la conformité","conformité"],"answer_kind":"name"}`.

Justification existante : Les angles. On dit que cette projection est conforme ; elle ne conserve ni toutes les distances ni les superficies.

- [Mercator — projection properties and distortion](https://pro.arcgis.com/en/pro-app/3.3/help/mapping/properties/mercator.htm)

Contrôle ciblé : Mercator conserve localement les angles ; ses superficies se déforment davantage vers les pôles. [Source](https://pro.arcgis.com/en/pro-app/3.3/help/mapping/properties/mercator.htm). Méthode : Original technical documentation opened and distortion section read.

## 57. risques-naturels-vulnerabilite-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Dans l’analyse du risque, l’aléa est le phénomène potentiellement dangereux.

Solution V1 : `{"value":true}`.

V2 : Deux villes frappées par un séisme comparable subiront forcément les mêmes dégâts.

Solution V2 : `{"value":false}`.

Justification existante : Faux. La population exposée, la solidité des bâtiments et la préparation aux secours peuvent changer fortement les conséquences.

- [Definition: Hazard](https://www.undrr.org/terminology/hazard)
- [Definition: Exposure](https://www.undrr.org/terminology/exposure)
- [Definition: Vulnerability](https://www.undrr.org/terminology/vulnerability)

Contrôle ciblé : La vulnérabilité dépend de facteurs physiques, sociaux, économiques et environnementaux ; un même aléa ne garantit pas les mêmes dégâts. [Source](https://www.undrr.org/terminology/vulnerability). Méthode : Primary definition opened; comparison between cities is an inference.

## 58. risques-naturels-vulnerabilite-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel terme désigne un phénomène potentiellement dangereux, comme un séisme, dans l’analyse du risque ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Aléa"]}`.

V2 : Des maisons sont construites dans une zone inondable. Quel terme désigne leur présence dans la zone menacée, indépendamment de leur solidité ?

Solution V2 : `{"accepted_answers":["exposition","l’exposition"],"answer_kind":"term"}`.

Justification existante : L’exposition. La vulnérabilité décrit, elle, leur propension à subir des dommages.

- [Definition: Hazard](https://www.undrr.org/terminology/hazard)
- [Definition: Exposure](https://www.undrr.org/terminology/exposure)
- [Definition: Vulnerability](https://www.undrr.org/terminology/vulnerability)

Contrôle ciblé : L’exposition est la présence de personnes ou de biens dans des zones soumises à l’aléa. [Source](https://www.undrr.org/terminology/exposure). Méthode : Primary definition opened and read.

## 59. abolition-esclavage-atlantique-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on la révolution de Saint-Domingue qui a combattu l’esclavage ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Révolution haïtienne"]}`.

V2 : Quel pays des Caraïbes est devenu indépendant en 1804 après une révolution contre l’esclavage à Saint-Domingue ?

Solution V2 : `{"accepted_answers":["Haïti","Haiti","la république d’Haïti","République d’Haïti"],"answer_kind":"term"}`.

Justification existante : Haïti devient indépendant en 1804, au terme d’une révolution majeure dans l’histoire de l’abolition.

- [Parc national historique d'Haïti — Révolution et abolition](https://whc.unesco.org/fr/list/180/)

## 60. alexandre-grand-conquetes-heritage-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : En 336 avant notre ère, de quel royaume Alexandre le Grand devient-il roi ?

Solution V1 : `{"answer_kind":"name","accepted_answers":["Macédoine"]}`.

V2 : Quel grand empire Alexandre le Grand a-t-il vaincu lors de ses conquêtes en Asie ?

Solution V2 : `{"accepted_answers":["Empire perse","l’Empire perse","Perse","la Perse","empire achéménide","l’empire achéménide"],"answer_kind":"name"}`.

Justification existante : L’Empire perse, dont la conquête a profondément transformé l’équilibre politique de la région.

- [Alexander the Great](https://www.britannica.com/biography/Alexander-the-Great)
- [Ancient Greece collections](https://www.britishmuseum.org/collection/galleries/ancient-greece)
- [Hellenistic Age](https://www.metmuseum.org/toah/hd/hell/hd_hell.htm)

## 61. chute-empire-romain-occident-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Qui dépose Romulus Augustule en 476 ?

Solution V1 : `{"answer_kind":"name","accepted_answers":["Odoacre"]}`.

V2 : Quelle année sert traditionnellement de repère à la fin de l’Empire romain d’Occident ?

Solution V2 : `{"accepted_answers":["476","en 476","quatre cent soixante-seize"],"answer_kind":"name"}`.

Justification existante : 476, l’année où Romulus Augustule est déposé. La transformation du monde romain a toutefois été progressive.

- [Fall of the Western Roman Empire](https://www.britannica.com/event/Fall-of-the-Roman-Empire)
- [Roman Empire collections](https://www.britishmuseum.org/collection/galleries/roman-empire)
- [Fall of the Western Roman Empire](https://www.worldhistory.org/Fall_of_the_Western_Roman_Empire/)

## 62. construction-europeenne-etapes-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment s’appelle le traité qui crée l’Union européenne lors de son entrée en vigueur en 1993 ?

Solution V1 : `{"answer_kind":"name","accepted_answers":["Traité de Maastricht"]}`.

V2 : Quels traités signés en 1957 ont notamment créé la Communauté économique européenne ?

Solution V2 : `{"accepted_answers":["traités de Rome","les traités de Rome","traité de Rome","le traité de Rome"],"answer_kind":"name"}`.

Justification existante : Les traités de Rome ont fondé la CEE en 1957, une étape importante de la construction européenne.

- [Histoire de l’Union européenne, 1990-1999 — Traité de Maastricht](https://european-union.europa.eu/principles-countries-history/history-eu/1990-99_fr)

## 63. decolonisation-independance-processus-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on le processus par lequel des territoires colonisés obtiennent leur indépendance ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Décolonisation"]}`.

V2 : Quel pays d’Asie obtient son indépendance du Royaume-Uni en 1947, après une lutte dont Gandhi est une figure majeure ?

Solution V2 : `{"accepted_answers":["Inde","l’Inde"],"answer_kind":"term"}`.

Justification existante : L’Inde. Son indépendance s’accompagne de la partition et de la création du Pakistan.

- [Décolonisation — Nations unies](https://www.un.org/fr/global-issues/decolonization)
- [International Day of Non-Violence — Gandhi](https://www.un.org/en/observances/non-violence-day)

## 64. democratie-athenienne-limites-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : La démocratie athénienne classique était-elle directe ou représentative pour ses citoyens ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Directe"]}`.

V2 : Cite un groupe d’habitants qui était exclu des droits politiques des citoyens dans l’Athènes antique.

Solution V2 : `{"accepted_answers":["femmes","les femmes","femme","esclaves","les esclaves","personnes esclavisées","étrangers","les étrangers","étrangers résidents","métèques","les métèques","métèque"],"answer_kind":"term"}`.

Justification existante : Les femmes, les personnes esclavisées et les étrangers résidents n’avaient pas les mêmes droits politiques que les citoyens.

- [Democracy in ancient Greece](https://www.britannica.com/topic/democracy/Ancient-Greece)
- [Ancient Greece collections](https://www.britishmuseum.org/collection/galleries/greece-athens)
- [Athenian Democracy](https://www.worldhistory.org/Athenian_Democracy/)

## 65. empire-byzantin-constantinople-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Sous Constantin, quelle ville devient une capitale impériale en 330 ?

Solution V1 : `{"answer_kind":"name","accepted_answers":["Constantinople"]}`.

V2 : Quel empereur romain a donné son nom à Constantinople ?

Solution V2 : `{"accepted_answers":["Constantin","Constantin Ier","Constantin I","Constantin 1er","Constantin le Grand","Constantin premier","l’empereur Constantin","constantin 1er"],"answer_kind":"name"}`.

Justification existante : Constantin, ou Constantin Ier. La ville est inaugurée comme capitale impériale sous son règne.

- [Byzantine Empire](https://www.britannica.com/place/Byzantine-Empire)
- [Byzantine Empire](https://www.metmuseum.org/toah/hd/byza/hd_byza.htm)
- [Constantinople](https://www.worldhistory.org/Constantinople/)

## 66. guerre-froide-blocs-crises-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on le mouvement des pays cherchant leur autonomie face aux deux blocs de la guerre froide ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Mouvement des non-alignés"]}`.

V2 : Quelle grande puissance dirige le bloc opposé aux États-Unis pendant la guerre froide ?

Solution V2 : `{"accepted_answers":["Union soviétique","l’Union soviétique","URSS","l’URSS","Union des républiques socialistes soviétiques","l’Union des républiques socialistes soviétiques"],"answer_kind":"term"}`.

Justification existante : L’Union soviétique, ou URSS. La rivalité entre ces puissances structure une grande partie des relations internationales après 1945.

- [Collapse of the Soviet Union](https://history.state.gov/milestones/1989-1992/collapse-soviet-union)
- [The Cuban Missile Crisis, October 1962](https://history.state.gov/milestones/1961-1968/cuban-missile-crisis)
- [History of the Non-Aligned Movement](https://nam.go.ug/history)

## 67. guerres-mediques-grece-perse-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment s’appelle la bataille navale remportée par les Grecs contre les Perses en 480 avant notre ère ?

Solution V1 : `{"answer_kind":"name","accepted_answers":["Salamine"]}`.

V2 : Quel empire affrontait les cités grecques pendant les guerres médiques ?

Solution V2 : `{"accepted_answers":["Empire perse","l’Empire perse","les Perses","la Perse","Perse","Perses","Empire achéménide","l’Empire achéménide"],"answer_kind":"name"}`.

Justification existante : L’Empire perse. Ses souverains Darius Ier puis Xerxès Ier lancent des campagnes contre la Grèce.

- [Greco-Persian Wars](https://www.britannica.com/event/Greco-Persian-Wars)
- [Persian Wars](https://www.worldhistory.org/Persian_Wars/)
- [Ancient Greece](https://www.metmuseum.org/toah/hd/grlg/hd_grlg.htm)

## 68. guerres-religion-france-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment s’appelle l’édit de 1598 qui accorde des droits limités aux protestants en France ?

Solution V1 : `{"answer_kind":"name","accepted_answers":["Édit de Nantes"]}`.

V2 : Quel roi de France promulgue l’édit de Nantes en 1598 ?

Solution V2 : `{"accepted_answers":["Henri IV","Henri 4","Henri quatre","Henri de Navarre","Henry IV","le roi Henri IV","henri 4"],"answer_kind":"name"}`.

Justification existante : Henri IV. Ancien protestant converti au catholicisme, il cherche à rétablir la paix civile.

- [Guerres de Religion françaises](https://www.larousse.fr/encyclopedie/divers/guerres_de_Religion/140624)
- [Les huit guerres de Religion (1562–1598)](https://museeprotestant.org/notice/les-huit-guerres-de-religion-1562-1598/)

## 69. haiti-independance-1804-short

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Dans quelle ville l’indépendance d’Haïti est-elle proclamée le 1er janvier 1804 ?

Solution V1 : `{"accepted_answers":["Gonaïves","à Gonaïves","aux Gonaïves","les Gonaïves","la ville de Gonaïves"]}`.

V2 : Quel pays des Caraïbes naît de la révolution menée dans l’ancienne colonie française de Saint-Domingue ?

Solution V2 : `{"accepted_answers":["Haïti","la république d’Haïti","république d’Haïti"]}`.

Justification existante : Haïti. Son indépendance marque une victoire historique contre l’esclavage colonial.

- [Jean-Jacques Dessalines et l’Indépendance d’Haïti](https://heritage.bnf.fr/france-ameriques/jean-jacques-dessalines-et-lindependance-dhaiti)
- [Parc national historique – Citadelle, Sans Souci, Ramiers](https://whc.unesco.org/fr/list/180/)

## 70. nalanda-transmission-savoir-asie-short

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Pendant environ combien de temps Nalanda a-t-elle assuré une transmission organisée du savoir ?

Solution V1 : `{"accepted_answers":["800 ans","huit siècles","environ 800 ans"]}`.

V2 : Dans quel pays se trouvent les vestiges du grand centre d’enseignement de Nalanda ?

Solution V2 : `{"accepted_answers":["Inde","en Inde","l’Inde"]}`.

Justification existante : En Inde, dans l’État du Bihar. Ce centre d’enseignement a rayonné pendant plusieurs siècles.

- [Archaeological Site of Nalanda Mahavihara at Nalanda, Bihar](https://whc.unesco.org/en/list/1502)

## 71. pax-romana-empire-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment décrit-on la Pax Romana : stabilité relative ou absence totale de violence ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Stabilité relative"]}`.

V2 : Quel empereur, premier à régner sur Rome, ouvre la période appelée Pax Romana ?

Solution V2 : `{"accepted_answers":["Auguste","Augustus","Octave","Octavien","l’empereur Auguste"],"answer_kind":"term"}`.

Justification existante : Auguste. Son accession au pouvoir marque la fin des guerres civiles de la République.

- [Pax Romana](https://www.britannica.com/event/Pax-Romana)
- [Roman Empire](https://www.metmuseum.org/toah/hd/romr/hd_romr.htm)
- [Roman Empire](https://www.worldhistory.org/Roman_Empire/)
- [Pax Romana](https://www.worldhistory.org/Pax_Romana/)

## 72. premiere-guerre-mondiale-guerre-totale-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel terme désigne une guerre qui mobilise largement les armées, les civils et l’économie ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Guerre totale"]}`.

V2 : Quel surnom est devenu emblématique des soldats français de la Première Guerre mondiale ?

Solution V2 : `{"accepted_answers":["poilus","les poilus","poilu","un poilu"],"answer_kind":"term"}`.

Justification existante : Les poilus. Ce surnom reste associé aux hommes qui ont combattu, notamment dans les tranchées.

- [First World War — industrial and civilian mobilization](https://www.iwm.org.uk/sites/default/files/files/2023-10/first_world_war_large_print_guide.pdf)
- [La mémoire de la Grande Guerre](https://www.defense.gouv.fr/chemins-memoire/histoire-memoires/ressources-historiques/premiere-guerre-mondiale/sorties-guerre/memoires-guerre-2)

## 73. renaissance-humanisme-imprimerie-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment s’appelle le courant de la Renaissance qui encourage l’étude critique des textes ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Humanisme"]}`.

V2 : Dans quel pays actuel se trouvent Florence et les autres grands foyers des débuts de la Renaissance européenne ?

Solution V2 : `{"accepted_answers":["Italie","l’Italie","en Italie"],"answer_kind":"term"}`.

Justification existante : L’Italie. Plusieurs cités italiennes jouent un rôle majeur avant la diffusion de la Renaissance ailleurs en Europe.

- [Woodcut Book Illustration in Renaissance Italy](https://www.metmuseum.org/fr/essays/woodcut-book-illustration-in-renaissance-italy-the-first-illustrated-books)
- [Humanism — Rome Reborn](https://www.loc.gov/exhibits/vatican/humanism.html)

## 74. republique-romaine-institutions-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel nom portent les plus hauts magistrats ordinaires de la République romaine ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Consuls"]}`.

V2 : Quelle assemblée de notables joue un rôle majeur dans les finances et la politique extérieure de la République romaine ?

Solution V2 : `{"accepted_answers":["Sénat","le Sénat","Sénat romain","le Sénat romain"],"answer_kind":"term"}`.

Justification existante : Le Sénat. Son influence est considérable, même si les assemblées de citoyens votent les lois.

- [Roman Republic](https://www.britannica.com/place/ancient-Rome/The-Roman-Republic)
- [Roman Government](https://www.worldhistory.org/Roman_Government/)
- [Ancient Rome](https://www.metmuseum.org/toah/hd/romr/hd_romr.htm)

## 75. revolution-industrielle-charbon-usine-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quelle machine emblématique de la première industrialisation fonctionne grâce à la vapeur ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Machine à vapeur"]}`.

V2 : Quel combustible fossile alimentait de nombreuses machines à vapeur des premières usines ?

Solution V2 : `{"accepted_answers":["charbon","le charbon","houille","la houille"],"answer_kind":"term"}`.

Justification existante : Le charbon était une source d’énergie majeure au début de l’industrialisation.

- [Climate and the collection — Industrial Revolution, Coal and Steam](https://blog.sciencemuseumgroup.org.uk/climate-and-the-collection/)

## 76. routes-soie-echanges-eurasiens-short

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Pourquoi le pluriel « routes de la soie » est-il plus juste que l’idée d’une route unique ?

Solution V1 : `{"accepted_answers":["car il s’agissait d’un réseau de routes","parce qu’il s’agissait d’un réseau de routes"]}`.

V2 : De quel pays vient à l’origine la soie qui a donné son nom à ces routes commerciales ?

Solution V2 : `{"accepted_answers":["Chine","la Chine","de Chine","de la Chine"]}`.

Justification existante : La Chine. Ce tissu précieux devient l’un des produits emblématiques des échanges à travers l’Eurasie.

- [About the Silk Roads](https://www.unesco.org/en/silk-roads/about-silk-roads)

## 77. traite-versailles-ordre-europeen-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel traité fixe en 1919 les conditions de paix imposées à l’Allemagne ?

Solution V1 : `{"answer_kind":"name","accepted_answers":["Traité de Versailles"]}`.

V2 : Quelle organisation internationale créée après la Première Guerre mondiale devait aider à préserver la paix ?

Solution V2 : `{"accepted_answers":["Société des Nations","la Société des Nations","SDN","la SDN","League of Nations"],"answer_kind":"name"}`.

Justification existante : La Société des Nations, ou SDN. Elle cherche à organiser la sécurité collective, mais ne parvient pas à empêcher une nouvelle guerre mondiale.

- [Treaty of Versailles — Reparations provisions](https://history.state.gov/historicaldocuments/frus1919Parisv13/ch34subch2)
- [The League of Nations, 1920](https://history.state.gov/milestones/1914-1920/league)
- [Extraits du traité de Versailles — article 160](https://www.senat.fr/connaitre-le-senat/lhistoire-du-senat/20-janvier-1919-le-banquet-wilson/20-janvier-1919-le-banquet-wilson-le-traite-de-paix/extraits-du-traite-de-paix-dit-traite-de-versailles.html)

## 78. administration-prefet-maire-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel représentant de l’État vérifie notamment la légalité des actes des collectivités locales en France ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Préfet"]}`.

V2 : Qui est chargé de l’administration municipale et de l’exécution des décisions du conseil municipal ?

Solution V2 : `{"accepted_answers":["maire","le maire"],"answer_kind":"term"}`.

Justification existante : Le maire. Il gère la commune sous les contrôles prévus par la loi.

- [Infographie — Les fonctions du préfet](https://www.vie-publique.fr/infographie/293368-infographie-quelles-sont-les-fonctions-du-prefet)
- [Contrôle de légalité - procédure préfectorale](https://www.collectivites-locales.gouv.fr/connaitre-les-acteurs-et-les-institutions/controle-de-legalite/procedure-prefectorale)
- [Le maire, chef de l'administration municipale](https://www.collectivites-locales.gouv.fr/connaitre-les-acteurs-et-les-institutions/elus-locaux/le-maire/le-maire-chef-de-ladministration-municipale)
- [Le maire, agent de l'État](https://www.collectivites-locales.gouv.fr/connaitre-les-acteurs-et-les-institutions/elus-locaux/le-maire/le-maire-agent-de-letat)

## 79. chef-etat-chef-gouvernement-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Le chef du gouvernement dirige généralement l’action gouvernementale.

Solution V1 : `{"value":true}`.

V2 : Selon l’article 21, c’est le Président de la République qui dirige l’action du Gouvernement français.

Solution V2 : `{"value":false}`.

Justification existante : Faux. Cette mission revient au Premier ministre. Il faut distinguer les compétences constitutionnelles des équilibres politiques en pratique.

- [Le rôle du président et du Premier ministre dans la Ve République](https://www.vie-publique.fr/fiches/19422-irresponsabilite-politique-du-president-de-la-republique)
- [Article 21 de la Constitution de 1958](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006527485)

Contrôle ciblé : L’article 21 attribue la direction de l’action du Gouvernement au Premier ministre. [Source](https://qpc360.conseil-constitutionnel.fr/constitution-4-octobre-1958). Méthode : Official indexed article; direct opening failed.

## 80. chef-etat-chef-gouvernement-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on celui qui dirige généralement le gouvernement, quand ce rôle est distinct de celui du chef de l’État ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Chef du gouvernement"]}`.

V2 : En France, la direction de l’action du Gouvernement par le Premier ministre est inscrite à l’article 20 ou 21 de la Constitution ?

Solution V2 : `{"accepted_answers":["21","article 21","l'article 21"],"answer_kind":"number"}`.

Justification existante : L’article 21. L’article 20 définit les missions du Gouvernement dans son ensemble.

- [Le rôle du président et du Premier ministre dans la Ve République](https://www.vie-publique.fr/fiches/19422-irresponsabilite-politique-du-president-de-la-republique)
- [Article 21 de la Constitution de 1958](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000006527485)

Contrôle ciblé : L’article 21 attribue la direction de l’action du Gouvernement au Premier ministre. [Source](https://qpc360.conseil-constitutionnel.fr/constitution-4-octobre-1958). Méthode : Official indexed article; direct opening failed.

## 81. collectivites-territoriales-competences-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Les compétences des collectivités territoriales françaises sont définies par la loi.

Solution V1 : `{"value":true}`.

V2 : Puisque le département intervient dans l’aide sociale, une commune n’a jamais le droit de proposer une aide aux habitants.

Solution V2 : `{"value":false}`.

Justification existante : Faux. Les communes peuvent notamment proposer des aides facultatives, par exemple par leur centre communal d’action sociale.

- [Collectivités territoriales : catégories et compétences](https://www.vie-publique.fr/fiches/collectivites-territoriales)
- [Action sociale et santé - répartition des compétences](https://www.collectivites-locales.gouv.fr/animer-les-territoires/services-la-population/les-services-publics-locaux/action-sociale-et-sante)

Contrôle ciblé : Le CCAS intervient dans l’action sociale communale, qui n’est pas exclue par les compétences du département. [Source](https://www.collectivites-locales.gouv.fr/animer-les-territoires/services-la-population/les-services-publics-locaux/action-sociale-et-sante). Méthode : Official indexed text and page opened.

## 82. collectivites-territoriales-competences-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : En France, quelle collectivité exerce notamment des compétences importantes dans l’aide sociale ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Département"]}`.

V2 : Quel organisme, souvent désigné par quatre lettres, peut proposer des aides sociales au niveau d’une commune ?

Solution V2 : `{"accepted_answers":["CCAS","le CCAS","centre communal d'action sociale","centre communal d’action sociale"],"answer_kind":"term"}`.

Justification existante : Le CCAS, centre communal d’action sociale. Il accompagne les habitants et peut proposer des aides facultatives.

- [Collectivités territoriales : catégories et compétences](https://www.vie-publique.fr/fiches/collectivites-territoriales)
- [Action sociale et santé - répartition des compétences](https://www.collectivites-locales.gouv.fr/animer-les-territoires/services-la-population/les-services-publics-locaux/action-sociale-et-sante)

Contrôle ciblé : Le CCAS intervient dans l’action sociale communale, qui n’est pas exclue par les compétences du département. [Source](https://www.collectivites-locales.gouv.fr/animer-les-territoires/services-la-population/les-services-publics-locaux/action-sociale-et-sante). Méthode : Official indexed text and page opened.

## 83. constitution-suprematie-normes-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment s’appelle le texte qui organise les pouvoirs publics au sommet de la hiérarchie des normes internes ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Constitution"]}`.

V2 : Quel texte adopté pendant la Révolution française, souvent abrégé DDHC, fait encore partie des normes constitutionnelles ?

Solution V2 : `{"accepted_answers":["Déclaration des droits de l'homme et du citoyen","Déclaration des droits de l’homme et du citoyen","DDHC"],"answer_kind":"name"}`.

Justification existante : La Déclaration des droits de l’homme et du citoyen. Adoptée en 1789, elle proclame notamment la liberté et l’égalité en droits.

- [La Constitution](https://www.conseil-constitutionnel.fr/la-constitution)
- [Contrôle de constitutionnalité des lois](https://www.vie-publique.fr/fiches/19562-le-controle-de-constitutionnalite-des-lois)
- [Constitution](https://www.britannica.com/topic/constitution-politics-and-law)
- [Le bloc de constitutionnalité](https://qpc360.conseil-constitutionnel.fr/bloc-constitutionnalite)
- [La Déclaration des droits de l'homme et du citoyen](https://www.assemblee-nationale.fr/dyn/histoire-et-patrimoine/revolution-francaise/la-declaration-des-droits-de-l-homme-et-du-citoyen)

## 84. corruption-transparence-integrite-publique-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel nom désigne l’abus d’une fonction confiée pour obtenir un avantage auquel on n’a pas droit ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Corruption"]}`.

V2 : Quelle ONG est connue pour son Indice de perception de la corruption, publié à l’échelle internationale ?

Solution V2 : `{"accepted_answers":["Transparency International"],"answer_kind":"name"}`.

Justification existante : Transparency International. Son indice porte sur la perception de la corruption du secteur public ; il ne compte pas directement tous les actes de corruption.

- [What is corruption? — Abuse of entrusted power](https://www.transparency.org/en/what-is-corruption)

## 85. decentralisation-deconcentration-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : La décentralisation confie des compétences à des collectivités distinctes de l’État.

Solution V1 : `{"value":true}`.

V2 : Un service déconcentré de l’État devient une collectivité autonome, indépendante de la hiérarchie de l’État.

Solution V2 : `{"value":false}`.

Justification existante : Faux. La déconcentration répartit les décisions au sein de l’État ; ses services territoriaux restent dans sa hiérarchie.

- [La décentralisation](https://www.vie-publique.fr/fiches/20169-quest-ce-que-la-decentralisation)
- [Organisation du ministère](https://www.interieur.gouv.fr/Le-ministere/Organisation)
- [Local and regional democracy](https://www.coe.int/en/web/congress/local-and-regional-democracy)
- [Qu'est-ce que la déconcentration ?](https://www.vie-publique.fr/fiches/20167-quest-ce-que-la-deconcentration)

## 86. decentralisation-deconcentration-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Quel mécanisme donne des compétences à des collectivités territoriales autonomes ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Décentralisation"]}`.

V2 : Pour décider plus près du terrain, l’État donne des pouvoirs à ses préfets et à ses services locaux. Quel mécanisme utilise-t-il ?

Solution V2 : `{"accepted_answers":["déconcentration","la déconcentration"],"answer_kind":"term"}`.

Justification existante : La déconcentration. Les décisions restent prises au nom de l’État, et non d’une collectivité autonome.

- [La décentralisation](https://www.vie-publique.fr/fiches/20169-quest-ce-que-la-decentralisation)
- [Organisation du ministère](https://www.interieur.gouv.fr/Le-ministere/Organisation)
- [Local and regional democracy](https://www.coe.int/en/web/congress/local-and-regional-democracy)
- [Qu'est-ce que la déconcentration ?](https://www.vie-publique.fr/fiches/20167-quest-ce-que-la-deconcentration)

## 87. democratie-representative-principes-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Dans une démocratie représentative, les citoyens élisent des représentants pour prendre les décisions publiques.

Solution V1 : `{"value":true}`.

V2 : Dans une démocratie représentative, les citoyens doivent attendre la prochaine élection pour avoir le droit d’influencer le débat public.

Solution V2 : `{"value":false}`.

Justification existante : Faux. Ils peuvent aussi s’exprimer, se mobiliser, participer à des associations ou interpeller leurs élus.

- [Comment définir le Parlement ? Représentation des citoyens](https://www.vie-publique.fr/fiches/19485-comment-definir-le-parlement)
- [La citoyenneté démocratique](https://www.coe.int/fr/web/compasito/democratic-citizenship)

## 88. democratie-representative-principes-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on la démocratie où les citoyens élisent des représentants pour décider en leur nom ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Démocratie représentative"]}`.

V2 : Par quel rendez-vous régulier les citoyens choisissent-ils leurs élus et peuvent-ils renouveler leurs mandats ?

Solution V2 : `{"accepted_answers":["élections","les élections","élection","l'élection","vote","le vote","suffrage"],"answer_kind":"term"}`.

Justification existante : Les élections. Le vote permet de désigner les représentants et, lorsqu’elles sont libres et pluralistes, de rendre possible l’alternance.

- [Comment définir le Parlement ? Représentation des citoyens](https://www.vie-publique.fr/fiches/19485-comment-definir-le-parlement)
- [La citoyenneté démocratique](https://www.coe.int/fr/web/compasito/democratic-citizenship)

## 89. droit-international-traite-coutume-vrai-faux

Classification : `LOGICAL_INVERSION_WITH_CHANGED_ASSERTION`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Les traités sont des accords écrits régis par le droit international.

Solution V1 : `{"value":true}`.

V2 : Une habitude répétée entre États devient forcément une coutume juridique, même s’ils ne la considèrent pas comme une obligation.

Solution V2 : `{"value":false}`.

Justification existante : Faux. La pratique doit aussi être acceptée comme du droit : la répétition seule ne suffit pas.

- [Statut de la Cour internationale de Justice — article 38](https://www.un.org/fr/about-us/un-charter/statute-of-the-international-court-of-justice)
- [Statute of the International Court of Justice - Article 38](https://legal.un.org/avl/ha/sicj/sicj.html)

Contrôle ciblé : L’article 38 vise notamment les traités et la pratique générale acceptée comme du droit : la seule répétition ne suffit pas. [Source](https://www.icj-cij.org/statute). Méthode : Official indexed statute; direct opening failed.

## 90. droit-international-traite-coutume-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on une pratique générale acceptée comme une règle de droit international ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["Coutume"]}`.

V2 : Dans le Statut de la Cour internationale de Justice, l’article 38 ou 36 énumère-t-il les traités et la coutume parmi les sources du droit ?

Solution V2 : `{"accepted_answers":["38","article 38","l'article 38"],"answer_kind":"number"}`.

Justification existante : L’article 38. Il indique le droit que la Cour applique pour régler les différends qui lui sont soumis.

- [Statut de la Cour internationale de Justice — article 38](https://www.un.org/fr/about-us/un-charter/statute-of-the-international-court-of-justice)
- [Statute of the International Court of Justice - Article 38](https://legal.un.org/avl/ha/sicj/sicj.html)

Contrôle ciblé : L’article 38 vise notamment les traités et la pratique générale acceptée comme du droit : la seule répétition ne suffit pas. [Source](https://www.icj-cij.org/statute). Méthode : Official indexed statute; direct opening failed.

## 91. etat-de-droit-principes-reponse-courte

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on le principe qui soumet aussi les pouvoirs publics au droit ?

Solution V1 : `{"answer_kind":"term","accepted_answers":["État de droit"]}`.

V2 : Pour organiser sa vie, chacun doit pouvoir comprendre les règles et prévoir leurs effets. Quel principe juridique protège cette prévisibilité ?

Solution V2 : `{"accepted_answers":["sécurité juridique","la sécurité juridique"],"answer_kind":"term"}`.

Justification existante : La sécurité juridique. Elle exige notamment des règles suffisamment claires, accessibles et prévisibles.

- [Rule of law](https://www.coe.int/en/web/portal/rule-of-law)
- [Rule of law checklist](https://www.venice.coe.int/webforms/documents/?pdf=CDL-AD(2016)007-e)
- [Upholding the rule of law](https://commission.europa.eu/strategy-and-policy/policies/justice-and-fundamental-rights/upholding-rule-law_en)

## 92. catalyseur-voie-reactionnelle-alternative-short

Classification : `INTENTIONAL_TARGET_CHANGE`. Décision proposée : nouvelle version uniquement. **Revue humaine requise.**

V1 : Comment appelle-t-on la voie alternative qu’un catalyseur permet à une réaction d’emprunter ?

Solution V1 : `{"accepted_answers":["un mécanisme réactionnel","mécanisme réactionnel alternatif","une voie réactionnelle alternative"]}`.

V2 : Comment appelle-t-on une substance qui accélère une réaction chimique sans être consommée à la fin ?

Solution V2 : `{"accepted_answers":["catalyseur","un catalyseur","catalyseurs","un agent catalytique"]}`.

Justification existante : C’est un catalyseur : il aide la réaction à se produire plus vite et peut être réutilisé.

- [17.7 Catalysis — Chemistry: Atoms First 2e](https://openstax.org/books/chemistry-atoms-first-2e/pages/17-7-catalysis)

