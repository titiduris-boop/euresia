# Culture G V3 — Décisions restant à valider

État du 14 octobre 2026 : **900/900 interactions examinées**, **96 à arbitrer**, **804 autres propositions à valider humainement**. Aucun accord V3 n’est enregistré. Les cinq lots initiaux sont comparés exactement au commit de reprise ; leurs **20 arbitrages sont conservés**, sans approbation implicite. Les empreintes et les détails complets se trouvent dans [le JSON](ARBITRAGES_REFONTE_900.json).

## Difficulté estimée par domaine

| Domaine | Examinées | Découverte 1 | Curiosité 2 | Exploration 3 | Approfondissement 4 | Expert 5 | À arbitrer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Histoire | 135 | 11 | 55 | 58 | 10 | 1 | 20 |
| Géographie | 126 | 19 | 53 | 45 | 8 | 1 | 19 |
| Sciences | 138 | 14 | 55 | 51 | 16 | 2 | 11 |
| Arts & Culture | 132 | 9 | 43 | 70 | 9 | 1 | 14 |
| Politique & Institutions | 126 | 7 | 35 | 64 | 19 | 1 | 14 |
| Économie | 126 | 8 | 42 | 58 | 17 | 1 | 11 |
| Sport | 117 | 10 | 46 | 42 | 18 | 1 | 7 |

Les cinq niveaux sont représentés dans chaque domaine. Les huit propositions Expert ne sont pas huit validations de difficulté ressentie. La majorité reste en 2–3 ; la diversité et le volume de défis 4–5 doivent être éprouvés en bêta, particulièrement pour des parcours Experts prolongés. Aucune question facile n’a été artificiellement promue pour remplir un quota. Les paliers joueurs du modèle sont une proposition de design ; le moteur réel reste inchangé.

## Propositions Expert à relire

- [relativite-restreinte-espace-temps-qcm](propositions/lot-002-sciences-geographie.json) — Sciences : Raisonnement spécialisé, avec hypothèses explicites et contexte suffisant. Statut : `A_VALIDER`.
- [republique-romaine-institutions-qcm](propositions/lot-007-histoire-revolutions-echanges.json) — Histoire : Institutions antiques précises : distinguer quatre organes, leur mode de vote et leurs compétences exige une culture historique experte. Statut : `A_VALIDER`.
- [projection-mercator-distortions-reponse-courte](propositions/lot-010-geographie-reseaux-ressources-risques.json) — Géographie : Terme spécialisé de navigation, explicité par le comportement du trajet ; distinction avancée avec l’orthodromie. Statut : `A_VALIDER`.
- [entropie-seconde-loi-qcm](propositions/lot-013-sciences-decouvertes-mouvements-heredite.json) — Sciences : Loi thermodynamique avancée avec hypothèses explicites et distinction irréversible/réversible ; niveau Expert à éprouver en bêta. Statut : `A_VALIDER`.
- [theatre-nogaku-noh-kyogen-qcm](propositions/lot-019-arts-traditions-patrimoine-creation.json) — Arts & Culture : Distinction dramaturgique spécialisée : comprendre le rôle du souvenir et des deux personnages, puis identifier la forme de nô correspondante. Statut : `A_VALIDER`.
- [qpc-proces-vf](propositions/lot-022-institutions-medias-parlements-controles.json) — Politique & Institutions : Distinction spécialisée entre autorité d’une décision antérieure, motifs/dispositif et exception liée à un changement pertinent de circonstances. Statut : `A_VALIDER`.
- [concurrence-parfaite-modele-vf](propositions/lot-024-economie-echanges-choix-biens-collectifs.json) — Économie : Distinction spécialisée entre profit économique, coûts d’opportunité et revenu comptable, avec hypothèses de long terme explicites. Statut : `A_VALIDER`.
- [hors-jeu-loi-short](propositions/lot-030-sport-regles-inclusion-financement.json) — Sport : Cas d’arbitrage spécialisé : distinguer sauvetage délibéré, jeu délibéré ordinaire et reprise du ballon ; l’énoncé fournit toutes les circonstances pertinentes. Statut : `A_VALIDER`.

## Remplacements complets de connaissances

- `chute-empire-romain-occident` → `colisee-spectacles-romains` : Remplace le doublon de chute de Rome ; la fiche empire-romain-occident-476 conserve le sujet historique. L’UUID original sert seulement à la correspondance, jamais à transférer les KR vers un nouveau sujet.
- `routes-soie-echanges` → `marco-polo-recit-voyage` : Remplace une deuxième fiche générique sur les routes de la soie ; routes-soie-echanges-eurasiens garde le réseau commercial. Nouveau sujet proposé sans transfert automatique de la maîtrise historique.
- `droits-fondamentaux-conventions` → `convention-droits-enfant-1989` : La fiche générale répétait deux fois 1948, déjà couvert dans la fiche DUDH. Proposer une connaissance distincte sur les droits de l’enfant, sans transférer la maîtrise de l’ancienne fiche.
- `premier-ministre-dirige-action-gouvernement` → `organisation-internationale-travail-tripartisme` : La direction du Gouvernement par le Premier ministre est déjà revue dans chef-etat-chef-gouvernement. Remplacer cette fiche redondante par une institution mondiale distincte, sans transfert automatique des acquis historiques.
- `entrainement-surcharge-recuperation` → `jeux-hiver-chamonix-disciplines-glace` : La récupération est déjà couverte dans prévention de charge et sommeil ; remplacer les trois répétitions par des repères sur les Jeux d’hiver. Aucun acquis de récupération ne doit être transféré à cette nouvelle connaissance.

Ces cinq correspondances portent sur 15 interactions. Elles ne créent aucun nouvel UUID canonique et ne permettent aucun transfert automatique de maîtrise. Les remplacements, même marqués à valider, demandent une décision explicite avant toute intégration.

## Changements de format proposés

- [democratie-athenienne-limites-reponse-courte](propositions/lot-005-histoire-antiquite-decolonisation.json) → `qcm` : Changement de format SHORT_ANSWER vers QCM proposé seulement ; protocole de release V3 à concevoir.
- [commission-europeenne-propose-lois-short](propositions/lot-020-institutions-vie-locale-europe-onu.json) → `qcm` : Changement de format proposé seulement dans le brouillon V3 ; validation humaine et intégration future dans un catalogue versionné nécessaires.
- [qpc-cours-filtre-short](propositions/lot-022-institutions-medias-parlements-controles.json) → `qcm` : Changement de format proposé seulement dans le brouillon V3 ; aucune interaction canonique modifiée.
- [hors-jeu-loi-short](propositions/lot-030-sport-regles-inclusion-financement.json) → `qcm` : Proposition de changement SHORT_ANSWER vers QCM pour un scénario d’arbitrage ; validation humaine requise avant toute future release.

Les changements de solutions et niveaux sont également détaillés dans chaque proposition. Une différence de JSON de solution peut provenir d’un ordre d’options ou de variantes ; elle n’est pas présentée automatiquement comme un changement de vérité. Le staging V2 n’est pas assoupli pour importer ces propositions.

## Arbitrages exhaustifs

Pour chaque cas : décider de conserver, reformuler, remplacer ou compléter la source ; tracer la personne, la date et l’empreinte du contenu relu. Le statut actuel reste en attente. Un accès refusé ou un extrait indexé ne prouve pas une lecture intégrale.

### 1. empire-romain-occident-476-vf — arbitrage initial conservé

Histoire ; niveau 2 ; [empire-romain-occident-476-vf](propositions/lot-001-histoire.json).

Après la fin de l’Empire romain d’Occident, le latin reste utilisé pendant des siècles.

À examiner : Compléter par une source institutionnelle sur le latin médiéval avant validation.

Sources : [EXTRAIT_RECHERCHE](https://www.livius.org/articles/person/romulus-augustulus/) — La page sur la déposition ne documente pas suffisamment les usages médiévaux du latin.

### 2. empire-romain-occident-476-short — arbitrage initial conservé

Histoire ; niveau 2 ; [empire-romain-occident-476-short](propositions/lot-001-histoire.json).

Quelle ville est la capitale de l’Empire romain d’Orient après la fin de l’Empire d’Occident ?

À examiner : Vérifier une source dédiée à Constantinople ; décider humainement si le nom actuel Istanbul est recevable pour une question historique.

Sources : [EXTRAIT_RECHERCHE](https://www.livius.org/articles/person/romulus-augustulus/) — Déposition de Romulus Augustule par Odoacre en 476 ; distinction entre Orient et Occident.

### 3. haiti-independance-1804-vf — arbitrage initial conservé

Histoire ; niveau 3 ; [haiti-independance-1804-vf](propositions/lot-001-histoire.json).

L’indépendance d’Haïti est proclamée par Toussaint Louverture.

À examiner : Source complémentaire sur Louverture et son décès nécessaire.

Sources : [EXTRAIT_RECHERCHE](https://history.state.gov/historicaldocuments/frus1880/d396) — Dessalines déclare l’indépendance le 1er janvier 1804 ; extrait ne suffit pas pour la date de décès de Louverture.

### 4. haiti-independance-1804-short — arbitrage initial conservé

Histoire ; niveau 3 ; [haiti-independance-1804-short](propositions/lot-001-histoire.json).

Quel nom portait la colonie française qui devient Haïti en 1804 ?

À examiner : L’extrait de la déclaration ne vérifie pas à lui seul l’ancien nom et l’explication du choix de nom ; compléter les sources.

Sources : [EXTRAIT_RECHERCHE](https://images.nationalarchives.gov.uk/asset/17180/) — Exemplaire de la déclaration d’indépendance d’Haïti datée du 1er janvier 1804.

### 5. pax-romana-empire-qcm — arbitrage initial conservé

Histoire ; niveau 3 ; [pax-romana-empire-qcm](propositions/lot-001-histoire.json).

Que désigne la « Pax Romana » dans l’histoire de Rome ?

À examiner : La source consultée confirme la stabilité mais pas toutes ses limites ; ouvrir une source dédiée avant validation.

Sources : [EXTRAIT_RECHERCHE](https://www.metmuseum.org/art/collection/search/255617) — Pax Romana : paix, stabilité et prospérité impériales ; cet objet ne suffit pas pour la périodisation complète.

### 6. pax-romana-empire-vrai-faux — arbitrage initial conservé

Histoire ; niveau 3 ; [pax-romana-empire-vrai-faux](propositions/lot-001-histoire.json).

La Pax Romana correspond à une paix sans aucun conflit dans tout l’Empire romain.

À examiner : Même notion que le QCM : choisir en revue une assertion plus distincte et sourcée.

Sources : [EXTRAIT_RECHERCHE](https://www.metmuseum.org/art/collection/search/255617) — Pax Romana : paix, stabilité et prospérité impériales ; cet objet ne suffit pas pour la périodisation complète.

### 7. pax-romana-empire-reponse-courte — arbitrage initial conservé

Histoire ; niveau 3 ; [pax-romana-empire-reponse-courte](propositions/lot-001-histoire.json).

Quel premier empereur romain ouvre habituellement la période appelée Pax Romana ?

À examiner : Périodisation et rôle d’Auguste à vérifier dans une source dédiée.

Sources : [EXTRAIT_RECHERCHE](https://www.metmuseum.org/art/collection/search/255617) — Pax Romana : paix, stabilité et prospérité impériales ; cet objet ne suffit pas pour la périodisation complète.

### 8. guerres-mediques-grece-perse-reponse-courte — arbitrage initial conservé

Histoire ; niveau 4 ; [guerres-mediques-grece-perse-reponse-courte](propositions/lot-001-histoire.json).

Quelle bataille navale de 480 avant notre ère voit les Grecs vaincre la flotte perse près d’Athènes ?

À examiner : Confirmer le détail 480/détroit dans la page complète ; URL indexée doublement encodée.

Sources : [EXTRAIT_RECHERCHE](https://www.worldhistory.org/Battle%255Fof%255FSalamis/) — Bataille de Salamine et contexte des guerres médiques ; extrait consulté.

### 9. projection-mercator-distortions-qcm — arbitrage initial conservé

Géographie ; niveau 4 ; [projection-mercator-distortions-qcm](propositions/lot-002-sciences-geographie.json).

Sur une carte de Mercator, pourquoi le Groenland semble-t-il presque aussi grand que l’Afrique ?

À examiner : Source USGS inaccessible pendant cette lecture : ouvrir le manuel ou une autre référence institutionnelle.

Sources : [ACCES_REFUSE](https://www.usgs.gov/publications/map-projections-a-working-manual) — Consultation refusée par timeout ; contrôler conservation des angles et amplification aux hautes latitudes.

### 10. impressionnisme-caracteristique-qcm — arbitrage initial conservé

Arts & Culture ; niveau 2 ; [impressionnisme-caracteristique-qcm](propositions/lot-003-arts-institutions.json).

Qu’essaient souvent de saisir les peintres impressionnistes, comme Monet ?

À examiner : Voir la vidéo ou une notice écrite institutionnelle confirmant explicitement le rôle de la lumière.

Sources : [EXTRAIT_RECHERCHE](https://histoiredesarts.culture.gouv.fr/Toutes-les-ressources/Musee-d-Orsay/L-impressionnisme) — Présentation du mouvement par Orsay ; extrait ne développe pas toutes les caractéristiques.

### 11. cinema-bollywood-industrie-codes-vf — arbitrage initial conservé

Arts & Culture ; niveau 2 ; [cinema-bollywood-industrie-codes-vf](propositions/lot-003-arts-institutions.json).

Bollywood désigne à lui seul tous les films produits en Inde.

À examiner : Compléter avec une source portant explicitement sur les cinémas tamoul et télougou.

Sources : [EXTRAIT_RECHERCHE](https://www.bfi.org.uk/lists/10-great-films-set-mumbai) — Mumbai, Bollywood et cinéma hindi ; documenter aussi les autres cinémas régionaux.

### 12. fugue-voix-sujet-musical-qcm — arbitrage initial conservé

Arts & Culture ; niveau 3 ; [fugue-voix-sujet-musical-qcm](propositions/lot-003-arts-institutions.json).

Au début d’une fugue, une première voix joue le thème principal. Que fait habituellement la voix qui entre ensuite ?

À examiner : Lire la ressource intégrale sur sujet/réponse et transposition ; ne pas généraliser à toutes les fugues.

Sources : [EXTRAIT_RECHERCHE](https://pad.philharmoniedeparis.fr/player.aspx?id=0077394) — L’Art de la fugue, exposition du sujet ; extrait consulté incomplet.

### 13. liberte-presse-pluralisme-vrai-faux — arbitrage initial conservé

Politique & Institutions ; niveau 1 ; [liberte-presse-pluralisme-vrai-faux](propositions/lot-003-arts-institutions.json).

La liberté de la presse permet de critiquer les décisions du gouvernement.

À examiner : Vérifier une source précise sur droit de critique et diffamation avant validation.

Sources : [EXTRAIT_RECHERCHE](https://www.vie-publique.fr/files/rapport/pdf/285760.pdf) — Rapport sur pluralisme et liberté d’expression, extrait insuffisant sur la diffamation.

### 14. maillot-jaune-classement-qcm — arbitrage initial conservé

Sport ; niveau 1 ; [maillot-jaune-classement-qcm](propositions/lot-004-economie-sport.json).

Au Tour de France, que signifie le maillot jaune ?

À examiner : Compléter par le règlement du Tour masculin pour la portée exacte de la correction.

Sources : [EXTRAIT_RECHERCHE](https://www.letourfemmes.fr/en/sporting-stakes) — Organisateur : maillot jaune du classement général ; source ouverte concerne le Tour Femmes.

### 15. marathon-distance-qcm — arbitrage initial conservé

Sport ; niveau 1 ; [marathon-distance-qcm](propositions/lot-004-economie-sport.json).

Quelle est la distance officielle d’un marathon ?

À examiner : Accès à la page officiel refusé ; consulter le règlement technique de World Athletics avant validation.

Sources : [ACCES_REFUSE](https://worldathletics.org/disciplines/road-running/marathon) — Page World Athletics non ouverte par l’outil ; distance officielle à confirmer dans le règlement.

### 16. basketball-24-secondes-possession-qcm — arbitrage initial conservé

Sport ; niveau 2 ; [basketball-24-secondes-possession-qcm](propositions/lot-004-economie-sport.json).

Selon les règles FIBA, au début d’une nouvelle possession, quel est le délai habituel pour tenter un tir ?

À examiner : Lire l’article 29 de l’édition FIBA 2026 ; ne pas certifier une règle 2024 comme contrôle de l’édition courante.

Sources : [EXTRAIT_RECHERCHE](https://about.fiba.basketball/en/regions/asia/news/fiba-official-basketball-rules-2026-to-take-effect-october-1) — Nouvelle édition applicable au 1er octobre 2026 ; l’extrait ne vérifie pas la rédaction de l’article 29.

### 17. abolition-esclavage-atlantique-vrai-faux — arbitrage initial conservé

Histoire ; niveau 2 ; [abolition-esclavage-atlantique-vrai-faux](propositions/lot-005-histoire-antiquite-decolonisation.json).

La fin légale de l’esclavage survient à des dates différentes selon les pays.

À examiner : Consulter une chronologie mondiale des abolitions, pas seulement Haïti.

Sources : [PAGE_CONSULTEE](https://whc.unesco.org/fr/list/180/) — La page patrimoniale d’Haïti ne suffit pas à vérifier une chronologie mondiale.

### 18. chute-empire-romain-occident-vrai-faux — arbitrage initial conservé

Histoire ; niveau 2 ; [chute-empire-romain-occident-vrai-faux](propositions/lot-005-histoire-antiquite-decolonisation.json).

Le Colisée est un amphithéâtre : des gradins entourent son arène.

À examiner : Le texte rendu n’a pas fourni la description géométrique complète ; vérifier plan ou notice.

Sources : [EXTRAIT_RECHERCHE](https://colosseo.it/en/area/the-colosseum/) — Page officielle du monument ; description géométrique à relire.

### 19. bandung-colonialisme-vf — arbitrage initial conservé

Histoire ; niveau 3 ; [bandung-colonialisme-vf](propositions/lot-005-histoire-antiquite-decolonisation.json).

À Bandung, les délégations affirment leur opposition au colonialisme.

À examiner : Lire le communiqué final ou une notice institutionnelle sur les principes de Bandung.

Sources : [EXTRAIT_RECHERCHE](https://www.unesco.org/en/memory-world/asian-african-conference-archives) — Archives de la conférence ; extrait consulté ne développe pas sa déclaration politique.

### 20. decolonisation-independance-processus-reponse-courte — arbitrage initial conservé

Histoire ; niveau 2 ; [decolonisation-independance-processus-reponse-courte](propositions/lot-005-histoire-antiquite-decolonisation.json).

Quel pays devient indépendant du Royaume-Uni en 1947, après une lutte dont Gandhi est une figure majeure ?

À examiner : Compléter la source pour la date 1947 et la partition.

Sources : [EXTRAIT_RECHERCHE](https://www.un.org/en/observances/non-violence-day?trk=article-ssr-frontend-pulse_little-text-block) — Gandhi dirigeant de la lutte pour l’indépendance de l’Inde ; date et partition à corroborer.

### 21. guerre-froide-blocs-crises-qcm

Histoire ; niveau 3 ; [guerre-froide-blocs-crises-qcm](propositions/lot-006-histoire-empires-savoirs.json).

Pendant la guerre froide, quel mouvement cherche à préserver son autonomie face aux blocs américain et soviétique ?

À examiner : Vérifier la portée du non-alignement auprès d’une source accessible ; aucun accord humain présumé.

Sources : [ACCES_REFUSE](https://nam.go.ug/history) — Page officielle du Mouvement non accessible pendant cette recherche.

### 22. imprimerie-gutenberg-revolution-vrai-faux

Histoire ; niveau 3 ; [imprimerie-gutenberg-revolution-vrai-faux](propositions/lot-006-histoire-empires-savoirs.json).

En Europe, le développement de l’imprimerie fait immédiatement disparaître les livres copiés à la main.

À examiner : La page consultée traite surtout la naissance de l’imprimé ; compléter la preuve de coexistence durable.

Sources : [PAGE_CONSULTEE](https://www.bnf.fr/fr/quand-leurope-decouvrait-limprimerie) — Imprimé et traditions manuscrites ; coexistence à corroborer dans la page.

### 23. magna-carta-roi-qcm

Histoire ; niveau 3 ; [magna-carta-roi-qcm](propositions/lot-006-histoire-empires-savoirs.json).

Quel roi anglais doit accepter la première Magna Carta face à ses barons ?

À examiner : Ouvrir la section How did Magna Carta come about pour confirmer explicitement Jean.

Sources : [PAGE_CONSULTEE](https://www.parliament.uk/magnacarta/) — Charte de 1215 issue d’une crise ; identité du roi à confirmer dans les pages liées.

### 24. mesopotamie-premieres-villes-ecriture-vrai-faux

Histoire ; niveau 3 ; [mesopotamie-premieres-villes-ecriture-vrai-faux](propositions/lot-006-histoire-empires-savoirs.json).

Uruk compte parmi les grandes villes de la Mésopotamie ancienne.

À examiner : Recouper l’importance urbaine d’Uruk avec une notice archéologique.

Sources : [EXTRAIT_RECHERCHE](https://www.britishmuseum.org/sites/default/files/2020-11/British_Museum_Magazine_Autumn2020_reducedsize.pdf) — Tablette proto-cunéiforme de la période d’Uruk ; contexte urbain à compléter.

### 25. mesopotamie-premieres-villes-ecriture-reponse-courte

Histoire ; niveau 3 ; [mesopotamie-premieres-villes-ecriture-reponse-courte](propositions/lot-006-histoire-empires-savoirs.json).

Quelle écriture mésopotamienne est connue pour ses signes en forme de coins ?

À examiner : Vérifier la notice d’écriture et son étymologie sur une source accessible.

Sources : [ACCES_REFUSE](https://www.britishmuseum.org/blog/how-write-cuneiform) — Page How to write cuneiform non accessible pendant le contrôle.

### 26. monarchie-absolue-louis-xiv-vrai-faux

Histoire ; niveau 3 ; [monarchie-absolue-louis-xiv-vrai-faux](propositions/lot-006-histoire-empires-savoirs.json).

La monarchie absolue de Louis XIV n’efface pas toutes les institutions et tous les privilèges locaux.

À examiner : Compléter par une source sur parlements et privilèges provinciaux.

Sources : [PAGE_CONSULTEE](https://www.chateauversailles.fr/decouvrir/histoire/grands-personnages/louis-xiv) — Notice centrée sur le règne ; limites locales pas suffisamment établies dans l’extrait.

### 27. pierre-rosette-hieroglyphes-reponse-courte

Histoire ; niveau 2 ; [pierre-rosette-hieroglyphes-reponse-courte](propositions/lot-007-histoire-revolutions-echanges.json).

Quel savant français présente en 1822 ses avancées décisives dans le déchiffrement des hiéroglyphes ?

À examiner : Lire les étapes de 1822 dans la chronologie ; Jean-François et son frère ne sont pas interchangeables.

Sources : [EXTRAIT_RECHERCHE](https://www.britishmuseum.org/exhibitions/hieroglyphs-unlocking-ancient-egypt/egyptian-hieroglyphs-decipherment-timeline) — Chronologie du déchiffrement ; détail 1822 à consulter.

### 28. routes-transsahariennes-echanges-qcm

Histoire ; niveau 3 ; [routes-transsahariennes-echanges-qcm](propositions/lot-007-histoire-revolutions-echanges.json).

Quelles régions les grandes caravanes transsahariennes relient-elles notamment ?

À examiner : Compléter la page du tombeau par une carte historique du réseau.

Sources : [PAGE_CONSULTEE](https://whc.unesco.org/en/list/1139/) — Gao, commerce transsaharien, sel et or ; portée géographique à corroborer.

### 29. dorsale-medio-atlantique-divergence-plaques-vf

Géographie ; niveau 2 ; [dorsale-medio-atlantique-divergence-plaques-vf](propositions/lot-008-geographie-eaux-climat-echanges.json).

La dorsale médio-atlantique est principalement une chaîne de reliefs sous-marins.

À examiner : Accès complet USGS refusé ; confirmer la description des portions émergées avec une seconde source accessible.

Sources : [EXTRAIT_RECHERCHE](https://pubs.usgs.gov/gip/dynamic/ridge.html) — La dorsale parcourt le fond de l’Atlantique.

### 30. equateur-nom-short

Géographie ; niveau 2 ; [equateur-nom-short](propositions/lot-009-geographie-reliefs-frontieres-territoires.json).

Quelle ligne de latitude zéro sépare les hémisphères Nord et Sud ?

À examiner : Les formats de cette fiche restent proches ; envisager un angle sur un pays traversé après vérification géographique dédiée.

Sources : [PAGE_CONSULTEE](https://www.rmg.co.uk/stories/time/what-longitude) — Latitude mesurée vers le nord ou le sud depuis l’équateur.

### 31. himalaya-continent-short

Géographie ; niveau 3 ; [himalaya-continent-short](propositions/lot-009-geographie-reliefs-frontieres-territoires.json).

Quel processus use les reliefs de l’Himalaya et transporte leurs débris, même pendant leur soulèvement ?

À examiner : Référence USGS partiellement accessible ; ajouter une source lisible explicitant l’érosion himalayenne.

Sources : [EXTRAIT_RECHERCHE](https://pubs.usgs.gov/gip/dynamic/himalaya.html?dom=prime) — Collision vérifiée ; rôle exact de l’érosion à confirmer dans une page institutionnelle accessible.

### 32. frontieres-etats-trace-fonctions-qcm

Géographie ; niveau 1 ; [frontieres-etats-trace-fonctions-qcm](propositions/lot-009-geographie-reliefs-frontieres-territoires.json).

Sur une carte politique, quelle ligne marque la séparation entre deux États ?

À examiner : Extrait repéré sans définition complète ; consultation institutionnelle supplémentaire requise.

Sources : [EXTRAIT_RECHERCHE](https://geoconfluences.ens-lyon.fr/glossaire/frontieres/%40%40openPDF?id=frontieres&uid=71a0f2c07102c780a0e0d732fe4037e5) — Définition de la frontière politique ; source complète indisponible.

### 33. frontieres-etats-trace-fonctions-vrai-faux

Géographie ; niveau 2 ; [frontieres-etats-trace-fonctions-vrai-faux](propositions/lot-009-geographie-reliefs-frontieres-territoires.json).

Un fleuve forme automatiquement une frontière internationale dès qu’il sépare deux rives.

À examiner : Texte Géoconfluences inaccessible ; ajouter une référence sur les frontières fluviales.

Sources : [EXTRAIT_RECHERCHE](https://geoconfluences.ens-lyon.fr/glossaire/frontieres/%40%40openPDF?id=frontieres&uid=71a0f2c07102c780a0e0d732fe4037e5) — Construction des frontières à vérifier au-delà du titre repéré.

### 34. inegalites-territoriales-acces-services-vrai-faux

Géographie ; niveau 2 ; [inegalites-territoriales-acces-services-vrai-faux](propositions/lot-009-geographie-reliefs-frontieres-territoires.json).

L’éloignement des services peut poser problème même quand une commune n’a pas une population très faible.

À examiner : Trouver une comparaison documentée de communes pour confirmer cet angle, au-delà de la politique ministérielle.

Sources : [EXTRAIT_RECHERCHE](https://sante.gouv.fr/grands-dossiers/un-meilleur-acces-aux-soins-pour-tous-sur-le-territoire/article/pacte-de-lutte-contre-les-deserts-medicaux-151-zones-prioritaires-identifiees) — Répartition insuffisante des professionnels, sans équivalence mécanique avec la population.

### 35. metropolisation-fonctions-commandement-reponse-courte

Géographie ; niveau 2 ; [metropolisation-fonctions-commandement-reponse-courte](propositions/lot-009-geographie-reliefs-frontieres-territoires.json).

Comment appelle-t-on une grande ville qui concentre des activités et exerce une influence sur un territoire ?

À examiner : Ajouter une source définissant spécifiquement métropole ; distinguer le sens géographique du statut administratif français.

Sources : [EXTRAIT_RECHERCHE](https://geoconfluences.ens-lyon.fr/glossaire/metropolisation/%40%40openPDF?id=metropolisation&uid=9c233fadbb2a5784750f7042fe106f38) — Concept de métropole à distinguer de métropolisation ; définition spécifique à compléter.

### 36. mondialisation-flux-reseaux-reponse-courte

Géographie ; niveau 3 ; [mondialisation-flux-reseaux-reponse-courte](propositions/lot-010-geographie-reseaux-ressources-risques.json).

Quel terme économique désigne une situation où un pays cherche à satisfaire ses besoins sans échanges avec l’extérieur ?

À examiner : Une politique protectionniste peut conserver des échanges ; vérifier le terme autarcie dans une source dédiée.

Sources : [EXTRAIT_RECHERCHE](https://www.imf.org/en/publications/fandd/issues/2024/06/b2b-globalization-today-adam-jakubik-and-elizabeth-van-heuvelen) — La source traite l’intégration économique ; définition spécifique de l’autarcie à compléter.

### 37. nil-direction-vf

Géographie ; niveau 2 ; [nil-direction-vf](propositions/lot-010-geographie-reseaux-ressources-risques.json).

Dans son parcours du Soudan vers l’Égypte, le Nil coule globalement vers le nord.

À examiner : La page du delta ne détaille pas le parcours soudanais : revoir l’itinéraire sur une carte institutionnelle.

Sources : [EXTRAIT_RECHERCHE](https://modis.gsfc.nasa.gov/gallery/individual.php?db_date=2021-05-26) — Le delta au nord de l’Égypte est l’aboutissement du fleuve.

### 38. pib-par-habitant-limites-qcm

Géographie ; niveau 2 ; [pib-par-habitant-limites-qcm](propositions/lot-010-geographie-reseaux-ressources-risques.json).

Pour obtenir un PIB par habitant, par quoi divise-t-on le PIB du pays ?

À examiner : La page de données ouverte n’affiche pas la formule ; contrôler les métadonnées détaillées.

Sources : [PAGE_CONSULTEE](https://data.worldbank.org/indicator/NY.GDP.PCAP.CD) — Indicateur PIB par habitant ; métadonnées de calcul à compléter.

### 39. ressources-renouvelables-non-renouvelables-qcm

Géographie ; niveau 2 ; [ressources-renouvelables-non-renouvelables-qcm](propositions/lot-010-geographie-reseaux-ressources-risques.json).

Une forêt se reconstitue après une coupe si on lui en laisse le temps. Comment qualifie-t-on alors cette ressource ?

À examiner : Référence du catalogue repérée, non réouverte dans ce lot ; vérification primaire du rythme de régénération requise.

Sources : [ACCES_REFUSE](https://www.britannica.com/science/renewable-resource) — Tentative de consultation sans contenu accessible ; la définition n’est pas déclarée vérifiée par cette page.

### 40. ressources-renouvelables-non-renouvelables-vrai-faux

Géographie ; niveau 2 ; [ressources-renouvelables-non-renouvelables-vrai-faux](propositions/lot-010-geographie-reseaux-ressources-risques.json).

Une ressource renouvelable peut être épuisée localement si on la prélève plus vite qu’elle ne se reconstitue.

À examiner : Ne pas déclarer la page consultée ; source institutionnelle sur la surexploitation à ajouter.

Sources : [ACCES_REFUSE](https://www.britannica.com/science/renewable-resource) — Tentative de consultation sans contenu accessible ; la définition n’est pas déclarée vérifiée par cette page.

### 41. ressources-renouvelables-non-renouvelables-reponse-courte

Géographie ; niveau 2 ; [ressources-renouvelables-non-renouvelables-reponse-courte](propositions/lot-010-geographie-reseaux-ressources-risques.json).

Quel combustible fossile liquide est raffiné notamment pour produire de l’essence et du gazole ?

À examiner : Source lue sur le bouquet énergétique ; vérifier séparément formation et raffinage.

Sources : [PAGE_CONSULTEE](https://www.notre-environnement.gouv.fr/actualites/breves/article/l-energie-en-france-et-dans-le-monde-deux-bouquets-bien-differents) — Le pétrole est classé comme fossile ; formation et raffinage à compléter par une source dédiée.

### 42. tourisme-masse-impacts-territoires-qcm

Géographie ; niveau 1 ; [tourisme-masse-impacts-territoires-qcm](propositions/lot-011-fin-geographie-entree-sciences.json).

Une station balnéaire reçoit de très nombreux visiteurs aux mêmes périodes. De quel type de tourisme parle-t-on ?

À examiner : Page institutionnelle inaccessible ; confirmer le périmètre exact de tourisme de masse.

Sources : [ACCES_REFUSE](https://www.unwto.org/fr/press-release/2018-09-17/un-nouveau-rapport-de-l-omt-pour-maitriser-l-impact-du-tourisme-dans-les-vi) — Référence ONU Tourisme sur la gestion des fortes fréquentations ; accès refusé.

### 43. tourisme-masse-impacts-territoires-reponse-courte

Géographie ; niveau 3 ; [tourisme-masse-impacts-territoires-reponse-courte](propositions/lot-011-fin-geographie-entree-sciences.json).

Quel mot désigne une fréquentation touristique excessive qui dégrade la vie des habitants ou l’expérience des visiteurs ?

À examiner : Définition ONU Tourisme non accessible ici ; vérifier la distinction avant validation.

Sources : [ACCES_REFUSE](https://www.unwto.org/fr/press-release/2018-09-17/un-nouveau-rapport-de-l-omt-pour-maitriser-l-impact-du-tourisme-dans-les-vi) — Définition du surtourisme à confirmer dans le rapport associé.

### 44. transition-demographique-mortalite-vf

Géographie ; niveau 3 ; [transition-demographique-mortalite-vf](propositions/lot-011-fin-geographie-entree-sciences.json).

Dans le modèle classique, la population peut augmenter vite lorsque les décès diminuent avant les naissances.

À examiner : Le lexique consulté donne les régimes de départ et d’arrivée ; compléter la source sur le décalage classique.

Sources : [PAGE_CONSULTEE](https://www.ined.fr/fr/lexique/transition-demographique) — Évolution entre régimes à forte et faible mortalité/fécondité ; détail du décalage à relire.

### 45. urbanisation-geographie-humaine-vf

Géographie ; niveau 3 ; [urbanisation-geographie-humaine-vf](propositions/lot-011-fin-geographie-entree-sciences.json).

Les pays n’utilisent pas tous les mêmes critères pour définir une ville.

À examiner : Consulter le manuel sur une plateforme institutionnelle accessible avant validation.

Sources : [ACCES_REFUSE](https://unhabitat.org/applying-the-degree-of-urbanisation-a-methodological-manual-to-define-cities-towns-and-rural-areas) — Méthode internationale pour comparer les espaces ; source non accessible dans ce lot.

### 46. urbanisation-geographie-humaine-short

Géographie ; niveau 2 ; [urbanisation-geographie-humaine-short](propositions/lot-011-fin-geographie-entree-sciences.json).

Quel terme désigne le départ durable d’habitants des campagnes vers les villes ?

À examiner : Document consulté en extrait indexé ; lecture complète souhaitée avant validation humaine.

Sources : [EXTRAIT_RECHERCHE](https://www.ined.fr/fichier/s_rubrique/211/chronicmondef.en.pdf) — Section Urbanisation et exode rural : migrations des campagnes vers les villes ; autres causes de croissance urbaine.

### 47. bacteries-virus-differences-reponse-courte

Sciences ; niveau 2 ; [bacteries-virus-differences-reponse-courte](propositions/lot-012-sciences-matiere-vivant-energie.json).

Quel nom donne-t-on à la cellule qu’un virus infecte et utilise pour produire de nouveaux virus ?

À examiner : Référence NCBI inaccessible ; seconde source de virologie requise.

Sources : [ACCES_REFUSE](https://pmc.ncbi.nlm.nih.gov/articles/PMC7123905/) — Chapitre de virologie repéré ; lecture bloquée par une vérification de navigateur.

### 48. conservation-energie-transformation-short

Sciences ; niveau 4 ; [conservation-energie-transformation-short](propositions/lot-012-sciences-matiere-vivant-energie.json).

Pour faire un bilan, on imagine une boîte qui n’échange ni matière ni énergie avec l’extérieur. Comment qualifie-t-on ce système ?

À examiner : Ajouter une référence thermodynamique sur isolé/fermé/adiabatique ; ces trois notions ne sont pas synonymes.

Sources : [PAGE_CONSULTEE](https://www.eia.gov/energyexplained/what-is-energy/laws-of-energy.php) — Conservation de l’énergie ; définition du système isolé à compléter.

### 49. ph-logarithmique-qcm

Sciences ; niveau 4 ; [ph-logarithmique-qcm](propositions/lot-012-sciences-matiere-vivant-energie.json).

Quand le pH baisse d’une unité, par quel facteur l’activité des ions hydrogène est-elle multipliée ?

À examiner : Définition repérée dans l’extrait IUPAC, PDF inaccessible ; consulter le texte complet et sa convention d’activité.

Sources : [EXTRAIT_RECHERCHE](https://goldbook.iupac.org/terms/view/P04524/PDF) — Définition logarithmique du pH en fonction de l’activité des ions hydrogène.

### 50. ph-echelle-lineaire-vf

Sciences ; niveau 3 ; [ph-echelle-lineaire-vf](propositions/lot-012-sciences-matiere-vivant-energie.json).

À température identique, une solution de pH 3 est moins acide qu’une solution de pH 4.

À examiner : Accès complet IUPAC indisponible ; la relation doit rester exprimée en activité.

Sources : [EXTRAIT_RECHERCHE](https://goldbook.iupac.org/terms/view/P04524/PDF) — Relation logarithmique inverse entre pH et activité.

### 51. ph-ion-short

Sciences ; niveau 4 ; [ph-ion-short](propositions/lot-012-sciences-matiere-vivant-energie.json).

Selon la définition du pH, de quels ions positifs mesure-t-on l’activité ? Donne leur nom ou leur symbole.

À examiner : Définition en activité ; convention des ions hydratés et accès complet IUPAC à relire avant validation.

Sources : [EXTRAIT_RECHERCHE](https://goldbook.iupac.org/terms/view/P04524/PDF) — Le pH est défini par l’activité des ions hydrogène positifs.

### 52. empreinte-carbone-cycle-vie-reponse-courte

Sciences ; niveau 3 ; [empreinte-carbone-cycle-vie-reponse-courte](propositions/lot-012-sciences-matiere-vivant-energie.json).

Sur un bilan climatique, on lit « 12 kg CO2e ». Que signifie l’abréviation CO2e ?

À examiner : Ajouter une source explicite sur le sens de CO2e et l’horizon temporel ; les unités sans préfixe kg sont admises ici.

Sources : [PAGE_CONSULTEE](https://batizoom.ademe.fr/chiffres-cles/emissions-de-ges) — Emploi de MtCO2eq pour les émissions ; définition détaillée à compléter.

### 53. reactions-chimiques-conservation-masse-vrai-faux

Sciences ; niveau 3 ; [reactions-chimiques-conservation-masse-vrai-faux](propositions/lot-014-sciences-osmose-evolution-lumiere.json).

Une réaction peut sembler faire perdre de la masse si un gaz s’échappe d’un récipient ouvert.

À examiner : Le chapitre ouvert doit être complété par un exemple pesé avec dégagement gazeux ; ne pas assimiler récipient ouvert et destruction de masse.

Sources : [PAGE_CONSULTEE](https://openstax.org/books/chemistry-atoms-first-2e/pages/7-1-writing-and-balancing-chemical-equations) — Conservation dans le bilan chimique ; cas ouvert à compléter par une source expérimentale.

### 54. relativite-restreinte-espace-temps-reponse-courte

Sciences ; niveau 4 ; [relativite-restreinte-espace-temps-reponse-courte](propositions/lot-014-sciences-osmose-evolution-lumiere.json).

Deux observateurs inertiels mesurent la vitesse de la lumière dans le vide. Leurs résultats sont-ils identiques ou différents ?

À examiner : La cible courte reformule un postulat ; explorer une conséquence supplémentaire après revue pour ne pas trop recouvrir le pilote avancé.

Sources : [PAGE_CONSULTEE](https://www.einstein-online.info/en/speed_of_light/) — Même vitesse de la lumière pour chaque observateur inertiel.

### 55. selection-naturelle-evolution-reponse-courte

Sciences ; niveau 4 ; [selection-naturelle-evolution-reponse-courte](propositions/lot-014-sciences-osmose-evolution-lumiere.json).

Quel nom donne-t-on à une forte réduction de population qui ne laisse qu’un petit échantillon de sa diversité génétique ?

À examiner : Ajouter une source spécifique au bottleneck ; l’énoncé vise la réduction et pas seulement son effet de dérive.

Sources : [PAGE_CONSULTEE](https://www.genome.gov/genetics-glossary/Genetic-Drift) — La page définit la dérive et la perte de variation ; goulot spécifique à documenter.

### 56. spectre-visible-oeil-vf

Sciences ; niveau 2 ; [spectre-visible-oeil-vf](propositions/lot-014-sciences-osmose-evolution-lumiere.json).

L’œil humain voit directement les infrarouges émis par un objet tiède.

À examiner : Ajouter une source spécifique aux caméras thermiques pour l’exemple de correction.

Sources : [PAGE_CONSULTEE](https://science.nasa.gov/ems/09_visiblelight/) — Limites spectrales de la vision humaine ; application caméra thermique à croiser avec NASA infrarouge.

### 57. vaccins-memoire-immunitaire-reponse-courte

Sciences ; niveau 2 ; [vaccins-memoire-immunitaire-reponse-courte](propositions/lot-015-sciences-mesures-decouvertes-sante.json).

Quel mot désigne une dose vaccinale ultérieure destinée à entretenir ou renforcer une protection déjà amorcée ?

À examiner : Le texte lu décrit plusieurs doses sans distinguer explicitement primovaccination et rappel ; une définition institutionnelle précise du rappel doit compléter la source.

Sources : [PAGE_CONSULTEE](https://www.who.int/news-room/feature-stories/detail/how-do-vaccines-work) — Certaines vaccinations demandent plusieurs doses pour anticorps durables et cellules mémoire.

### 58. arcs-voutes-architecture-romaine-qcm

Arts & Culture ; niveau 4 ; [arcs-voutes-architecture-romaine-qcm](propositions/lot-016-arts-recits-monuments-scene.json).

Deux voûtes en berceau, chacune en forme de demi-cylindre, se croisent à angle droit. Quel type de voûte obtient-on ?

À examiner : La page de référence ne s’ouvre pas. Confirmer la terminologie et le mécanisme auprès d’une source de construction patrimoniale accessible avant validation.

Sources : [ACCES_REFUSE](https://smarthistory.org/roman-architecture/) — Définition de la voûte d’arêtes à confirmer ; accès automatisé refusé.

### 59. arcs-voutes-architecture-romaine-vrai-faux

Arts & Culture ; niveau 3 ; [arcs-voutes-architecture-romaine-vrai-faux](propositions/lot-016-arts-recits-monuments-scene.json).

Dans un arc de pierre, les charges sont transmises vers les appuis situés de chaque côté.

À examiner : La page de référence ne s’ouvre pas. Confirmer la terminologie et le mécanisme auprès d’une source de construction patrimoniale accessible avant validation.

Sources : [ACCES_REFUSE](https://smarthistory.org/roman-architecture/) — Transmission des charges d’un arc à ses appuis, à documenter dans une source accessible.

### 60. brecht-distanciation-theatrale-reponse-courte

Arts & Culture ; niveau 4 ; [brecht-distanciation-theatrale-reponse-courte](propositions/lot-016-arts-recits-monuments-scene.json).

Quel dramaturge allemand a écrit Mère Courage et ses enfants ?

À examiner : La transcription relie explicitement la pièce et Brecht mais ne présente pas une notice bibliographique d’auteur ; ajouter cette notice avant validation du changement de cible.

Sources : [PAGE_CONSULTEE](https://bam.files.bbci.co.uk/bam/live/content/zy4yvcw/transcript) — Transcription consacrée à une mise en scène de Mère Courage et à la théorie de Brecht.

### 61. courant-conscience-modernisme-vf

Arts & Culture ; niveau 3 ; [courant-conscience-modernisme-vf](propositions/lot-017-arts-litteratures-images-musique.json).

Le courant de conscience est notamment associé aux romans modernistes du XXe siècle.

À examiner : L’exemple et sa date sont vérifiés ; compléter la source par une histoire du modernisme pour étayer la caractérisation du mouvement.

Sources : [PAGE_CONSULTEE](https://www.penguinrandomhouse.com/the-read-down/stream-of-consciousness-novels/) — Mrs Dalloway et autres exemples de narration du courant de conscience.

### 62. fugue-voix-sujet-musical-reponse-courte

Arts & Culture ; niveau 4 ; [fugue-voix-sujet-musical-reponse-courte](propositions/lot-017-arts-litteratures-images-musique.json).

Dans le vocabulaire de la fugue, quel nom précis donne-t-on au thème principal repris par les différentes voix ?

À examiner : La question de vocabulaire reste proche du QCM pilote sur la reprise du thème. Valider l’intérêt de conserver ce troisième angle ou proposer un exemple d’œuvre.

Sources : [PAGE_CONSULTEE](https://www.laphil.com/works/grosse-fuge-op-133) — Notice : main subject et lignes musicales dérivées du même sujet.

### 63. gamelan-indonesien-rythmes-instruments-reponse-courte

Arts & Culture ; niveau 2 ; [gamelan-indonesien-rythmes-instruments-reponse-courte](propositions/lot-017-arts-litteratures-images-musique.json).

Dans quel pays se trouvent Java et Bali, deux îles célèbres pour leurs traditions de gamelan ?

À examiner : La page UNESCO complète oppose un contrôle automatisé ; le pays est attesté en extrait, mais la répartition détaillée Java/Bali doit être confirmée dans le dossier accessible.

Sources : [EXTRAIT_RECHERCHE](https://ich.unesco.org/en/RL/gamelan-01607) — Pays de l’élément patrimonial : Indonésie.

### 64. mahabharata-epopee-indienne-vrai-faux

Arts & Culture ; niveau 3 ; [mahabharata-epopee-indienne-vrai-faux](propositions/lot-017-arts-litteratures-images-musique.json).

La rivalité entre les Pandava et leurs cousins les Kaurava est au centre du Mahabharata.

À examiner : Le dialogue et les deux armées sont attestés dans la préface ; une source muséale sur les deux branches cousines doit être jointe, repérée dans The Gods of War du Met mais non relue intégralement.

Sources : [EXTRAIT_RECHERCHE](https://www.gutenberg.org/cache/epub/2388/pg2388-images.html) — Préface : bataille entre les armées des Kaurava et des Pandava.

### 65. montage-langage-cinematographique-vf

Arts & Culture ; niveau 2 ; [montage-langage-cinematographique-vf](propositions/lot-018-arts-scene-images-musique.json).

Une ellipse au cinéma permet de passer à un moment ultérieur du récit sans montrer toute la durée écoulée.

À examiner : La définition de l’ellipse n’apparaît pas dans les passages lus ; joindre une source de vocabulaire filmique précise avant validation.

Sources : [PAGE_CONSULTEE](https://upopi.ciclic.fr/vocabulaire/file/sceance-9/Seance9ConceptionsDuMontage.pdf) — La source consultée porte sur les conceptions du montage ; la définition spécifique de l’ellipse reste à documenter.

### 66. odyssee-auteur-short

Arts & Culture ; niveau 2 ; [odyssee-auteur-short](propositions/lot-018-arts-scene-images-musique.json).

À quel poète grec attribue-t-on traditionnellement L’Odyssée ?

À examiner : La notice confirme l’attribution, mais compléter la source sur la formation orale et la question homérique avant validation de la nuance historique.

Sources : [PAGE_CONSULTEE](https://classics.mit.edu/Homer/odyssey.1.i.html) — Le texte est présenté sous le nom Homer ; attribution traditionnelle.

### 67. racines-blues-histoire-musicale-vf

Arts & Culture ; niveau 3 ; [racines-blues-histoire-musicale-vf](propositions/lot-019-arts-traditions-patrimoine-creation.json).

La grille de douze mesures est une forme courante du blues.

À examiner : La source indexée atteste la forme dominante ; joindre un exemple documenté d’autre longueur avant validation de la dernière précision.

Sources : [EXTRAIT_RECHERCHE](https://www.loc.gov/collections/songs-of-america/articles-and-essays/musical-styles/popular-songs-of-the-day/blues/) — La forme de douze mesures est présentée comme dominante.

### 68. theatre-nogaku-noh-kyogen-vf

Arts & Culture ; niveau 3 ; [theatre-nogaku-noh-kyogen-vf](propositions/lot-019-arts-traditions-patrimoine-creation.json).

Le kyôgen est une forme de théâtre du nôgaku qui fait une large place au dialogue comique.

À examiner : Le site UNESCO bloque l’ouverture complète ; l’extrait lu atteste les deux formes mais ne suffit pas seul pour tous les détails de leur contraste.

Sources : [EXTRAIT_RECHERCHE](https://ich.unesco.org/en/RL/nogaku-00012) — Deux formes nô et kyôgen ; caractère comique et dialogué du kyôgen à confirmer sur le dossier complet.

### 69. administration-prefet-maire-reponse-courte

Politique & Institutions ; niveau 3 ; [administration-prefet-maire-reponse-courte](propositions/lot-020-institutions-vie-locale-europe-onu.json).

Quel type d’acte un maire prend-il, par exemple, pour réglementer localement le stationnement ?

À examiner : La nature de l’acte est vérifiée ; joindre le texte précis sur la police du stationnement avant validation de cet exemple.

Sources : [PAGE_CONSULTEE](https://www.collectivites-locales.gouv.fr/connaitre-les-acteurs-et-les-institutions/elus-locaux/le-maire/le-maire-chef-de-ladministration-municipale) — Décisions du maire formalisées notamment par arrêtés.

### 70. article61-institution-short

Politique & Institutions ; niveau 3 ; [article61-institution-short](propositions/lot-020-institutions-vie-locale-europe-onu.json).

Quelle institution française contrôle une loi à la demande de parlementaires avant sa promulgation ?

À examiner : Le vrai/faux nomme déjà le Conseil constitutionnel. Choisir un autre angle avant validation finale de cette fiche, sans réécrire la proposition pilote.

Sources : [EXTRAIT_RECHERCHE](https://qpc360.conseil-constitutionnel.fr/constitution-4-octobre-1958) — Institution et contrôle de l’article 61.

### 71. declaration-universelle-droits-homme-vf

Politique & Institutions ; niveau 4 ; [declaration-universelle-droits-homme-vf](propositions/lot-021-institutions-droits-democratie-justice.json).

La Déclaration universelle a inspiré des traités qui imposent des obligations juridiques à leurs États parties.

À examiner : La distinction est étayée par l’extrait institutionnel, mais le statut juridique détaillé de la Déclaration doit être relu dans le document complet avant validation.

Sources : [EXTRAIT_RECHERCHE](https://www.ohchr.org/Documents/Publications/FactSheet15rev.1fr.pdf) — Présentation de la Déclaration et des pactes adoptés en 1966, instruments conventionnels.

### 72. democratie-representative-principes-reponse-courte

Politique & Institutions ; niveau 1 ; [democratie-representative-principes-reponse-courte](propositions/lot-021-institutions-droits-democratie-justice.json).

Quel rendez-vous démocratique permet aux citoyens de choisir leurs représentants par le vote ?

À examiner : La procédure de choix reste très proche du QCM. Remplacer par un angle sur le mandat ou l’alternance après vérification d’une source précise.

Sources : [PAGE_CONSULTEE](https://www.coe.int/fr/web/compasito/democratic-citizenship) — Élection libre et équitable des représentants.

### 73. droits-fondamentaux-conventions-qcm

Politique & Institutions ; niveau 3 ; [droits-fondamentaux-conventions-qcm](propositions/lot-021-institutions-droits-democratie-justice.json).

Selon la Convention relative aux droits de l’enfant, quelle considération doit être primordiale dans les décisions qui concernent un enfant ?

À examiner : Remplacement proposé à valider humainement ; nouvelle connaissance et correspondance versionnée nécessaires, sans transfert automatique des acquis historiques.

Sources : [PAGE_CONSULTEE](https://www.unicef.org/fr/convention-droits-enfant/texte-convention) — Article 3 : intérêt supérieur de l’enfant comme considération primordiale.

### 74. droits-fondamentaux-conventions-vrai-faux

Politique & Institutions ; niveau 3 ; [droits-fondamentaux-conventions-vrai-faux](propositions/lot-021-institutions-droits-democratie-justice.json).

La Convention relative aux droits de l’enfant prévoit que l’enfant capable de discernement puisse exprimer son opinion sur les questions qui le concernent.

À examiner : Remplacement proposé à valider humainement ; nouvelle connaissance et correspondance versionnée nécessaires, sans transfert automatique des acquis historiques.

Sources : [PAGE_CONSULTEE](https://www.unicef.org/fr/convention-droits-enfant/texte-convention) — Article 12 : expression libre de l’enfant capable de discernement, âge et maturité.

### 75. droits-fondamentaux-conventions-reponse-courte

Politique & Institutions ; niveau 2 ; [droits-fondamentaux-conventions-reponse-courte](propositions/lot-021-institutions-droits-democratie-justice.json).

Quel âge limite définit en principe l’enfance dans la Convention relative aux droits de l’enfant, sauf majorité légale atteinte plus tôt ?

À examiner : Remplacement proposé à valider humainement ; nouvelle connaissance et correspondance versionnée nécessaires, sans transfert automatique des acquis historiques.

Sources : [PAGE_CONSULTEE](https://www.unicef.org/fr/convention-droits-enfant/texte-convention) — Article premier : moins de dix-huit ans sauf majorité atteinte plus tôt.

### 76. justice-judiciaire-administrative-qcm

Politique & Institutions ; niveau 3 ; [justice-judiciaire-administrative-qcm](propositions/lot-021-institutions-droits-democratie-justice.json).

Une mairie refuse votre permis de construire. Quel tribunal peut en principe examiner votre contestation de cette décision administrative ?

À examiner : L’organisation des juridictions est vérifiée ; ajouter la source Service-Public ou Conseil d’État spécifique au refus de permis de construire.

Sources : [EXTRAIT_RECHERCHE](https://www.justice.gouv.fr/sites/default/files/2024-09/Guide_justice_des_mineurs.pdf) — Ordre administratif et tribunaux administratifs dans l’organisation de la justice.

### 77. partis-politiques-fonctions-qcm

Politique & Institutions ; niveau 2 ; [partis-politiques-fonctions-qcm](propositions/lot-022-institutions-medias-parlements-controles.json).

Une organisation réunit des militants autour d’un programme et présente des candidats pour exercer le pouvoir. De quoi s’agit-il ?

À examiner : Ouverture de la référence Légifrance refusée (403). Compléter par une page officielle accessible sur les fonctions des partis avant validation.

Sources : [ACCES_REFUSE](https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000571356/) — Article 4 : partis concourant à l’expression du suffrage.

### 78. article21-dirige-gouvernement-qcm

Politique & Institutions ; niveau 3 ; [article21-dirige-gouvernement-qcm](propositions/lot-022-institutions-medias-parlements-controles.json).

Quels trois groupes participent au fonctionnement tripartite de l’Organisation internationale du travail ?

À examiner : Remplacement de connaissance proposé, non approuvé ; créer une correspondance versionnée sans transférer les maîtrises de l’ancienne fiche.

Sources : [PAGE_CONSULTEE](https://www.ilo.org/about-ilo) — Seule agence onusienne tripartite ; gouvernements, employeurs et travailleurs.

### 79. article21-execution-lois-vf

Politique & Institutions ; niveau 3 ; [article21-execution-lois-vf](propositions/lot-022-institutions-medias-parlements-controles.json).

L’Organisation internationale du travail existe depuis 1919, donc avant la création de l’ONU.

À examiner : Remplacement de connaissance proposé, non approuvé ; créer une correspondance versionnée sans transférer les maîtrises de l’ancienne fiche.

Sources : [PAGE_CONSULTEE](https://www.ilo.org/about-ilo) — L’OIT rassemble ses acteurs depuis 1919 ; origine après la Première Guerre mondiale.

### 80. article21-numero-short

Politique & Institutions ; niveau 2 ; [article21-numero-short](propositions/lot-022-institutions-medias-parlements-controles.json).

Dans quelle ville suisse se trouve le siège de l’Organisation internationale du travail ?

À examiner : Remplacement de connaissance proposé, non approuvé ; créer une correspondance versionnée sans transférer les maîtrises de l’ancienne fiche.

Sources : [EXTRAIT_RECHERCHE](https://www.ilo.org/regions-and-countries/europe-and-central-asia/switzerland) — Siège de l’OIT à Genève.

### 81. service-public-principes-reponse-courte

Politique & Institutions ; niveau 2 ; [service-public-principes-reponse-courte](propositions/lot-023-institutions-fin-et-economie-echanges.json).

Quel principe demande à un service public de traiter de la même façon les usagers placés dans une situation comparable ?

À examiner : La source vérifie le principe ; étayer précisément les conditions juridiques des différences de traitement avant validation.

Sources : [EXTRAIT_RECHERCHE](https://www.vie-publique.fr/files/rapport/pdf/014000018.pdf) — Égalité d’accès et de traitement.

### 82. bien-public-non-rival-non-excluable-short

Économie ; niveau 3 ; [bien-public-non-rival-non-excluable-short](propositions/lot-024-economie-echanges-choix-biens-collectifs.json).

En économie, quel nom donne-t-on à une personne qui bénéficie d’un bien collectif tout en laissant les autres supporter son financement ?

À examiner : Le financement du bien est déjà testé dans le vrai/faux ; comparer l’intérêt d’un autre angle avant validation.

Sources : [EXTRAIT_RECHERCHE](https://www.imf.org/en/Publications/fandd/issues/2021/12/global-public-goods-chin-basics) — Free rider problem.

### 83. cout-opportunite-meilleure-alternative-short

Économie ; niveau 3 ; [cout-opportunite-meilleure-alternative-short](propositions/lot-024-economie-echanges-choix-biens-collectifs.json).

On ne veut pas quitter un spectacle décevant parce que le billet, non remboursable, est déjà payé. Comment appelle-t-on ce coût passé que la décision ne peut plus récupérer ?

À examiner : Angle utile mais ajouter une source directe sur les coûts irrécupérables avant validation.

Sources : [EXTRAIT_RECHERCHE](https://books.core-econ.org/the-economy-v1/book/text/03.html) — Choix économique et coûts ; la définition précise de sunk cost doit être ajoutée à cette référence.

### 84. croissance-developpement-difference-reponse-courte

Économie ; niveau 3 ; [croissance-developpement-difference-reponse-courte](propositions/lot-024-economie-echanges-choix-biens-collectifs.json).

Comment nomme-t-on le PIB corrigé des variations de prix : le PIB nominal ou le PIB réel ?

À examiner : Même distinction réel/prix dans le vrai/faux ; rechercher un autre angle si cette proximité nuit à l’intérêt du jeu.

Sources : [EXTRAIT_RECHERCHE](https://www.insee.fr/fr/statistiques/fichier/2549709/Insee-En-Bref-PIB-vFR-Interactif.pdf) — PIB en volume, hors variation des prix.

### 85. croissance-extensive-intensive-reponse-courte

Économie ; niveau 3 ; [croissance-extensive-intensive-reponse-courte](propositions/lot-025-economie-croissance-prix-fiscalite.json).

Quel terme désigne les équipements durables utilisés pour produire, comme les machines et les bâtiments d’une usine ?

À examiner : Ajouter une source définissant explicitement capital physique et l’équivalent capital technique.

Sources : [EXTRAIT_RECHERCHE](https://www.citeco.fr/IMG/pdf/Dossier_de_presse_Krach_boom_mue.pdf) — Facteurs de production et capital.

### 86. cycle-economique-recession-reponse-courte

Économie ; niveau 3 ; [cycle-economique-recession-reponse-courte](propositions/lot-025-economie-croissance-prix-fiscalite.json).

Dans les cycles économiques, comment appelle-t-on le point le plus bas de l’activité avant qu’elle ne reparte : un pic ou un creux ?

À examiner : Compléter la référence par le passage précis définissant creux et sommet du cycle.

Sources : [EXTRAIT_RECHERCHE](https://www.imf.org/external/pubs/ft/fandd/2009/03/basics.htm) — Retournements du cycle et points bas.

### 87. deficit-public-dette-publique-vrai-faux

Économie ; niveau 3 ; [deficit-public-dette-publique-vrai-faux](propositions/lot-025-economie-croissance-prix-fiscalite.json).

Un déficit public plus faible que l’année précédente peut encore s’accompagner d’une augmentation de la dette.

À examiner : Ajouter une référence dédiée au lien entre déficit, financement et dette ; ne pas réduire la dette à la somme exacte des déficits.

Sources : [EXTRAIT_RECHERCHE](https://www.insee.fr/fr/metadonnees/definition/c1750) — Déficit annuel et financement ; lien stock-flux à documenter directement.

### 88. externalite-effet-hors-marche-short

Économie ; niveau 3 ; [externalite-effet-hors-marche-short](propositions/lot-025-economie-croissance-prix-fiscalite.json).

Comment appelle-t-on l’effet d’une activité sur des tiers qui n’est pas pris en compte dans les conditions de l’échange ?

À examiner : QCM et réponse courte ciblent la même notion ; préserver les variantes Mathis mais relire la complémentarité des formats.

Sources : [EXTRAIT_RECHERCHE](https://www.imf.org/external/pubs/ft/fandd/basics/38-externalities.htm) — Effets externes positifs ou négatifs.

### 89. mecanismes-panique-bancaire-qcm

Économie ; niveau 2 ; [mecanismes-panique-bancaire-qcm](propositions/lot-026-economie-monnaie-travail-innovation.json).

Une rumeur inquiète les clients d’une banque, qui veulent retirer leurs dépôts au même moment. Quel phénomène décrit ces retraits massifs ?

À examiner : Ajouter le passage précis définissant bank run dans une référence institutionnelle.

Sources : [EXTRAIT_RECHERCHE](https://www.bankofengland.co.uk/explainers/what-do-banks-do) — Fonction bancaire et protection des dépôts.

### 90. mecanismes-panique-bancaire-vrai-faux

Économie ; niveau 4 ; [mecanismes-panique-bancaire-vrai-faux](propositions/lot-026-economie-monnaie-travail-innovation.json).

Une banque peut posséder des actifs de valeur mais manquer de moyens de paiement immédiatement disponibles pour faire face à des retraits massifs.

À examiner : La source corrige la présentation des crédits ; compléter par une référence directe à la distinction liquidité/solvabilité.

Sources : [PAGE_CONSULTEE](https://www.bankofengland.co.uk/quarterly-bulletin/2014/q1/money-creation-in-the-modern-economy) — Création de dépôts par crédit ; les banques ne sont pas de simples intermédiaires de dépôts.

### 91. offre-demande-travail-vrai-faux

Économie ; niveau 3 ; [offre-demande-travail-vrai-faux](propositions/lot-026-economie-monnaie-travail-innovation.json).

Une entreprise peut publier une « offre d’emploi » tout en représentant, au sens économique, la demande de travail.

À examiner : Recouvrement avec le QCM à relire ; le contre-exemple lexical reste utile mais ne doit pas devenir une répétition.

Sources : [EXTRAIT_RECHERCHE](https://books.core-econ.org/the-economy-v1/book/text/09.html) — Employeurs demandeurs de travail.

### 92. offre-demande-travail-reponse-courte

Économie ; niveau 3 ; [offre-demande-travail-reponse-courte](propositions/lot-026-economie-monnaie-travail-innovation.json).

Une association qui recrute des salariés est-elle, comme une entreprise ou une administration, un employeur ou un salarié ?

À examiner : Ajouter une source française donnant explicitement l’exemple des associations et administrations employeuses.

Sources : [EXTRAIT_RECHERCHE](https://books.core-econ.org/the-economy-v1/book/text/09.html) — Demande de travail et organisations qui embauchent.

### 93. entrainement-surcharge-recuperation-qcm

Sport ; niveau 2 ; [entrainement-surcharge-recuperation-qcm](propositions/lot-028-sport-histoire-gestes-et-impacts.json).

Quelle station française a accueilli en 1924 les épreuves reconnues comme les premiers Jeux olympiques d’hiver ?

À examiner : Remplacement complet à valider humainement ; correspondance sémantique différente, sans transfert automatique des acquis.

Sources : [EXTRAIT_RECHERCHE](https://www.olympics.com.au/games/chamonix-1924/) — Chamonix 1924, premières compétitions olympiques d’hiver.

### 94. entrainement-surcharge-recuperation-vrai-faux

Sport ; niveau 3 ; [entrainement-surcharge-recuperation-vrai-faux](propositions/lot-028-sport-histoire-gestes-et-impacts.json).

En 1924, la France a accueilli les épreuves d’hiver à Chamonix et les Jeux d’été à Paris.

À examiner : Remplacement complet à valider humainement ; correspondance sémantique différente, sans transfert automatique des acquis.

Sources : [EXTRAIT_RECHERCHE](https://library.olympics.com/Default/basicfilesdownload.ashx?itemId=1002) — Archives du CIO : Chamonix et Paris en 1924.

### 95. entrainement-surcharge-recuperation-reponse-courte

Sport ; niveau 2 ; [entrainement-surcharge-recuperation-reponse-courte](propositions/lot-028-sport-histoire-gestes-et-impacts.json).

Quel sport de glace consiste à faire glisser des pierres vers une cible, avec des partenaires qui peuvent balayer devant elles ?

À examiner : Remplacement complet à valider humainement ; correspondance sémantique différente, sans transfert automatique des acquis.

Sources : [EXTRAIT_RECHERCHE](https://worldcurling.org/about/curling/) — Pierres, maison et jeu du curling.

### 96. performance-mesure-records-qcm

Sport ; niveau 2 ; [performance-mesure-records-qcm](propositions/lot-029-sport-jeux-natation-et-records.json).

Un record a été vérifié et reconnu officiellement selon les règles de sa discipline. Quel mot décrit ce statut ?

À examiner : Ajouter une source française employant explicitement homologué pour la reconnaissance officielle.

Sources : [EXTRAIT_RECHERCHE](https://worldathletics.org/disciplines/sprint/100-metres) — Conditions de validité d’un temps de 100 m.


## Limites de validation

Les exemples acceptés et refusés passent le correcteur réel, mais ne recensent pas toutes les formulations possibles. Tous les QCM doivent encore recevoir une revue humaine sémantique des réponses défendables, de la plausibilité et du niveau. Les proximités entre formats et les regroupements de sujets restent des points de revue, y compris hors des 96 réserves explicites. Les anciens ateliers pilotes affichent leurs brouillons préservés, pas automatiquement ces propositions réexaminées.

La couverture complète est un jalon éditorial. Elle ne constitue ni une nouvelle release jouable, ni une validation de progression observée, ni une autorisation de fusion ou de publication. PR #69 à maintenir Draft ; aucun accès à Supabase ou Vercel n’est autorisé à cette étape.
