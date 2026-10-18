# Culture G V3 — Rapport de chantier et couverture complète

14 octobre 2026. **Couverture éditoriale complète : 900/900 interactions examinées, 0 restantes.** Les séquences ci-dessous conservent les photographies successives ; le bilan final précise les réserves encore ouvertes. Aucune validation humaine V3 ni autorisation de publication n’en découle.

## Base et périmètre

La PR #69 est ouverte en Draft sur `content/culture-g-v3-pilote-70`. Le point de départ distant était `b471f0f162cdd9904df67841e00edfb66400c525`. `origin/main` était `85a93d5` ; ses changements de duels à 20 secondes ont été intégrés à la branche. Aucun travail d’une autre branche n’a été supprimé ou réinitialisé.

Lecture de la charte, du modèle progressif, de la revue des 70, du plan des 900, du brouillon avancé et des sept JSON pilotes. Les propositions initiales restent intactes, y compris l’atelier hors ligne de 70 questions : **cet atelier montre encore les anciens brouillons, pas les propositions réexaminées**. Pour la nouvelle revue, utiliser `propositions/` et les références de l’inventaire.

La capture éditoriale locale du 13 octobre fournit uniquement les UUID historiques, après vérification SHA-256. Elle n’est pas une photographie actuelle de production. Les 300 fichiers canoniques, les UUID/versions V1-V2 et les données joueurs sont préservés. Aucune connexion Supabase, écriture distante, migration, activation, fusion de PR ou publication Vercel n’a été réalisée pour cette séquence.

## Travail effectivement réalisé — séquence 001 (photographie des 138 premières interactions)

| Lot | Périmètre | Interactions |
| --- | --- | ---: |
| 001 | Dix sujets Histoire accessibles et les trois interactions des deux sujets avancés | 36 |
| 002 | Dix pilotes Sciences, dix Géographie et leurs quatre pilotes avancés | 24 |
| 003 | Dix pilotes Arts, dix Institutions et leurs quatre pilotes avancés | 24 |
| 004 | Dix pilotes Économie, dix Sport et leurs quatre pilotes avancés | 24 |
| 005 | Dix autres connaissances Histoire : Antiquité, Europe, croisades et décolonisation | 30 |
| Total | 70/70 propositions d’accueil et 14/14 avancées réexaminées, plus 54 compléments Histoire | 138 |

Chaque entrée conserve l’UUID et la référence V2, puis propose une question, une solution, une correction, un niveau, une décision A/B/C/D, une justification, les risques et les sources. Les réponses courtes comportent des exemples acceptés et refusés exécutés avec le correcteur réel. Les changements de solution, de type et de difficulté sont signalés.

Les niveaux avancés du pilote n’ont pas été conservés mécaniquement : reconnaître la Pax Romana ou le principe d’une fugue ne devient pas un défi expert par simple étiquette. La relativité garde un niveau 5 avec ses hypothèses ; les autres questions sont calibrées selon leur contenu. La distribution provisoire reste très orientée débutants parce que le pilote d’accueil est surreprésenté : **elle ne représente pas le futur équilibre des 900**.

Un premier doublon de connaissance est remplacé dans la proposition : `chute-empire-romain-occident` → `colisee-spectacles-romains`. La fiche `empire-romain-occident-476` garde la chute de Rome. Les trois correspondances sont explicites ; aucune identité réelle de connaissance nouvelle n’a été créée, et aucune maîtrise n’est transférée. Ce remplacement devra être relu et conçu dans le futur versionnement.

La réponse ouverte « cite un groupe exclu à Athènes » est proposée en QCM pour réduire les refus de formulations légitimes. Les changements de type/niveau demandent une conception de release V3, car les protections de staging V2 exigent actuellement leur stabilité.

## Sources et arbitrages

Les URL, faits contrôlés, dates de consultation et limites d’accès sont enregistrés par entrée. Les références incluent NASA, Inserm, CNRS, NHGRI, EPA, NOAA, USGS, Météo-France, ONU, UNESCO, institutions européennes, Louvre, Met, MoMA, BnF, Comédie-Française, CIO, IFAB et FIBA. `EXTRAIT_RECHERCHE` distingue expressément une lecture d’extrait indexé d’une consultation de page. Un document repéré n’est pas déclaré relu intégralement.

Les entrées `A_ARBITRER` restent bloquées éditorialement. L’inventaire les liste exhaustivement ; le suivi donne leur nombre actuel. Points principaux :

- Périodisation et limites de la Pax Romana ; assertion trop proche de son QCM.
- Latin médiéval ; nom actuel Istanbul éventuellement accepté dans une réponse historique ; Saint-Domingue et place de Louverture.
- Page complète sur Salamine, principe de la fugue, lumière impressionniste et cinémas régionaux indiens.
- Mercator : accès au manuel USGS refusé pendant le contrôle.
- Marathon et article 29 FIBA 2026 : ne pas présenter l’ancienne édition comme vérification de la nouvelle règle.
- Chronologie mondiale des abolitions, communiqué de Bandung, date/partition de l’Inde et forme du Colisée.
- Droit de critique et diffamation ; préciser la portée des sources juridiques.

Les autres propositions restent `A_VALIDER` : cela signifie « à relire humainement », jamais « approuvées ». Pas de nouvelle revue humaine ni de recette bêta V3 revendiquée.

## Contrôles

Après chaque lot : test V3 des références/propositions, test de qualité V2 et `git diff --check`. Les quatre premiers lots ont aussi conservé le contrôle du pilote initial ; ce contrôle ne porte pas sur ses améliorations stockées ailleurs. Le nouveau test du catalogue vérifie ces améliorations.

Contrôles relancés sur les cinq lots : validation des 300 fiches ; modèle V2 et 50 protections historiques ; qualité ; correcteur 66 cas ; tests Histoire 157, Sciences 204, Arts 308, Géographie 46 et Institutions 241 via le modèle ; planner en caractérisation et en mode strict ; confiance des KR par domaine ; diagnostics d’équivalence et deux étapes ; duels et compatibilité 20/10 secondes ; scoring de mission. Aucun test ne s’est connecté aux joueurs réels.

Le contrôle qualité du catalogue V2 donne zéro erreur, 30 avertissements et 714 informations. Ces alertes préexistantes ne sont pas une mesure de qualité des nouvelles propositions.

La simulation de politique adaptative passe séparément. Elle ne change pas la sélection réelle des questions ; voir `PROPOSITION_TECHNIQUE_PROGRESSION.md`.

Lint et TypeScript passent. Une première exécution TypeScript a trouvé une référence obsolète dans `.next/types` à une route de l’ancienne branche d’authentification ; `npx next typegen` l’a corrigée, sans modification applicative. Le lint initial des nouveaux tests a été corrigé avec des types explicites, sans désactivation de règles. Les commandes et leurs résultats sont dans `VALIDATION_SEQUENCE_001.json`.

Le contrôle `--complete` a été exécuté : il refuse explicitement 138 au lieu de 900. Ce résultat attendu démontre que la validation des lots partiels n’est pas présentée comme une validation finale.

Pas de test PostgreSQL ni de recette navigateur V3 exécuté : aucune nouvelle release jouable, logique applicative ou migration V3 n’est créée. Ces vérifications restent nécessaires sur environnement isolé lors de l’intégration ; les anciens résultats V2 ne sont pas présentés comme une recette V3.

## Travail effectivement réalisé — séquence 002

Les lots 006 et 007 ajoutent respectivement 30 et 39 interactions : empires et transmission des savoirs, puis révolutions, échanges et institutions. **Histoire atteint 135/135 interactions examinées**, sans modification du catalogue historique. Le chantier reste incomplet à 207/900.

Les deux Réformes distinguent Luther de Calvin. Le doublon des routes de la soie reçoit une proposition complète sur Marco Polo et son récit, avec trois correspondances explicites ; aucune maîtrise historique ne devra être transférée au nouveau sujet. La République romaine conserve une question experte contextualisée sur les comices centuriates. Les réponses libres évitent de redemander des noms déjà fournis dans les autres formats.

Huit nouveaux arbitrages portent notamment sur les sources accessibles seulement en extrait, la coexistence des manuscrits et imprimés, le pouvoir royal et l’étendue des routes transsahariennes. Les 20 arbitrages de départ restent inchangés. Les 28 propositions à arbitrer ne sont pas approuvées ; les autres attendent aussi une revue humaine.

Après chacun de ces deux lots : contrôle du catalogue V3, qualité V2 et vérification des espaces Git réussis. Les vérifications complètes de la séquence 001 ci-dessus restent une photographie antérieure, sans prétendre qu’elles ont toutes été relancées sur ces nouveaux lots.

Le lot 008 ajoute 31 interactions Géographie : agriculture, eau, plaques, climat et transport. Le QCM circulaire sur la désertification est réparé ; la réponse courte distingue désormais sécheresse et dégradation des terres. Les courants profonds et les gyres gardent leurs sujets distincts. Le conteneur est introduit concrètement avant le terme intermodal ; Coriolis est replacé dans le repère terrestre. Le phénomène El Niño est distingué de sa phase opposée La Niña.

Les sources NASA et NOAA permettent de vérifier l’Islande sur la dorsale et de rectifier l’image d’une île solide de déchets. Une réserve documentaire subsiste sur la description d’ensemble de la dorsale (source USGS complète inaccessible). Le catalogue atteint 238/900, avec 29 arbitrages, dont les 20 initiaux inchangés. Les tests V3 et de qualité V2 passent après ce lot. Le modèle V2 complet a aussi été relancé après l’achèvement de l’Histoire : 300 fiches, 50 protections historiques et les cinq suites de variantes réussies.

Le lot 009 ajoute 31 interactions sur le relief, les frontières, les coordonnées et les services. Les questions distinguent mix énergétique et électrique, fragmentation et déforestation, latitude et longitude, flux migratoires et bilan. Les nombres sans unité et les notations équivalentes de longitude sont acceptés et testés. Le document de voyage exclut explicitement la carte d’identité afin de cibler le passeport sans refuser une réponse légitime à un énoncé trop large.

Des réserves sont tracées sur les sources Géoconfluences inaccessibles, l’érosion himalayenne, le concept précis de métropole et l’exemple d’accès aux soins. La fiche Équateur reste à arbitrer pour la proximité de ses angles ; son compteur ne vaut pas validation éditoriale. Les contrôles V3, qualité V2 et espaces Git réussissent sur ce lot.

Le lot 010 ajoute 32 interactions : échanges mondiaux, mousson, Nil et Pacifique, indicateurs de développement, cartes, sédiments, ressources et risques. Les réponses courtes ouvrent des angles distincts : IDH, fosse des Mariannes, sédiments, lithium et Mali. Mercator conserve un sujet Expert sur la loxodromie, avec contexte et distinction explicite du trajet le plus court ; la conservation des angles locaux ne vaut pas conservation des superficies ni généralisation à Web Mercator.

Les limites d’accès aux sources sont inscrites dans chaque entrée, y compris les tentatives refusées. Les définitions précises d’autarcie, de ressource renouvelable, la formation du pétrole, les métadonnées du PIB par habitant et le parcours soudanais du Nil restent à étayer avant validation. Les propositions concernées restent à arbitrer. Tests du catalogue V3, qualité V2 et espaces Git réussis ; le compteur de 301/900 ne signifie pas que ces réserves sont levées.

Le lot 011 examine les 20 dernières interactions Géographie et sept compléments Sciences pour former un lot de 27. **Géographie atteint 126/126 interactions examinées** ; le chantier atteint 328/900. Les questions distinguent intensité locale et mesure instrumentale, urbanisation et étalement, viscosité et lave, droits économiques maritimes et liberté de navigation. La reconnaissance du sigle ZEE est ramenée au niveau 2, sans fabriquer une difficulté avancée.

Les premiers compléments Sciences préservent la dépendance du pH neutre à la température et distinguent gènes codant des protéines et ARN fonctionnels. ADN, chromosomes et double hélice sont contextualisés ; les variantes sont testées avec le correcteur réel. Les sources NHGRI et OpenStax ont été consultées. La recherche documentaire a corrigé une référence Insee erronée : le solde naturel renvoie à `c1110`, pas à `c1775`.

Les réserves sur le surtourisme, les comparaisons internationales de l’urbain et certaines étapes du modèle démographique sont maintenues. Couverture complète en Géographie ne signifie pas validation de toutes ses propositions. Tests du catalogue V3, qualité V2 et espaces Git réussis sur ce lot.

Le lot 012 ajoute 32 interactions Sciences, soit 360/900 au total. Les angles des formats sont différenciés : antibiorésistance puis sélection ; identité atomique puis charge des électrons ; catalyse, équilibre puis enzymes ; noyau puis mitochondries ; photosynthèse, stockage puis combustion. Les cellules bactériennes restent distinctes des virus et l’énergie interne de la chaleur transférée. Les exemples de réponses courtes passent avec le correcteur réel.

Les précautions du pH sont explicites : activité des ions, facteur dix, température et notation H+. L’accès IUPAC complet ayant échoué, les trois propositions avancées de cette fiche restent à arbitrer. Les références de virologie, le système isolé et la définition complète de CO2e restent aussi à compléter. Les références atomiques OpenStax ont été ouvertes et contrôlées avant le commit. Tests V3, qualité V2 et espaces Git réussis sur ce lot ; aucun contenu canonique n’a été modifié.

Le lot 013 ajoute 30 interactions Sciences : puissance et énergie, entropie, Galilée, hérédité, Newton, optique, Mercure, méthode scientifique, microbiote, mitose et ondes. Le chantier atteint 390/900 ; **510 interactions restent non examinées**. L’entropie conserve un niveau Expert avec système isolé et bilan total ; les exemples de tasse et réfrigérateur rendent accessible le transfert thermique sans l’assimiler à un vague désordre. La codominance est introduite par le groupe AB et l’action-réaction par la nage.

Les réponses courtes évitent de refaire Newton, hypothèse, microbiote et ondes électromagnétiques : elles portent sur interaction de forces, groupe témoin, fibres et photons. Les noms d’unités, les nombres sans unité et les variantes sont exécutés avec le correcteur réel. La distinction historique microbiome/microbiote demeure documentée comme réserve de terminologie, sans présenter microbiome comme un terme toujours faux. Les trois contrôles de lot passent.

Le lot 014 ajoute 30 interactions Sciences, soit 420/900. L’osmose distingue désormais la membrane, le transfert spontané sous conditions et le dessalement par osmose inverse sous pression ; cette dernière proposition est vérifiée auprès de l’USGS. Les deux photosynthèses explorent organites et dioxygène d’un côté, respiration et ATP de l’autre. Corrélation et causalité restent distinctes, comme conservation des atomes et sortie d’un gaz d’un récipient ouvert.

La sélection naturelle et la dérive gardent des angles séparés ; Darwin et Lavoisier apportent des repères de découverte. L’immunité distingue réponse adaptative, mémoire et anticorps. Restent notamment à étayer le goulot d’étranglement génétique et l’exemple de caméra thermique ; la réponse courte relativiste conserve une réserve de recouvrement avec le pilote. Les contrôles V3, qualité V2 et espaces Git passent.

Le lot 015 ajoute les 27 dernières interactions Sciences : tableau périodique, roches, cosmologie, cellules, microbes, thermodynamique, action-réaction, vaccins et métrologie. **Sciences atteint 138/138 interactions examinées** ; total **447/900**, avec 453 interactions toujours non examinées. Mendeleïev, Pasteur et le microscope apportent des repères de découverte ; le fond diffus cosmologique remplace une répétition du nom Big Bang. L’exemple camion/voiture distingue forces réciproques et accélérations différentes ; le piston précise les entrées et sorties d’énergie.

La source BIPM vérifie le mètre et la vitesse fixée de la lumière ; RSC documente le tableau et les prédictions de Mendeleïev. La question de rappel vaccinal reste à arbitrer : le texte OMS lu décrit plusieurs doses, sans définir précisément rappel par opposition à primovaccination. Les limites scientifiques et variantes des lots restent visibles par entrée.

Rectification de traçabilité du lot 014 : la tentative d’ouverture de la page USGS sur l’osmose inverse a échoué ; son contenu pertinent était disponible dans l’extrait indexé. Le champ de source est donc `EXTRAIT_RECHERCHE`, sans revendiquer de consultation complète. Cette correction n’altère aucune interaction historique.

Tests V3, qualité V2 et espaces Git passent après ce lot. Les tests transversaux relancés au checkpoint 390 passent : lint, TypeScript, pilote V3 initial, simulation séparée de politique adaptative, correcteur 66 cas et validation des 300 fiches. Le modèle V2 complet avait également passé après l’Histoire. Ces contrôles distinguent la stabilité du catalogue V2 de l’approbation humaine des propositions V3.

Le lot 016 ajoute 32 interactions Arts & Culture et porte le total à **479/900**. Les questions distinguent récit de la caverne et titre du dialogue, temple et ville à Angkor, formes architecturales et rôle des appuis, œuvre et idée, récit épique et chronique historique. Achebe est abordé par la rencontre coloniale, le point de vue et le Nigeria ; Bollywood par langue et ville. La réponse Caravage cible un tableau précisément identifié plutôt qu’un éclairage partagé par plusieurs peintres.

Les sources UNESCO, V&A, MIT, ministère italien de la Culture, Stanford, MoMA, BBC, BFI, Booker Prizes, Penguin, National Gallery et Opera Philadelphia ont été consultées sur les passages concernés. Deux mécanismes d’architecture romaine restent à arbitrer faute d’accès à leur référence ; l’attribution bibliographique de Mère Courage doit aussi recevoir une notice plus directe. Les variantes sont vérifiées par le correcteur réel. Les ajouts non étayés sur l’étymologie de Bollywood et un exemple d’air ont été retirés avant commit. Les 20 arbitrages initiaux restent inchangés.

Contrôles du catalogue V3, qualité V2 et espaces Git réussis après ce lot. Aucun fichier canonique, moteur de progression ou service hébergé modifié.

Le lot 017 ajoute 32 interactions et porte le total à **511/900**. Les trois formats explorent technique narrative, époque et autrice pour le courant de conscience ; parcours, langue et exil pour Dante ; morale, société et auteur pour Dostoïevski. L’ukiyo-e est présenté par ses sujets, son travail collectif et ses matrices de bois. Le cubisme reçoit des angles fabrication et foyer parisien ; Monet est complété par Le Havre, pour éviter les auteurs déjà donnés dans les pilotes. Léonard conserve un repère Découverte (La Joconde) et un terme avancé contextualisé (sfumato).

Le gamelan distingue ensemble, variété instrumentale et origine ; Djenné distingue matériau, entretien et localisation. Les sources UNESCO sur le gamelan opposent un contrôle automatisé : les extraits indexés sont identifiés comme tels, et la répartition Java/Bali reste à étayer. La caractérisation moderniste, le recouvrement résiduel du sujet de fugue et les liens familiaux de l’épopée indienne restent également signalés. Aucune consultation complète n’est déduite de ces extraits. La formulation comparative « autant » entre thèmes de Dostoïevski a été retirée à la relecture.

Tests V3, qualité V2 et espaces Git réussis après ce lot. La CI éditoriale a également réussi sur le checkpoint précédent `2fdb8d2`, avec PR #69 toujours Draft ; ce résultat ne vaut pas validation humaine des nouvelles propositions.

Le lot 018 ajoute 31 interactions : **542/900 examinées**. Les masques sont abordés par performance, exemple Sande et cérémonie dogon ; aucun rôle unique n’est attribué à l’ensemble du continent. Le montage traite association d’images, ellipse et assemblage ; Ciclic signale que l’expérience originelle de Koulechov est discutée, nuance conservée dans la justification. L’art islamique distingue décor non figuratif, présence de figures en contexte profane et calligraphie tracée à la main.

La Nuit étoilée explore désormais le cyprès et le contexte de création plutôt qu’une année isolée. Le jazz distingue foyer, influences et improvisation ; les périodes musicales ne sont pas présentées comme des blocs étanches. La perspective conserve Brunelleschi et les lignes fuyantes, sans affirmer que tout système de représentation possède un point unique. La relation Plaute/Molière remplace une question de synonyme arbitraire sur le petit coffre d’Harpagon ; les distracteurs du jazz sont quatre villes de Louisiane.

La source précise sur l’ellipse et l’histoire de la formation des poèmes homériques restent à compléter avant validation. Les exemples de réponses libres passent avec le correcteur ; tests V3, qualité V2 et espaces Git réussis. Aucun changement du catalogue historique ni de son moteur de progression.

Le lot 019 ajoute les 25 dernières interactions Arts : **132/132 dans ce domaine**, **567/900 au total**, 333 restantes. Les trois formats distinguent racines du blues, structure et héritage ; retour humaniste aux sources, pédagogie et Érasme ; manifeste surréaliste, imagerie et écriture automatique. SXSW conserve ses deux QCM et son vrai/faux : ville, nom complet et évolution historique remplacent une date de section isolée. L’UNESCO est distinguée du Comité qui prend les décisions d’inscription, et le périmètre culturel/naturel du patrimoine immatériel.

Le Japan Arts Council documente un défi Expert sur le mugen-nô, avec contexte dramaturgique et distinction du genzai-nô. Les angles accessibles sur le kyôgen et le Japon restent présents. Le wayang distingue rôle du dalang, marionnettes en bois/cuir et origine. Le studio Pixar documente le jalon du long métrage entièrement animé par ordinateur, sans nier les séquences et courts métrages antérieurs. La fonction du chœur a été recoupée avec ses interventions dans Œdipe roi, après remplacement des distracteurs anachroniques.

Les réserves sur d’autres longueurs de blues et sur les détails du contraste nô/kyôgen restent ouvertes ; les extraits UNESCO ne sont pas présentés comme des pages intégralement consultées. Les tests V3 et qualité V2 passent. Au checkpoint 567, lint, TypeScript et le modèle V2 complet passent aussi : 300 fiches, 50 protections historiques et sondes de mutation, Histoire 157, Sciences 204, Géographie 46, Institutions 241 et Arts 308 cas de notation. Ces résultats n’approuvent pas humainement les propositions V3. Le prochain domaine est Politique & Institutions, conformément à la reprise générée.

Le lot 020 ajoute 30 interactions Institutions : **597/900 examinées**. Les questions distinguent État et commune, nationalité et résidence, département et aide communale, initiative et adoption législative de l’UE, veto et abstention à l’ONU, Convention européenne et Union européenne. La cohabitation et l’apatridie remplacent des répétitions de numéros d’article ou de nationalité ; New York complète le vote égal déjà examiné dans le pilote. Les fractions, chiffres et variantes de noms sont vérifiés par le correcteur.

La réponse libre exigeant deux institutions européennes reçoit une proposition QCM explicite : seule la version de travail change de format, sans toucher à l’interaction canonique. Le vrai/faux associé traite désormais l’initiative citoyenne. DGCL, ONU, Conseil de l’UE, HCR, Conseil de l’Europe et GOV.UK documentent les passages concernés. Les pages constitutionnelles complètes refusant l’accès automatisé, les extraits officiels lus sont identifiés comme tels ; aucune consultation complète n’est revendiquée. L’exemple d’arrêté de stationnement et le recouvrement du nom du Conseil constitutionnel restent à arbitrer.

Tests V3, qualité V2 et espaces Git réussis après le lot. Les 20 arbitrages initiaux ne sont pas modifiés et aucun service hébergé n’est utilisé.

Le lot 021 ajoute 30 interactions : **627/900 examinées**, 273 restantes. Il distingue corruption et argent seul, déconcentration et transfert aux collectivités, représentation et participation entre les élections, coutume juridique et simple courtoisie, jugement de culpabilité et légalité de la détention. Paris remplace une nouvelle demande de l’ONU déjà citée ; la CIJ remplace un numéro d’article ; les Länder et la primauté du droit fédéral complètent l’exemple allemand. Le droit de contester un permis est replacé parmi des juridictions françaises réelles.

Une proposition de remplacement complet vise `droits-fondamentaux-conventions`, qui répétait 1948 dans deux formats et doublonnait la fiche DUDH. Les trois interactions proposent désormais la Convention relative aux droits de l’enfant, avec correspondance vers `convention-droits-enfant-1989` : intérêt supérieur, parole de l’enfant capable de discernement, limite de 18 ans avec exception légale explicite. Les trois entrées restent `A_ARBITRER`. Aucun acquis ne doit être transféré vers cette connaissance nouvelle et aucun UUID historique n’est modifié.

UNICEF, Transparency International, Conseil de l’Europe, Cornell, ONU, Bundestag et Assemblée nationale documentent les passages concernés ; les accès partiels ou refusés sont distingués. Restent notamment à étayer le statut détaillé de la DUDH et le cas précis du refus de permis ; l’angle électoral de la réponse courte sur la démocratie conserve une réserve de recouvrement. Les variantes, dont les âges avec ou sans unité, passent le correcteur réel. Tests V3, qualité V2 et espaces Git réussis après ce lot ; les 20 arbitrages initiaux restent ouverts.

Le lot 022 ajoute 30 interactions : **657/900 examinées**, 243 restantes. Il sépare pluralisme et censure préalable, lobbying et transparence du répertoire HATVP, médiation consentie et arbitrage décisionnel. La navette distingue recherche d’accord, dispositions restant en discussion et CMP ; le bicamérisme distingue nombre de chambres, pouvoirs différents et exemple du Congrès américain. La durée des mandats européens est recoupée sur le site électoral officiel après absence du passage dans la première référence.

La répétition de l’article 21 est proposée au remplacement par l’OIT et le tripartisme : acteurs du dialogue, création en 1919 et siège à Genève, vers `organisation-internationale-travail-tripartisme`. Les trois entrées restent à arbitrer et aucun acquis historique ne doit être transféré. Le défi Expert QPC conserve une distinction précise entre conformité déjà prononcée et changement pertinent de circonstances ; la réponse exigeant deux juridictions devient un QCM sur les deux voies alternatives de filtrage. Aucune modification réelle de type n’est appliquée au catalogue publié.

Les sources de procédure parlementaire, HATVP, UNESCO, Service-Public, Justice.fr, USAGov, OIT, Parlement européen et Conseil constitutionnel sont tracées. L’accès Légifrance sur les partis est refusé et cette proposition reste à arbitrer. Tests du catalogue V3, qualité V2 et espaces Git réussis après le lot ; aucune approbation des réserves initiales n’est présumée.

Le lot 023 ajoute 31 interactions : **688/900 examinées**, 212 restantes. **Institutions atteint 126/126**. Les formats différencient exemple de référendum, quinquennat, défiance constructive allemande, questions au gouvernement, types de majorité, droit local des cultes, œuvre politique et satire de Montesquieu. Les services publics explorent continuité, adaptabilité et égalité ; les institutions européennes distinguent ministres, dirigeants et vote budgétaire. La source sur les conditions exactes des différences de traitement reste à compléter.

L’Économie reprend avec sept interactions : actions et obligations, voiture d’occasion et information asymétrique, Akerlof et Ricardo. La productivité absolue n’est pas confondue avec les coûts relatifs. Les sources du Bundestag, du ministère de l’Intérieur, de la BnF, du Conseil d’État, de Consilium, du Parlement britannique, de l’AMF, du Nobel et du FMI sont tracées selon leur accès réel. Les réponses numériques et noms passent les exemples du correcteur. Tests du catalogue V3, qualité V2 et espaces Git réussis ; les 20 arbitrages initiaux restent ouverts.

Le lot 024 ajoute 30 interactions : **718/900 examinées**, 182 restantes. La seconde fiche avantage comparatif reçoit un exemple acier/chemises et la répartition des gains ; les communs distinguent rivalité, règles collectives et Ostrom. Les biens publics traitent les propriétés d’usage et le financement, sans les définir par la propriété publique. La politique monétaire précise le caractère progressif de sa transmission. Le niveau Expert sur la concurrence distingue profit économique nul et rémunération normale du capital, avec hypothèses explicites et passage CORE Econ vérifié.

Les calculs de solde, de moyenne et les propriétés du coût marginal sont relus ; un coût irrécupérable remplace une troisième définition du coût d’opportunité, avec source précise encore à compléter. Les recouvrements résiduels du passager clandestin et du PIB réel restent à arbitrer. La dimension santé du développement est recoupée avec le PNUD. Les tests V3, qualité V2 et espaces Git passent ; aucune publication n’est effectuée.

Le lot 025 ajoute 30 interactions : **748/900 examinées**, 152 restantes. Les questions distinguent production accrue par les moyens ou par leur efficacité, solde annuel et stock de dette, coût privé et coût social, inflation et désinflation, taux moyen et taux marginal. Pigou complète le mécanisme d’incitation environnementale. La règle des deux trimestres de recul du PIB reste un repère pratique de récession, sans devenir une définition universelle.

Les distracteurs fiscaux et monétaires sont remplacés par des notions comparables ; les calculs de taux moyen et d’intérêts capitalisés sont explicites et leurs variantes passent le correcteur. Les conditions de taux, frais, impôts et retraits sont précisées pour l’exemple d’épargne. Restent à compléter les références directes sur le capital physique, les creux de cycle et le lien stock-flux de dette ; la proximité résiduelle des deux questions sur l’externalité est tracée. Les tests du catalogue V3, qualité V2 et espaces Git passent après le lot. Aucun arbitrage humain n’est supposé.

Le lot 026 ajoute 31 interactions : **779/900 examinées**, 121 restantes. La monnaie distingue confiance, absence de conversion en or, formes fiduciaire/scripturale et fonctions d’usage. Les crédits sont présentés comme pouvant créer un dépôt ; le remboursement du capital est distingué des intérêts. Le récit initial de banque prêtant simplement les dépôts n’est pas repris, conformément à la Banque d’Angleterre. La distinction liquidité/solvabilité et la définition directe de panique bancaire nécessitent encore des références plus précises.

La productivité horaire reste fondée sur la valeur ajoutée en volume ; la mesure par tête apporte un autre dénominateur. Innovation de produit, de procédé et organisation sont distinguées d’après l’Insee. Les prêts à taux fixe n’évoluent pas automatiquement avec le marché ; la diversification n’est pas une garantie de gain. La confusion offre de travail/offre d’emploi est explicitée, mais sa répétition et les exemples d’employeurs non marchands restent à arbitrer. Tests du catalogue V3, qualité V2 et espaces Git réussis après le lot ; aucun contenu publié n’est modifié.

Le lot 027 ajoute 30 interactions : **809/900 examinées**, 91 restantes. **Économie atteint 126/126**. La fin du domaine distingue salaire net et coût employeur, population active et emploi, cible monétaire et horizon, nominal et réel, satisfaction totale et marginale, valeur ajoutée et bénéfice. OpenStax apporte la référence directe manquante sur l’utilité marginale. La cible de 2 % concerne la zone euro à moyen terme et ne promet pas ce taux chaque mois dans chaque pays.

Le Sport commence avec 14 interactions : tour de piste, relais, tir avant la sirène, rebond offensif, invention du basket et passeport biologique. L’édition FIBA 2024 est explicitement citée ; les articles 29.1.1 et 29.2.7 sont vérifiés dans le règlement. Les questions sur la charge ne prescrivent pas de programme individuel et ne promettent pas de supprimer le risque de blessure. La formule initiale « récupération compte autant » est retirée, faute de comparaison quantitative justifiable. Les composantes de la charge sont recoupées dans le consensus CIO. Tests V3, qualité V2 et espaces Git passent après le lot ; les arbitrages initiaux restent ouverts.

Le lot 028 ajoute 31 interactions : **840/900 examinées**, 60 restantes, toutes en Sport. Les classements du Tour distinguent temps, points et grimpeur ; l’antidopage distingue organisme, contrôles hors compétition et autorisation thérapeutique. Les filières énergétiques restent simultanées, et puissance, travail et durée ne sont pas confondus. Le nom de Fosbury n’est plus à recopier depuis l’énoncé du Fosbury Flop. Le goalball explore ballon sonore, équité des masques et effectif.

Les trois répétitions sur la récupération de la fiche `entrainement-surcharge-recuperation` sont proposées au remplacement par `jeux-hiver-chamonix-disciplines-glace` : Chamonix, calendrier de 1924 et curling. Les trois correspondances restent `A_ARBITRER` et n’autorisent aucun transfert d’acquis. La prévention de charge et le sommeil continuent à porter la récupération ailleurs dans le catalogue.

La mesure d’impact des grands événements distingue activité additionnelle, déplacement de visiteurs et héritage durable, d’après OCDE et comité olympique japonais. Les sources sportives, sanitaires et institutionnelles sont tracées par interaction avec leurs limites d’accès. Les 31 propositions passent le correcteur, le catalogue V3, les contrôles qualité V2 et les espaces Git. Aucun service hébergé, contenu historique ou moteur de progression n’est modifié.

Le lot 029 ajoute 31 interactions : **871/900 examinées**, 29 restantes. Les symboles olympiques distinguent sens, palette et concepteur ; les premiers Jeux modernes sont complétés par Coubertin et Spiridon Louis. Le marathon ne redemande plus deux fois sa distance. Le judo distingue projet éducatif, entrée olympique et Kodokan. Charlotte Cooper est décrite comme première championne **individuelle**, sans effacer les participations en équipages mixtes.

Les origines paralympiques séparent Rome, rééducation et tir à l’arc. La classification n’est pas un classement du niveau acquis par entraînement ; elle reste spécifique au sport. Les chiffres de participants divergents entre pages IPC ne sont pas repris comme questions. Les passages de natation sont vérifiés dans la version officielle FFN du règlement World Aquatics de février 2026 : nage libre seule et quatre nages, limite d’immersion, ordre individuel/relais et départ dans l’eau. Le PDF World Aquatics complet dépasse la limite de lecture de l’outil ; aucune consultation intégrale n’est revendiquée.

La performance au 100 mètres distingue victoire et validité du record au vent ; la terminologie française précise d’homologation reste à étayer. Sommeil et sport distinguent mémoire, besoins individuels et décalage horaire, sans prescription uniforme. Le correcteur réel, le catalogue V3, la qualité V2 et les espaces Git passent après le lot. Aucun arbitrage initial n’est validé automatiquement.

Le lot 030 examine les 29 dernières interactions : **900/900 examinées**, aucune restante. Il distingue hors-jeu passif et participation, ainsi que sauvetage et jeu délibéré dans un scénario Expert conforme à l’exemple IFAB. La question qui demandait un numéro de loi devient une proposition QCM explicitement signalée ; aucun type canonique ne change. La VAR conserve décision finale de l’arbitre et contrôle à distance, sans figer une ancienne liste de cas révisables.

Rugby, tennis et volley précisent les formats concernés, les barèmes, les séquences de service et l’exception du contre. La professionnalisation n’est pas une garantie de revenu suffisant : contrats et protections de maternité complètent le vocabulaire. L’inclusion est illustrée par l’accueil réel et le HandiGuide ; l’énergie par le glycogène ; les recettes par diffusion, sponsoring et billetterie. Le contrôle `--complete` passe sur les 900 propositions, avec les cinq niveaux présents dans chacun des sept domaines. Les validations transversales finales sont consignées séparément après leur exécution.

## Bilan final de la séquence 002

Depuis le commit de reprise `ed7daa7f5f3e506fbe5ae6a87331820b3f6fb2f5`, **762 interactions supplémentaires** ont été examinées dans **25 lots de 25 à 39 interactions**, avec contrôles et commits distincts. Le total atteint **900/900 sur 300 connaissances**. Les 70 pilotes d’accueil et 14 avancés sont tous référencés ; aucun UUID déjà traité n’a reçu une deuxième proposition concurrente.

La distribution estimée est **78 / 329 / 388 / 97 / 8** pour les niveaux 1 à 5. Chaque domaine conserve les cinq niveaux ; les questions Expert restent contextualisées et sourcées. La calibration n’est pas validée par des joueurs : le nombre limité de défis 5, la variété des parcours avancés et la difficulté réellement ressentie doivent être éprouvés en bêta. Le moteur de progression et les paliers réellement exposés ne changent pas.

**96 propositions restent à arbitrer**, dont les **20 initiales inchangées** ; **804 autres propositions attendent aussi une validation humaine**. La liste exhaustive, les sources, les incertitudes, les exemples et les correspondances sont dans [ARBITRAGES_REFONTE_900.md](ARBITRAGES_REFONTE_900.md) et son JSON. Les cinq lots initiaux sont comparés exactement au commit de reprise, avec seules fins de ligne neutralisées. Aucun accord humain V3 n’a été ajouté. Les cinq remplacements complets et quatre changements de format restent des propositions ; aucune maîtrise ne peut être transférée automatiquement vers une connaissance nouvelle.

Les validations finales passent : `--complete`, validation des 300 fiches canoniques, modèle V2 et ses 50 protections strictes/sondes de mutation, qualité, correcteur 66 cas, pilote initial, simulation séparée de progression, planner en caractérisation et strict, confiance par domaine, sessions (10 suites locales), diagnostics, duels (dont équivalence historique 484 cas et compatibilité 20/10 secondes), scoring de mission, lint et TypeScript. Les variantes Histoire 157, Sciences 204, Arts 308, Géographie 46 et Institutions 241 continuent de passer. Les **30 avertissements et 714 informations de qualité sont ceux de la V2 canonique**, pas un score éditorial de ces propositions. [Commandes et résultats](VALIDATION_SEQUENCE_002.json).

La CI éditoriale stricte a réussi sur `2fc449187d864f8c1042e7dc1fd4799cbcd1e5c6` : [run 38626287368](https://github.com/titiduris-boop/euresia/actions/runs/38626287368). Elle exige désormais 900 propositions, cinq niveaux par domaine, la conservation des arbitrages initiaux et la reproductibilité du suivi et de l’index de revue. Un résultat de CI reste lié à sa tête exacte ; les commits documentaires suivants sont à contrôler séparément.

Aucun fichier applicatif, contenu canonique, moteur, migration ou donnée joueur ne diffère du commit de reprise dans le périmètre de ce chantier. Pas de connexion Supabase ni d’action Vercel ; les éventuels statuts de preview automatique sont seulement lus dans GitHub. PR #69 reste Draft, sans fusion ni publication en production. PostgreSQL n’est pas exécuté (Docker absent, aucune intégration V3 créée) ; aucune base hébergée ne sert de remplacement. La recette navigateur et le build d’une release V3 restent hors périmètre tant que les propositions ne sont pas intégrées. Les sources en extrait ou inaccessibles ne sont jamais présentées comme une relecture intégrale.

## Reprise exacte

**900/900 interactions examinées, aucune interaction à découvrir.** Les 84 propositions pilotes et les compléments sont tous référencés. 96 propositions restent à arbitrer ; les autres restent à valider humainement. La couverture complète n’est ni une approbation humaine ni une recette bêta.

La prochaine étape est la revue des décisions dans `ARBITRAGES_REFONTE_900.md` et son JSON, puis la validation du style, des distracteurs et des difficultés ressenties. Les recouvrements Histoire des deux Gutenberg, routes de la soie et Réformes ont reçu des angles distincts ou une correspondance explicite dans les lots 006/007 ; leurs éventuelles réserves restent celles des entrées, sans recommencer leur audit.

Relancer `node scripts/test-culture-g-v3-catalog.mts --complete` après tout changement de proposition. Les cinq remplacements de connaissances et les changements de type, cible ou niveau restent des propositions séparées. Aucun acquis historique ne doit être transféré automatiquement.

PR #69 à conserver Draft. Aucun accès à Supabase ou Vercel, aucune migration, fusion, modification du moteur de progression ou publication n’est autorisé à cette étape.
