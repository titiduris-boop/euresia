# Eurésia — Revue Histoire V2 du 12 octobre 2026

Branche `content/culture-g-editorial-v2`, PR #64. État initial vérifié au commit `01189076ecbaff21e1a197c06ccd9f74395d4d6a` : 8/45 fiches Histoire réécrites, 90/300 fiches et 270/900 questions au total. Cette reprise ajoute **37 fiches et 111 questions**, soit **45/45 en Histoire, 127/300 fiches et 381/900 questions**. Les huit fiches du commit `1ec71ae` restent inchangées ; les 255 fiches des autres domaines aussi.

Les trois énoncés et les trois corrections de chaque fiche restante ont été réécrits. Les slugs, IDs de propositions, types, niveaux et valeurs `correct` / `correct_option_id` sont conservés. Les réponses libres ont été précisées, parfois avec un nouvel angle, et leurs variantes ont été revues. Les statuts d’approbation hérités restent inchangés et ne valent pas validation humaine de cette version. Aucune synchronisation, écriture Supabase, modification des scores, fusion ou publication.

## Lots et angles retenus

Chaque ligne indique les cibles du QCM, du vrai/faux et de la réponse libre, dans cet ordre. Les noms correspondent aux fichiers de `content/nodes/histoire/`.

| Lot | Fichier sans extension | Trois angles |
| --- | --- | --- |
| Protégées (8) | chute-constantinople-1453 | Année de la conquête ; fin conventionnelle de Byzance ; sultan conquérant |
| | chute-mur-berlin-1989 | Division de Berlin ; réunification distincte de l’ouverture ; mois de l’ouverture |
| | code-hammurabi-babylone | Civilisation ; forme du recueil de décisions ; roi de Babylone |
| | conference-bandung-1955 | Année ; opposition au colonialisme ; 29 pays représentés |
| | invention-imprimerie-gutenberg | Technique ; impression antérieure en Asie ; Mayence/Mainz |
| | magna-carta-1215 | Roi Jean ; limites de l’arbitraire royal ; année du scellement |
| | prise-bastille | Ville ; portée symbolique ; nom de la forteresse |
| | reforme-protestante-1517-luther | Texte ; indulgences ; année de diffusion |
| Antiquité (8) | neolithique-sedentarisation-agriculture | Production de nourriture ; plusieurs foyers ; domestication |
| | mesopotamie-premieres-villes-ecriture | Tablettes d’argile ; Uruk ; cunéiforme |
| | premieres-villes-ecriture-mesopotamie | Comptabilité ; diversité historique ; Tigre |
| | guerres-mediques-grece-perse | Salamine ; grandes campagnes du Ve siècle ; Empire perse |
| | republique-romaine-institutions | Consuls ; poids de la richesse ; Sénat |
| | pax-romana-empire | Stabilité relative ; période ; Auguste |
| | empire-romain-occident-476 | Déposition ; maintien du latin ; survie de l’Orient |
| | empire-byzantin-constantinople | Capitale ; identité romaine des Byzantins ; Constantin |
| Échanges et patrimoines (7) | pierre-rosette-hieroglyphes | Grec ; Ptolémée V ; pierre de Rosette |
| | croisades-causes-consequences | Jérusalem ; motivations multiples ; Urbain II |
| | empire-mongol-expansion | Cavalerie ; empire d’un seul tenant ; Gengis Khan |
| | mansa-musa-pelerinage-mali | Or dans l’iconographie ; point de vue européen ; La Mecque |
| | routes-soie-echanges-eurasiens | Réseau ; croyances et techniques ; origine chinoise de la soie |
| | routes-soie-echanges | Papier ; diversité des marchandises ; bouddhisme |
| | routes-transsahariennes-echanges | Régions reliées ; itinéraires multiples ; métal précieux : or |
| Renaissance et époque moderne (8) | imprimerie-gutenberg-revolution | Multiplication des livres ; maintien des manuscrits ; Gutenberg |
| | renaissance-humanisme-imprimerie | Textes antiques ; diffusion par l’imprimerie ; Italie |
| | reforme-protestante-causes | Indulgences ; plusieurs traditions ; Luther |
| | guerres-religion-france | Édit de Nantes ; divisions religieuses ; Henri IV |
| | monarchie-absolue-louis-xiv | Concentration du pouvoir ; contraintes persistantes ; Versailles |
| | premier-tour-du-monde-magellan-elcano | Commandement initial ; mort avant le retour ; Elcano |
| | traite-tordesillas-1494 | Couronnes ibériques ; attribution est/ouest ; traité et futur Brésil |
| | revolution-francaise-1789-causes | Crise financière ; mauvaises récoltes ; 1789 |
| Époque contemporaine (6) | haiti-independance-1804 | Dessalines ; jour de l’An 1804 ; pays issu de Saint-Domingue |
| | premiere-guerre-mondiale-guerre-totale | Guerre totale ; conversion des usines ; poilus |
| | traite-versailles-ordre-europeen | Traité ; limitation militaire ; Société des Nations |
| | shoah-genocide-nazi | Population visée ; environ six millions ; nom hébreu Shoah |
| | guerre-froide-blocs-crises | Non-alignement ; risque nucléaire à Cuba ; URSS |
| | decolonisation-independance-processus | Indépendance ; ampleur après 1945 ; Inde |

## Vérification factuelle et références

Les sources des fiches ont été consultées ou recherchées sur le site de leur éditeur. Seize références complémentaires ont été ajoutées à quatorze fiches non protégées pour documenter les nouveaux angles. Pour les huit protégées, les sources originales restent gelées ; les confirmations complémentaires sont consignées ici.

- Constantinople : [Metropolitan Museum, Constantinople after 1261](https://www.metmuseum.org/essays/constantinople-after-1261), conquête et Mehmet II.
- Berlin : [Berlin.de, ouverture et chute du mur](https://www.berlin.de/en/history/8482274-8619314-opening-and-fall-of-the-berlin-wall.en.html) ; [gouvernement allemand, chronologie 1989–1990](https://www.bundesregierung.de/breg-de/schwerpunkte/deutsche-einheit/chronik-der-ereignisse-1989-1990), réunification le 3 octobre 1990.
- Hammurabi : [Louvre, Code de Hammurabi](https://www.louvre.fr/le-code-de-hammurabi), stèle, décisions de justice et Shamash.
- Bandung : [UNESCO, dossier d’inscription des archives](https://media.unesco.org/sites/default/files/webform/mow001/indonesia_conference_eng.pdf), 29 délégations et 18–24 avril 1955 ; [Mouvement des non-alignés, histoire](https://nam.go.ug/history), distinction entre Bandung et la fondation du mouvement en 1961.
- Gutenberg : [International Printing Museum](https://www.printmuseum.org/landing-pg_draft-1), Mayence ; [Printing Museum, collections](https://printingmuseum.org/exhibitions/collections-2/), traditions asiatiques ; [Library of Congress, Gutenberg](https://blogs.loc.gov/international-collections/2023/10/man-behind-the-bible-johannes-gutenbergs-life-of-adventure-and-art-loclr-blogint/), production du livre.
- Magna Carta : [Parlement britannique](https://www.parliament.uk/magnacarta/), Jean, 1215 et limites du pouvoir royal.
- Bastille : [Château de Versailles](https://www.chateauversailles.fr/ressources-pedagogiques/vie-politique/revolution-francaise/prise-bastille-14-juillet-1789) ; [Élysée, histoire du 14 juillet](https://www.elysee.fr/la-presidence/la-fete-nationale-du-14-juillet), ville, forteresse et symbole.
- Luther : [Library of Congress, Luther the Priest](https://guides.loc.gov/martin-luther-priest-heretic-outlaw/luther-the-priest) ; [texte des 95 Thèses, EKD](https://sfg.ekd.de/english/95_theses.html), 1517 et indulgences. L’affichage à la porte d’une église n’est pas utilisé comme fait certain.
- Néolithique : [OpenStax, Rice University](https://openstax.org/books/world-history-volume-1/pages/2-3-the-neolithic-revolution), transitions et diversité des foyers.
- Mésopotamie : [British Museum, écrire le cunéiforme](https://www.britishmuseum.org/blog/how-write-cuneiform), argile, Uruk et comptabilité ; sources géographiques déjà présentes pour le Tigre et l’Euphrate.
- Guerres médiques : [World History Encyclopedia](https://www.worldhistory.org/Persian_Wars/), Salamine et campagnes perses.
- République romaine : [World History Encyclopedia, Roman Government](https://www.worldhistory.org/Roman_Government/), magistrats, assemblées et Sénat.
- Pax Romana : [World History Encyclopedia](https://www.worldhistory.org/Pax_Romana/), Auguste et stabilité relative, sans prétendre à une paix absolue.
- Rome en 476 : [Yale, cours de Paul Freedman](https://openmedia.yale.edu/projects/iphone/departments/hist/hist210/transcript06.html), repère conventionnel et continuités.
- Byzance : [Metropolitan Museum](https://www.metmuseum.org/essays/byzantium-ca-330-1453), Constantin, 330 et identité romaine.
- Rosette : [British Museum](https://www.britishmuseum.org/blog/everything-you-ever-wanted-know-about-rosetta-stone) et [exposition Hiéroglyphes](https://www.britishmuseum.org/exhibitions/hieroglyphs-unlocking-ancient-egypt), découverte et trois écritures ; guide de l’exposition pour le décret de Ptolémée V.
- Croisades : [Metropolitan Museum](https://www.metmuseum.org/de/essays/the-crusades-1095-1291), Urbain II, Jérusalem et motivations.
- Mongols : [Metropolitan Museum, héritage de Gengis Khan](https://www.metmuseum.org/essays/the-legacy-of-genghis-khan), cavalerie et expansion.
- Mansa Musa : [Metropolitan Museum, Visualizing a Sahelian Past](https://www.metmuseum.org/perspectives/visualizing-a-sahelian-past), représentation avec l’or et point de vue des cartographes.
- Routes de la soie : [UNESCO](https://www.unesco.org/en/silk-roads/about-silk-roads), réseau, marchandises, papier, soie chinoise et bouddhisme.
- Routes transsahariennes : [UNESCO, tombeau des Askia](https://whc.unesco.org/en/list/1139/), or et sel ; histoire générale de l’Afrique déjà référencée dans la fiche.
- Renaissance : [Library of Congress, Humanism](https://www.loc.gov/exhibits/vatican/humanism.html), Italie et redécouverte des textes antiques ; source du Met déjà présente pour le livre illustré.
- Guerres de Religion : [Musée protestant](https://museeprotestant.org/notice/les-huit-guerres-de-religion-1562-1598/), Henri IV et édit de Nantes.
- Louis XIV : [Château de Versailles](https://www.chateauversailles.fr/decouvrir/histoire/grands-personnages/louis-xiv), absolutisme et installation de la cour ; [Université d’Orléans](https://celene.univ-orleans.fr/pluginfile.php/83346/mod_resource/content/0/Les_Temps_modernes/Louis_XIV_et_la_monarchie_absolue.pdf), institutions et contraintes.
- Tour du monde : [UNESCO](https://www.unesco.org/en/memory-world/first-voyage-circumnavigation-fernao-de-magalhaes-and-juan-sebastian-elcano-1519-1522), Magellan et Elcano ; sources espagnole et philippine déjà présentes pour le retour du Victoria et la mort de Magellan.
- Tordesillas : [UNESCO](https://www.unesco.org/en/memory-world/treaty-tordesillas), ligne de partage et zone du futur Brésil.
- Révolution française : [Vie publique, extrait sur les finances](https://www.vie-publique.fr/files/2025-02/9782111741027-Extrait.pdf), dette et blocage des réformes ; [Élysée](https://www.elysee.fr/la-presidence/la-fete-nationale-du-14-juillet), prix du pain et tensions de 1789.
- Haïti : [BnF, Dessalines et l’indépendance](https://heritage.bnf.fr/france-ameriques/jean-jacques-dessalines-et-lindependance-dhaiti), révolution, proclamation et Saint-Domingue.
- Première Guerre mondiale : référence IWM de la fiche conservée ; [Ministère des Armées, Première Guerre mondiale](https://www.defense.gouv.fr/chemins-memoire/histoire-memoires/ressources-historiques/premiere-guerre-mondiale) et [mémoire de la Grande Guerre](https://www.defense.gouv.fr/chemins-memoire/histoire-memoires/ressources-historiques/premiere-guerre-mondiale/sorties-guerre/memoires-guerre-2), mobilisation et poilus.
- Versailles : [Sénat, extrait du traité](https://www.senat.fr/connaitre-le-senat/lhistoire-du-senat/20-janvier-1919-le-banquet-wilson/20-janvier-1919-le-banquet-wilson-le-traite-de-paix/extraits-du-traite-de-paix-dit-traite-de-versailles.html), article 160 ; [Office of the Historian, SDN](https://history.state.gov/milestones/1914-1920/league), sécurité collective.
- Shoah : [USHMM](https://encyclopedia.ushmm.org/content/fr/article/introduction-to-the-holocaust), définition, bilan et étymologie.
- Guerre froide : [Office of the Historian, crise de Cuba](https://history.state.gov/milestones/1961-1968/cuban-missile-crisis) ; histoire des non-alignés ci-dessus ; référence existante pour l’URSS.
- Décolonisation : [ONU, décolonisation](https://www.un.org/dppa/decolonization/en/node/644) ; [ONU, Gandhi](https://www.un.org/en/observances/non-violence-day) ; [archives des traités de l’ONU](https://treaties-prod.un.org/pages/LONViewDetails.aspx?chapter=30&clang=_en&id=580&src=LON), indépendance et partition de 1947.

## Nuances et points restant à contrôler

- **1453, 476 et Pax Romana** sont des repères historiographiques, pas la disparition instantanée des sociétés ou de toute violence. Les corrections le précisent.
- **Bandung** est conservée aux niveaux 4/5 imposés ; le nombre de participants reste une connaissance avancée. La conférence ne se confond pas avec la création formelle des non-alignés.
- **Mansa Musa** : l’image dans l’atlas est une interprétation européenne. Aucune estimation de fortune personnelle ni titre de « plus riche de l’histoire » n’a été ajouté.
- **Shoah** : la réponse libre demande explicitement un nom hébreu. « Holocauste » est un synonyme du génocide, mais ne répond pas à ce critère ; le feedback explique la distinction.
- **Variantes** : les tests ont révélé que le moteur distingue `vingt-neuf` et `vingt neuf`. Les deux formes, avec et sans « pays », sont explicitement acceptées pour Bandung. Les réponses simplement proches restent refusées (Mehmed III, Henri III, Pakistan, Russie seule, sel pour une question sur un métal précieux).
- Plusieurs URL ont refusé l’ouverture automatisée (403 ou erreur d’accès), notamment IWM et certaines pages ONU/British Museum. Des résultats du même éditeur ou des références complémentaires ont été utilisés. L’accessibilité publique de ces liens reste à contrôler manuellement ; aucune erreur d’accès n’est présentée comme une preuve factuelle.
- Une **relecture humaine** des 135 questions Histoire, de leur intérêt et de leur difficulté reste requise avant de sortir la PR du statut Draft. Les huit fiches antérieurement réécrites n’ont pas reçu une seconde revue factuelle complète lors de cette reprise.

## Vérifications locales

Après chaque lot : modèle V2 (validation du catalogue et comparateurs historiques), qualité V2 et audit de qualité. Résultat final : **300 fiches, 900 interactions, zéro erreur de structure et zéro erreur de qualité bloquante**. Les 23 avertissements de qualité globaux restent à traiter dans la revue transversale.

La suite `test-history-editorial-v2.mts`, appelée par `test-content-model-v2.mts`, contrôle les 37 fiches, les 111 prompts/corrections réécrits, les identités et les valeurs de vérité conservées, ainsi que **157 exemples de réponses légitimes ou fausses** avec le moteur réel. Les tests historiques conservent leurs sondes de mutation non autorisée et vérifient le `before` du manifeste contre le commit exact de départ.

Suites complémentaires : validation de tout le contenu, plan d’import **hors ligne**, durcissement alpha, correction V1.6, diagnostics (couverture, équivalence, deux étapes, profil), fiches pédagogiques V1/V2, gameplay des missions, duels TypeScript, défi quotidien et synchronisation ciblée **simulée**. Lint, TypeScript et `git diff --check` sont également vérifiés.

Les tests PostgreSQL de diagnostic et de duels ne peuvent pas être exécutés ici : Docker est absent ou indisponible. Le diagnostic annonce `SKIP` ; le test SQL des duels échoue sur son prérequis `Local Docker required`, avant toute connexion. Ils restent à exécuter dans un environnement disposant de Docker. Aucun contournement des tests ni accès à une base distante.
