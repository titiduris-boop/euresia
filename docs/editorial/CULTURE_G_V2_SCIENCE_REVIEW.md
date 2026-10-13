# Eurésia — Revue Sciences V2 du 12 octobre 2026

Branche `content/culture-g-editorial-v2`, PR #64. Départ vérifié : `02a4b8bae668368f8101467c788e4833dfacd710`, 127/300 fiches et 381/900 questions réécrites. Cette reprise ajoute **45 fiches Sciences et 135 questions** : **46/46 Sciences, 172/300 fiches et 516/900 questions au total**.

La fiche `catalyseur-voie-reactionnelle-alternative` est conservée intégralement. Les 254 fiches des autres domaines sont inchangées. Les slugs, identifiants, IDs de propositions, types, niveaux, réponses canoniques et valeurs `correct` / `correct_option_id` sont conservés. Toutes les réponses libres auparavant admises restent admises. Aucun changement du moteur de notation, des fonctionnalités, de Supabase, des scores ou des données joueurs ; aucune fusion ni publication.

## Six lots éditoriaux

| Lot | Fiches | Travail principal |
| --- | ---: | --- |
| Fiches historiquement protégées | 8 | ADN double hélice, pH logarithmique, entropie, photosynthèse, révolution terrestre, sélection naturelle, spectre visible, action-réaction |
| Génétique et cellules | 8 | ADN et parenté, allèles, noyau, biodiversité, dérive génétique, photosynthèse/respiration, osmose, mitose/méiose |
| Physique dans la vie quotidienne | 8 | Gaz et piston, énergie/puissance, balle et freins, miroir et fibre optique, relativité, rayons X, lumière et mètre, Doppler |
| Microbes et immunité | 7 | Virus et cellule hôte, antibiorésistance, microbiote, immunité adaptative, vaccins, théorie microbienne, théorie cellulaire |
| Terre et découvertes spatiales | 7 | Carbone, effet de serre, empreinte carbone, marbre et métamorphisme, Big Bang, Mercure, Galilée |
| Chimie et raisonnement scientifique | 7 | Acidité, protons, bilan atomique, tableau périodique, Newton, hypothèse, corrélation |

Les trois énoncés et corrections de chaque fiche sont réécrits. Les QCM privilégient une situation ou une observation ; les vrai/faux portent sur une condition, une limite ou une confusion ; les réponses courtes demandent un nom précis, un équivalent vérifié ou un nombre. Les corrections commencent par la réponse, puis expliquent brièvement le phénomène.

La conservation des réponses canoniques impose parfois de retrouver le même terme dans le QCM et la réponse courte. Les contextes et les angles sont diversifiés, mais leur complémentarité reste à apprécier humainement. Galilée possède déjà **deux QCM et un vrai/faux**, conservés tels quels : attribution de la lunette perfectionnée, satellites de Jupiter, antériorité de l’invention.

## Protections et notation

Le manifeste `CULTURE_G_V2_HISTORICAL_SCIENCE_ALLOWLIST.json` contient les trois interactions complètes avant/après de chacune des huit fiches protégées. Il a été écrit avant l’application de leur lot. Son `before` est comparé au commit exact de départ, puis à l’état historiquement gelé après les retouches V1 et leur déduplication autorisée. Les comparateurs et les sondes de mutation non autorisée restent actifs pour les 50 fiches historiques.

`test-science-editorial-v2.mts`, intégré à `test-content-model-v2.mts`, vérifie les 45 fiches, 135 réécritures, le catalyseur inchangé, les métadonnées et toutes les anciennes réponses libres. Ses **204 cas positifs/négatifs** utilisent le correcteur réel. Les **157 cas Histoire** continuent de réussir sans modification.

Exemples : `88` est accepté pour les jours de révolution de Mercure ; `3` est accepté quand la question demande le numéro de la loi de Newton. `H+` est admis pour l’ion hydrogène, mais `OH-` et `H2` sont refusés ; `chloroplaste` n’est pas assimilé à `chlorophylle`, ni `mitose` à `méiose`. Le sigle français ADN et l’équivalent anglais DNA sont admis.

La casse et la ponctuation ne sont pas uniformément normalisées par le correcteur. `pH` peut être reconnu comme une expression structurée ; `ph` a donc été ajouté explicitement. L’interaction dont `answer_kind` vaut `unit` conserve ce paramètre : les graphies correctes `Joule`, `joule`, `J` et `le joule` sont testées, tandis que `j` et `W` sont refusés. Pour le mètre, la réponse courte demande explicitement le **nom en toutes lettres**, afin de ne pas introduire un alias `m` que le normaliseur actuel confondrait avec `M`. Aucun réglage du correcteur n’a été changé pour résoudre ces cas.

## Nuances scientifiques et ambiguïtés résolues

- **Thermodynamique** : le bilan du gaz chauffé précise l’absence d’autre échange. Les 100 joules reçus moins les 30 joules fournis au piston donnent 70 joules gagnés. Chaleur et travail sont des transferts d’énergie ; l’énergie interne est une grandeur du système. Le signe dépend de la convention et du sens du transfert, pas du seul mot « travail ».
- **Entropie** : le QCM précise un système isolé, sans échanges avec l’extérieur. L’entropie totale ne diminue pas ; la limite réversible idéale permet une valeur constante. Une diminution locale n’est pas interdite si le bilan total respecte le deuxième principe. L’entropie n’est pas réduite à une définition de « désordre ». Le mot « spontanément » et l’absence de travail distinguent une tasse qui refroidit d’un réfrigérateur.
- **pH** : la définition exacte repose sur l’**activité des ions hydrogène**, pas sur une concentration confondue avec toute quantité d’acide. Une unité correspond à un facteur dix. La neutralité à pH 7 est contextualisée à **25 °C**. Les expressions ion hydrogène / proton sont utilisées dans le contexte aqueux de la définition ; elles ne valident pas du dihydrogène moléculaire.
- **Génétique** : gène, allèle, chromosome et molécule d’ADN restent distincts. Le noyau contient la majeure partie de l’ADN dans les cellules humaines qui en possèdent un, avec une exception explicitée pour les mitochondries. La taille n’est pas présentée comme déterminée par un gène unique. La méiose réduit le nombre de jeux de chromosomes ; la mitose le conserve normalement.
- **Évolution** : la sélection agit sur des variations héréditaires influençant la reproduction ; les mutations ne sont pas choisies pour répondre à un besoin. La dérive génétique est un changement dû au hasard, pas une preuve d’avantage adaptatif. Les populations évoluent au fil des générations.
- **Relativité** : la même vitesse de la lumière est mesurée **dans le vide** par les observateurs inertiels. Les lois identiques concernent les référentiels en mouvement rectiligne uniforme ; cela ne signifie pas que toutes les mesures de temps et de longueur sont identiques. La lumière dans un matériau n’est pas confondue avec la lumière dans le vide.
- **Osmose** : la membrane laisse passer l’eau et retient certaines substances dissoutes. Le sens du transfert net est indiqué **à pression égale** ; une différence de pression peut modifier ce bilan. Osmose, diffusion simple et osmose inverse ne sont pas assimilées.
- **Ondes** : radio, visible et rayons X sont électromagnétiques ; le son a besoin d’un milieu matériel. Un objet tiède émet de l’infrarouge que nos yeux ne voient pas directement. Violet et ultraviolet restent distincts. Le Doppler de la lumière ne sert pas de synonyme à tout décalage cosmologique.
- **Immunité** : la mémoire adaptative repose sur des lymphocytes B/T spécifiques. Aucune affirmation selon laquelle l’immunité innée serait absolument dépourvue de formes de mémoire n’a été ajoutée. Un vaccin peut présenter un antigène ou fournir les instructions pour le produire ; la protection n’est pas supposée éternelle ou totale.
- **Microbes** : une bactérie est une cellule ; un virus utilise une cellule hôte. Les bactéries deviennent résistantes aux antibiotiques, pas le patient. Microbiote et microbiome ne sont pas imposés comme synonymes universels ; l’option QCM concernant le microbiome précise le sens « ensemble des génomes ».
- **Climat et Terre** : l’effet de serre naturel est distingué de son renforcement anthropique ; une empreinte carbone doit avoir un périmètre précisé. Le marbre illustre une transformation à l’état solide, distincte d’une fusion. La proximité du Soleil n’explique pas à elle seule la température de Mercure ni les saisons.
- **Histoire et démarche scientifique** : Galilée perfectionne une lunette déjà inventée. Le QCM sur Jupiter n’attribue pas les observations à 1609 : certaines pages institutionnelles divergent dans leurs résumés ; la chronologie détaillée de Rice situe les observations des satellites en 1610. Une hypothèse est testable ; une corrélation peut avoir une cause commune sans démontrer une causalité.

## Sources de vérification

Les sources existantes ont été consultées ou recherchées auprès de leurs éditeurs. **Treize références complémentaires sont ajoutées à douze fiches non protégées**. Les sources et les autres métadonnées des huit protégées sont gelées ; les confirmations complémentaires sont consignées ci-dessous.

| Fiches ou notions | Références pertinentes |
| --- | --- |
| ADN, chromosomes, prélèvements | [NHGRI — Chromosomes](https://www.genome.gov/about-genomics/fact-sheets/Chromosomes-Fact-Sheet), [Introduction to Genomics](https://www.genome.gov/About-Genomics/Introduction-to-Genomics), [Double Helix](https://www.genome.gov/genetics-glossary/Double-Helix) |
| Allèles et caractères complexes | [NHGRI — Allele](https://www.genome.gov/genetics-glossary/Allele), [Polygenic Trait](https://www.genome.gov/genetics-glossary/Polygenic-Trait) |
| Cellule, noyau, division | [OpenStax — Studying Cells](https://openstax.org/books/biology-2e/pages/4-1-studying-cells), [Eukaryotic Cells](https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells), [NHGRI — Mitosis](https://www.genome.gov/genetics-glossary/Mitosis), [Meiosis](https://www.genome.gov/genetics-glossary/Meiosis) |
| Biodiversité | [Convention sur la diversité biologique — article 2](https://www.cbd.int/convention/articles?a=cbd-02) |
| Sélection et dérive | [NHGRI — Genetic Drift](https://www.genome.gov/genetics-glossary/Genetic-Drift), [CNRS — Darwin et sélection naturelle](https://lejournal.cnrs.fr/articles/charles-darwin-de-lorigine-dune-theorie), source Smithsonian historique conservée |
| Photosynthèse et respiration | [OpenStax — Overview of Photosynthesis](https://openstax.org/books/biology-2e/pages/8-1-overview-of-photosynthesis), [Using Light Energy](https://openstax.org/books/biology-2e/pages/8-3-using-light-energy-to-make-organic-molecules) |
| Osmose | [OpenStax — Passive Transport](https://openstax.org/books/biology-2e/pages/5-2-passive-transport) |
| Acides/bases et logarithme | [IUPAC — définition du pH](https://goldbook.iupac.org/terms/view/P04524), [OpenStax — pH and pOH](https://openstax.org/books/chemistry/pages/14-2-ph-and-poh) |
| Atome et éléments | [DOE — Protons](https://www.energy.gov/science/doe-explainsprotons), [Royal Society of Chemistry — tableau périodique](https://periodic-table.rsc.org/about) |
| Réactions et conservation | [OpenStax — Balancing Chemical Equations](https://openstax.org/books/chemistry-atoms-first-2e/pages/7-1-writing-and-balancing-chemical-equations), [DOE — Classical Physics](https://www.energy.gov/documents/doe-hdbk-1010-92) |
| Thermodynamique et entropie | [OpenStax — First Law](https://openstax.org/books/university-physics-volume-2/pages/3-3-first-law-of-thermodynamics), [Second Law and Entropy](https://openstax.org/books/physics/pages/12-3-second-law-of-thermodynamics-entropy) |
| Joule, watt et mètre | [BIPM — Système international](https://www.bipm.org/fr/measurement-units/), [définition du mètre](https://www.bipm.org/en/si-base-units/metre) |
| Newton, gravitation et action-réaction | [NASA — Laws of Motion](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/newtons-laws-of-motion/), [Third Law](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/newtons-third-law-action-reaction/), [Orbits and Kepler’s Laws](https://science.nasa.gov/solar-system/orbits-and-keplers-laws/) |
| Miroir, réfraction et fibre | [OpenStax — Reflection](https://openstax.org/books/physics/pages/16-1-reflection), [Refraction](https://openstax.org/books/physics/pages/16-2-refraction) |
| Relativité | [Einstein Online — Max Planck Institute, speed of light](https://www.einstein-online.info/en/speed_of_light/) |
| Ondes et Doppler | [NASA — spectre](https://science.nasa.gov/ems/), [Visible Light](https://science.nasa.gov/ems/09_visiblelight/), [JPL — Doppler](https://www.jpl.nasa.gov/edu/resources/lesson-plan/exploring-the-doppler-effect-with-nasa/) |
| Virus et microbes | [Chapitre scientifique — Viruses: Definition, Structure, Classification](https://pmc.ncbi.nlm.nih.gov/articles/PMC7123905/), [National Research Council — A Theory of Germs](https://www.ncbi.nlm.nih.gov/books/NBK24649/) |
| Antibiotiques et microbiote | [Inserm — Résistance aux antibiotiques](https://www.inserm.fr/dossier/resistance-antibiotiques/), [Microbiote intestinal](https://www.inserm.fr/dossier/microbiote-intestinal-flore-intestinale/) |
| Immunité et vaccins | [Inserm — Auto-immunité et maladies](https://ipubli.inserm.fr/bitstream/handle/10608/10043/SKS_2009_Auto-immunite%20et%20Maladies_DossierComplet.pdf), [OMS — fonctionnement des vaccins](https://www.who.int/news-room/feature-stories/detail/how-do-vaccines-work), [NCBI — Adaptive Immunity](https://www.ncbi.nlm.nih.gov/books/NBK26921/) |
| Carbone et climat | [NASA — Carbon Cycle](https://science.nasa.gov/earth/earth-observatory/the-carbon-cycle/), [Greenhouse Effect](https://science.nasa.gov/climate-change/faq/what-is-the-greenhouse-effect/), [ADEME — émissions et cycle de vie](https://batizoom.ademe.fr/chiffres-cles/emissions-de-ges) |
| Roches | [USGS — Metamorphic Rocks](https://www.usgs.gov/faqs/what-are-metamorphic-rocks) |
| Terre, Mercure et Univers | [NASA — Earth Facts](https://science.nasa.gov/earth/facts/), [Mercury Facts](https://science.nasa.gov/mercury/facts/), [Universe Overview](https://science.nasa.gov/universe/overview/) |
| Galilée | [Rice University — Galileo Project, Telescope](https://galileo.library.rice.edu/sci/instruments/telescope.html), référence Library of Congress conservée |
| Hypothèse et corrélation | [OpenStax — Science of Biology](https://openstax.org/books/biology-2e/pages/1-1-the-science-of-biology), [The Regression Equation](https://openstax.org/books/statistics/pages/12-2-the-regression-equation) |

Certaines ouvertures ont échoué ou renvoyé un contrôle d’accès automatisé : notamment IUPAC, Smithsonian, NIAID, Library of Congress et NCBI Bookshelf. Les recherches sur les mêmes éditeurs ou les références complémentaires ont servi à vérifier les notions. Une page inaccessible n’est pas présentée comme une preuve lue. L’accès public de ces liens reste à contrôler manuellement.

## Vérifications et limites

Après chacun des six lots : validation du catalogue, qualité V2, audit de qualité et conservation historique, incluant les cas Histoire. Les vérifications finales couvrent aussi lint, TypeScript, correction V1.6, diagnostics, fiches pédagogiques, missions, duels TypeScript, défi quotidien, durcissement alpha et synchronisation ciblée simulée. Le plan d’import est strictement hors ligne ; aucune synchronisation réelle n’est exécutée.

L’audit compte **zéro erreur bloquante**. Ses 24 avertissements comprennent les 23 préexistants et une alerte de doublons sur `Joule`/`joule` : l’audit applique une normalisation générique, alors que cette réponse possède `answer_kind: unit`, sensible à la casse. Les graphies sont donc nécessaires et couvertes par les tests ; elles ne sont pas supprimées pour faire disparaître l’avertissement.

Docker est indisponible : les tests PostgreSQL diagnostic et duels restent à exécuter dans un environnement adapté. Le diagnostic signale `SKIP` ; les duels SQL échouent avant toute connexion sur `Local Docker required`. Aucun test n’est désactivé et aucune base distante n’est utilisée en remplacement.

Une revue humaine des 138 questions Sciences reste nécessaire avant validation de la PR, en particulier l’adaptation des niveaux avancés, la complémentarité QCM/réponse courte lorsqu’un terme canonique est commun, les distracteurs, les variantes et les formulations sur l’activité ionique ou les référentiels. Les statuts `approved` hérités ne sont pas une approbation humaine de cette réécriture. Les autres domaines ne sont pas repris dans cette session.
