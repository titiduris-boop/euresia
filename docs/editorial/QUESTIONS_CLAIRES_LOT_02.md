# Questions claires — Lot 02

## A. Synthèse

Branche locale : `feat/questions-claires-v1`. HEAD de départ : `38c1c21cdd0252705da2ae060180fcb69cb578e5`. Travail exclusivement local, sans import, migration, connexion de test à Supabase ni déploiement.

**35 nouvelles fiches examinées ; 105 questions relues en deux passes ; 98 reformulées ; 7 inchangées.** Cinq fiches par domaine. 77 interactions de niveau 1 ou 2 et 28 de niveau 3 ; aucun niveau changé. Longueur moyenne (mots séparés par des espaces) : 18,6 avant et 14,6 après. Deux rappels comptent 21 mots : avantage comparatif et thermodynamique. La précision prime sur la longueur.

Les 35 fiches du lot 01, ses rapports Markdown/HTML et les 50 fiches historiques protégées sont exclues. Un instantané logique des 300 JSON et leurs empreintes SHA-256 a été enregistré hors dépôt avant modification, avec les empreintes des documents du lot 01, HEAD et la liste des stashes. La comparaison de ce chantier utilise cet instantané, et non le seul diff HEAD qui contient les deux lots. Le test historique conserve sa référence `8f5f5517a2a5cf9824e76284fcd8abfa9f62525f`.

### Sélection éditoriale

Le catalogue éligible a été comparé par longueur des énoncés, présence de vocabulaire abstrait/technique et nombre d’interactions faciles. Les consignes répétées, les phrases à plusieurs propositions et les réponses masquées par le jargon ont été privilégiées. Les choix ont ensuite été relus avec leurs options et corrections. La Grande Vague et le Pacifique apportent des questions directement identifiables de niveau 1/2 ; leurs formulations déjà claires restent conservées. Il ne s’agit ni des premiers fichiers du catalogue ni d’une garantie de sélection effective pendant l’onboarding : les conditions du moteur sont inchangées.

| Domaine | Fiches | Questions | Reformulées | Inchangées | true | false |
|---|---|---|---|---|---|---|
| Arts & Culture | 5 | 15 | 13 | 2 | 4 | 1 |
| Économie | 5 | 15 | 14 | 1 | 3 | 2 |
| Géographie | 5 | 15 | 13 | 2 | 5 | 0 |
| Histoire | 5 | 15 | 15 | 0 | 5 | 0 |
| Politique & Institutions | 5 | 15 | 14 | 1 | 5 | 0 |
| Sciences | 5 | 15 | 15 | 0 | 4 | 1 |
| Sport | 5 | 15 | 14 | 1 | 4 | 1 |

### Vrai/faux — constat séparé

**30 true (85,7 %) et 5 false (14,3 %)** sur les 35 affirmations. Toutes les solutions sont inchangées. Les affirmations fausses concernent les représentations figuratives, l’avantage comparatif, le taux de chômage, le travail thermodynamique et les trois touches au volleyball. Ce déséquilibre n’a pas été corrigé en inversant une proposition ou sa solution. Le bilan cumulé des deux lots est 63 true et 7 false sur 70 ; ce n’est pas un audit de la banque complète ni des tirages réels.

### Recouvrements QCM / rappel

**28 fiches conservent la même cible factuelle ou conceptuelle en QCM et en réponse courte.** Décompte éditorial par lecture des solutions, pas par similarité lexicale. Le QCM reconnaît et le rappel restitue la réponse. Aucun changement de solution pour diversifier artificiellement les exercices.

- `clair-obscur-peinture-baroque`
- `avantage-comparatif-specialisation`
- `banque-centrale-politique-monetaire`
- `deficit-public-dette-publique`
- `mecanismes-panique-bancaire`
- `energie-renouvelable-mix-energetique`
- `metropolisation-fonctions-commandement`
- `relief-erosion-sedimentation`
- `tourisme-masse-impacts-territoires`
- `declaration-droits-homme-1789`
- `empire-mongol-expansion`
- `guerres-religion-france`
- `monarchie-absolue-louis-xiv`
- `shoah-genocide-nazi`
- `citoyennete-nationalite-droits`
- `corruption-transparence-integrite-publique`
- `etat-unitaire-etat-federal`
- `liberte-presse-pluralisme`
- `separation-pouvoirs-regimes`
- `antibiotiques-resistance-selection`
- `methode-scientifique-hypothese-reproductibilite`
- `reactions-chimiques-conservation-masse`
- `tectonique-plaques-cycle-roches`
- `blessure-sport-prevention-charge`
- `cyclisme-tour-etapes-maillot`
- `frequence-cardiaque-zones-effort`
- `sport-handicap-inclusion`
- `volleyball-trois-touches-hors-contre`

Les sept autres fiches sont opéra (fonction / nom du récitatif), art islamique (familles / calligraphie), Hokusai (technique / auteur), Molière (personnage / défaut), chômage (population de référence / calcul), Pacifique (comparaison de superficie / nom du bassin) et thermodynamique (calcul / énergie interne). Elles évaluent des aspects liés ; ce décompte ne prouve pas une indépendance sémantique.

## B. Comparaison avant / après

La référence ancienne est l’instantané local au début du lot 02. Chaque ligne correspond au JSON actuel. Les options, réponses, corrections, slugs, niveaux, sources et statuts restent strictement inchangés. Les observations décrivent les contraintes à l’échelle de la fiche, sans attribuer artificiellement une nouvelle notion à chaque reformulation.

| Domaine | Connaissance | Type | Ancienne formulation | Nouvelle formulation | Observation |
|---|---|---|---|---|---|
| Arts & Culture | clair-obscur-peinture-baroque | QCM | Choisis la bonne réponse. Quel terme désigne le modelé des formes par des contrastes de lumière et d’ombre en peinture ? | En peinture, quelle technique donne du volume aux formes grâce aux contrastes de lumière et d’ombre ? | Le modelé devient le volume des formes ; contrastes et transitions conservés. Ne pas confondre clair-obscur et ténébrisme. |
| Arts & Culture | clair-obscur-peinture-baroque | TRUE_FALSE | Vrai ou faux : Le clair-obscur modèle les volumes grâce aux transitions entre lumière et ombre. | Le clair-obscur donne du volume aux formes grâce aux transitions entre lumière et ombre. | Le modelé devient le volume des formes ; contrastes et transitions conservés. Ne pas confondre clair-obscur et ténébrisme. |
| Arts & Culture | clair-obscur-peinture-baroque | SHORT_ANSWER | Quel terme désigne le modelé des formes par des contrastes de lumière et d’ombre en peinture ? | Comment s’appelle la technique qui donne du volume aux formes en jouant sur la lumière et l’ombre ? | Le modelé devient le volume des formes ; contrastes et transitions conservés. Ne pas confondre clair-obscur et ténébrisme. |
| Arts & Culture | composantes-opera | QCM | Quelle est une fonction fréquente du récitatif dans l’opéra ? | À l’opéra, à quoi sert souvent le récitatif ? | Rôle fréquent du récitatif, sans le présenter comme une règle de tous les opéras. |
| Arts & Culture | composantes-opera | TRUE_FALSE | L’opéra combine généralement plusieurs arts, notamment la musique, le chant et le théâtre. | L’opéra associe généralement la musique, le chant et le théâtre. | Rôle fréquent du récitatif, sans le présenter comme une règle de tous les opéras. |
| Arts & Culture | composantes-opera | SHORT_ANSWER | À l’opéra, quelle forme vocale fait souvent avancer l’action par un chant proche de la parole ? | À l’opéra, comment s’appelle le chant proche de la parole qui fait souvent avancer l’action ? | Rôle fréquent du récitatif, sans le présenter comme une règle de tous les opéras. |
| Arts & Culture | grande-vague-hokusai-estampe | QCM | Quelle technique est utilisée pour La Grande Vague de Kanagawa de Hokusai ? | Avec quelle technique Hokusai a-t-il réalisé La Grande Vague de Kanagawa ? | QCM directement lié à la réalisation et aux quatre techniques proposées. Deux énoncés déjà clairs conservés. |
| Arts & Culture | grande-vague-hokusai-estampe | TRUE_FALSE | La Grande Vague de Kanagawa appartient à la série des Trente-six vues du mont Fuji. | La Grande Vague de Kanagawa appartient à la série des Trente-six vues du mont Fuji. | Inchangée : énoncé déjà clair et précis.  |
| Arts & Culture | grande-vague-hokusai-estampe | SHORT_ANSWER | Quel artiste a conçu La Grande Vague de Kanagawa ? | Quel artiste a conçu La Grande Vague de Kanagawa ? | Inchangée : énoncé déjà clair et précis.  |
| Arts & Culture | moliere-comedie-caractere | QCM | Quel personnage de Molière est traditionnellement associé à l’avarice ? | Quel personnage de Molière est connu pour son avarice ? | Le défaut exagéré reste un cas possible ; Harpagon et son défaut sont deux réponses différentes. |
| Arts & Culture | moliere-comedie-caractere | TRUE_FALSE | Dans la comédie de caractère, un trait dominant peut être exagéré jusqu’à devenir la source principale du comique. | Dans une comédie de caractère, un défaut exagéré peut devenir la principale source du comique. | Le défaut exagéré reste un cas possible ; Harpagon et son défaut sont deux réponses différentes. |
| Arts & Culture | moliere-comedie-caractere | SHORT_ANSWER | Quel défaut domine le personnage d’Harpagon dans L’Avare ? | Dans L’Avare de Molière, quel défaut domine Harpagon ? | Le défaut exagéré reste un cas possible ; Harpagon et son défaut sont deux réponses différentes. |
| Arts & Culture | motifs-geometriques-art-islamique | QCM | Quelles sont trois grandes familles de décoration fréquemment rencontrées dans l’art islamique ? | Quelles sont trois grandes familles de décors souvent présentes dans l’art islamique ? | Garder trois familles de décors et le caractère absolu de l’affirmation fausse ; aucune interdiction universelle suggérée comme vraie. |
| Arts & Culture | motifs-geometriques-art-islamique | TRUE_FALSE | L’art des sociétés musulmanes a toujours exclu toute représentation figurative dans tous les contextes. | Dans l’art des sociétés musulmanes, toute représentation figurative a toujours été exclue. | Garder trois familles de décors et le caractère absolu de l’affirmation fausse ; aucune interdiction universelle suggérée comme vraie. |
| Arts & Culture | motifs-geometriques-art-islamique | SHORT_ANSWER | Quel art des lettres accompagne souvent les motifs géométriques dans l’art islamique ? | Dans l’art islamique, comment s’appelle l’art des lettres souvent associé aux motifs géométriques ? | Garder trois familles de décors et le caractère absolu de l’affirmation fausse ; aucune interdiction universelle suggérée comme vraie. |
| Économie | avantage-comparatif-specialisation | QCM | Deux pays produisent du tissu : A renonce à 2 unités de blé et B à 4 pour un tissu. Qui a l'avantage comparatif en tissu ? | Pour produire un tissu, A renonce à 2 unités de blé et B à 4. Qui a l’avantage comparatif ? | Chaque énoncé contient son propre exemple : le vrai/faux ne dépend plus d’une question précédente. Valeurs et réponse A inchangées. |
| Économie | avantage-comparatif-specialisation | TRUE_FALSE | Vrai ou faux : Dans cet exemple, le pays B a l'avantage comparatif en tissu parce qu'il renonce à davantage de blé. | Pour produire un tissu, A renonce à 2 unités de blé et B à 4 : B a l’avantage comparatif. | Chaque énoncé contient son propre exemple : le vrai/faux ne dépend plus d’une question précédente. Valeurs et réponse A inchangées. |
| Économie | avantage-comparatif-specialisation | SHORT_ANSWER | Si A renonce à 2 unités de blé par tissu et B à 4, quel pays possède l'avantage comparatif en tissu ? | Pour produire un tissu, A renonce à 2 unités de blé et B à 4. Quel pays a l’avantage comparatif ? | Chaque énoncé contient son propre exemple : le vrai/faux ne dépend plus d’une question précédente. Valeurs et réponse A inchangées. |
| Économie | banque-centrale-politique-monetaire | QCM | Choisis la bonne réponse. Comment appelle-t-on les taux que fixe une banque centrale pour orienter les conditions monétaires ? | Comment appelle-t-on les taux fixés par une banque centrale pour orienter les conditions monétaires ? | Une seule action dans le vrai/faux ; conditions monétaires reste le terme précis, sans garantir une transmission immédiate. |
| Économie | banque-centrale-politique-monetaire | TRUE_FALSE | Vrai ou faux : Une banque centrale influence les conditions monétaires, notamment par ses taux directeurs, afin de poursuivre des objectifs définis par son mandat. | Une banque centrale peut influencer les conditions monétaires en fixant ses taux directeurs. | Une seule action dans le vrai/faux ; conditions monétaires reste le terme précis, sans garantir une transmission immédiate. |
| Économie | banque-centrale-politique-monetaire | SHORT_ANSWER | Comment appelle-t-on les taux que fixe une banque centrale pour orienter les conditions monétaires ? | Quel nom donne-t-on aux taux qu’une banque centrale fixe pour orienter les conditions monétaires ? | Une seule action dans le vrai/faux ; conditions monétaires reste le terme précis, sans garantir une transmission immédiate. |
| Économie | deficit-public-dette-publique | QCM | Choisis la bonne réponse. La dette publique est-elle un stock ou un flux ? | La dette publique est-elle un stock ou un flux ? | Comparaison multiple retirée du vrai/faux. QCM et rappel évaluent toujours stock/flux ; formulation distincte requise par le validateur, sans prétendre à une diversité pédagogique. |
| Économie | deficit-public-dette-publique | TRUE_FALSE | Vrai ou faux : Le déficit public est un flux sur une période, tandis que la dette publique est un stock d’engagements accumulés. | La dette publique est un stock d’engagements accumulés. | Comparaison multiple retirée du vrai/faux. QCM et rappel évaluent toujours stock/flux ; formulation distincte requise par le validateur, sans prétendre à une diversité pédagogique. |
| Économie | deficit-public-dette-publique | SHORT_ANSWER | La dette publique est-elle un stock ou un flux ? | La dette publique représente-t-elle un stock ou un flux ? | Comparaison multiple retirée du vrai/faux. QCM et rappel évaluent toujours stock/flux ; formulation distincte requise par le validateur, sans prétendre à une diversité pédagogique. |
| Économie | mecanismes-panique-bancaire | QCM | Choisis la bonne réponse. Comment appelle-t-on le phénomène où de nombreux déposants retirent simultanément leurs fonds d’une banque ? | Comment appelle-t-on le retrait simultané d’argent par de nombreux clients d’une banque ? | Clients et argent remplacent déposants et fonds ; retraits simultanés et différence de durée conservés. |
| Économie | mecanismes-panique-bancaire | TRUE_FALSE | Vrai ou faux : Les dépôts sont exigibles rapidement alors que certains prêts bancaires sont à long terme. | Les clients peuvent réclamer rapidement leurs dépôts, alors que certains prêts bancaires durent plusieurs années. | Clients et argent remplacent déposants et fonds ; retraits simultanés et différence de durée conservés. |
| Économie | mecanismes-panique-bancaire | SHORT_ANSWER | Comment appelle-t-on le phénomène où de nombreux déposants retirent simultanément leurs fonds d’une banque ? | Quel phénomène se produit quand de nombreux clients cherchent à retirer leur argent d’une banque en même temps ? | Clients et argent remplacent déposants et fonds ; retraits simultanés et différence de durée conservés. |
| Économie | taux-chomage-population-active | QCM | Quel dénominateur utilise-t-on pour calculer le taux de chômage ? | Par quelle population divise-t-on le nombre de chômeurs pour calculer le taux de chômage ? | Dénominateur exprimé par le calcul ; population active et population totale restent distinctes. Vrai/faux déjà clair conservé. |
| Économie | taux-chomage-population-active | TRUE_FALSE | Le taux de chômage est la proportion de chômeurs dans toute la population. | Le taux de chômage est la proportion de chômeurs dans toute la population. | Inchangée : énoncé déjà clair et précis.  |
| Économie | taux-chomage-population-active | SHORT_ANSWER | Dans un exemple fictif, on compte 10 chômeurs parmi 100 actifs. Quel est le taux de chômage, en pourcentage ? | On compte 10 chômeurs parmi 100 actifs. Quel est le taux de chômage en pourcentage ? | Dénominateur exprimé par le calcul ; population active et population totale restent distinctes. Vrai/faux déjà clair conservé. |
| Géographie | energie-renouvelable-mix-energetique | QCM | Choisis la bonne réponse. Comment appelle-t-on la répartition des sources utilisées pour couvrir les besoins énergétiques d’un territoire ? | Comment appelle-t-on la répartition des sources d’énergie utilisées par un territoire ? | Sources d’énergie, et non uniquement production électrique ou renouvelables ; périmètre du territoire conservé. |
| Géographie | energie-renouvelable-mix-energetique | TRUE_FALSE | Vrai ou faux : Le mix énergétique décrit la répartition des sources utilisées pour satisfaire les besoins en énergie d’un territoire. | Le mix énergétique décrit la répartition des sources utilisées pour répondre aux besoins énergétiques d’un territoire. | Sources d’énergie, et non uniquement production électrique ou renouvelables ; périmètre du territoire conservé. |
| Géographie | energie-renouvelable-mix-energetique | SHORT_ANSWER | Comment appelle-t-on la répartition des sources utilisées pour couvrir les besoins énergétiques d’un territoire ? | Quel nom donne-t-on à la répartition des sources d’énergie utilisées pour répondre aux besoins d’un territoire ? | Sources d’énergie, et non uniquement production électrique ou renouvelables ; périmètre du territoire conservé. |
| Géographie | metropolisation-fonctions-commandement | QCM | Choisis la bonne réponse. Comment appelle-t-on la concentration des fonctions de décision et d’activités stratégiques dans les grandes villes ? | Comment appelle-t-on la concentration des activités stratégiques et des centres de décision dans les grandes villes ? | Fonctions de décision exprimées par centres de décision ; ne pas confondre avec la seule urbanisation. |
| Géographie | metropolisation-fonctions-commandement | TRUE_FALSE | Vrai ou faux : La métropolisation est la concentration de populations, activités stratégiques et fonctions de décision dans les grandes villes et leurs réseaux. | La métropolisation concentre les activités stratégiques et les centres de décision dans les grandes villes. | Fonctions de décision exprimées par centres de décision ; ne pas confondre avec la seule urbanisation. |
| Géographie | metropolisation-fonctions-commandement | SHORT_ANSWER | Comment appelle-t-on la concentration des fonctions de décision et d’activités stratégiques dans les grandes villes ? | Quel phénomène concentre les centres de décision et les activités stratégiques dans les grandes villes ? | Fonctions de décision exprimées par centres de décision ; ne pas confondre avec la seule urbanisation. |
| Géographie | pacifique-plus-grand-bassin-oceanique | QCM | Quelle affirmation décrit correctement la superficie du Pacifique ? | Quelle comparaison décrit correctement la superficie du Pacifique ? | Le QCM annonce la comparaison de surfaces ; deux énoncés déjà clairs conservés. Bassin océanique reste précis. |
| Géographie | pacifique-plus-grand-bassin-oceanique | TRUE_FALSE | Le Pacifique couvre plus de 30 % de la surface de la Terre. | Le Pacifique couvre plus de 30 % de la surface de la Terre. | Inchangée : énoncé déjà clair et précis.  |
| Géographie | pacifique-plus-grand-bassin-oceanique | SHORT_ANSWER | Quel est le plus vaste bassin océanique de la Terre ? | Quel est le plus vaste bassin océanique de la Terre ? | Inchangée : énoncé déjà clair et précis.  |
| Géographie | relief-erosion-sedimentation | QCM | Choisis la bonne réponse. Quel processus correspond au dépôt des matériaux transportés ? | Comment appelle-t-on le dépôt de matériaux transportés par l’eau, le vent ou la glace ? | Dépôt et transport distingués ; agents déjà cités dans la correction, sans limiter la sédimentation à ces agents. |
| Géographie | relief-erosion-sedimentation | TRUE_FALSE | Vrai ou faux : L’érosion arrache et transporte des matériaux, tandis que la sédimentation correspond à leur dépôt lorsque les conditions de transport changent. | La sédimentation correspond au dépôt de matériaux après leur transport. | Dépôt et transport distingués ; agents déjà cités dans la correction, sans limiter la sédimentation à ces agents. |
| Géographie | relief-erosion-sedimentation | SHORT_ANSWER | Quel processus correspond au dépôt des matériaux transportés ? | Quel processus désigne le dépôt de matériaux après leur transport ? | Dépôt et transport distingués ; agents déjà cités dans la correction, sans limiter la sédimentation à ces agents. |
| Géographie | tourisme-masse-impacts-territoires | QCM | Choisis la bonne réponse. Quel type de tourisme concentre un grand nombre de visiteurs dans certains lieux et périodes ? | Quel type de tourisme rassemble beaucoup de visiteurs dans les mêmes lieux et aux mêmes périodes ? | Concentration spatiale et temporelle conservée ; effets ambivalents laissés dans la correction. |
| Géographie | tourisme-masse-impacts-territoires | TRUE_FALSE | Vrai ou faux : Le tourisme de masse concentre un grand nombre de visiteurs dans certains lieux et périodes, avec des effets économiques, sociaux et environnementaux ambivalents. | Le tourisme de masse rassemble beaucoup de visiteurs dans les mêmes lieux et aux mêmes périodes. | Concentration spatiale et temporelle conservée ; effets ambivalents laissés dans la correction. |
| Géographie | tourisme-masse-impacts-territoires | SHORT_ANSWER | Quel type de tourisme concentre un grand nombre de visiteurs dans certains lieux et périodes ? | Comment appelle-t-on le tourisme qui rassemble beaucoup de visiteurs dans les mêmes lieux et aux mêmes périodes ? | Concentration spatiale et temporelle conservée ; effets ambivalents laissés dans la correction. |
| Histoire | declaration-droits-homme-1789 | QCM | Choisis la bonne réponse. En quelle année est adoptée la Déclaration des droits de l’homme et du citoyen française ? | En quelle année la Déclaration des droits de l’homme et du citoyen a-t-elle été adoptée en France ? | Titre complet et France distinguent ce texte de la déclaration universelle de 1948. Une seule idée dans le vrai/faux. |
| Histoire | declaration-droits-homme-1789 | TRUE_FALSE | Vrai ou faux : Adoptée en août 1789, la Déclaration affirme des principes de liberté, d’égalité juridique, de souveraineté nationale et de garanties contre l’arbitraire. | La Déclaration des droits de l’homme et du citoyen affirme le principe d’égalité juridique. | Titre complet et France distinguent ce texte de la déclaration universelle de 1948. Une seule idée dans le vrai/faux. |
| Histoire | declaration-droits-homme-1789 | SHORT_ANSWER | En quelle année est adoptée la Déclaration des droits de l’homme et du citoyen française ? | En quelle année la France a-t-elle adopté la Déclaration des droits de l’homme et du citoyen ? | Titre complet et France distinguent ce texte de la déclaration universelle de 1948. Une seule idée dans le vrai/faux. |
| Histoire | empire-mongol-expansion | QCM | Choisis la bonne réponse. Quel chef est à l’origine des grandes conquêtes de l’Empire mongol au XIIIe siècle ? | Quel chef lance les grandes conquêtes mongoles au XIIIe siècle ? | D’un seul tenant explicite contigu : ne pas prétendre au plus vaste empire de toute catégorie. |
| Histoire | empire-mongol-expansion | TRUE_FALSE | Vrai ou faux : Au XIIIe siècle, les conquêtes mongoles créent le plus vaste empire terrestre contigu de l’histoire, reliant de vastes régions d’Eurasie. | Au XIIIe siècle, les conquêtes mongoles créent le plus vaste empire terrestre d’un seul tenant de l’histoire. | D’un seul tenant explicite contigu : ne pas prétendre au plus vaste empire de toute catégorie. |
| Histoire | empire-mongol-expansion | SHORT_ANSWER | Quel chef est à l’origine des grandes conquêtes de l’Empire mongol au XIIIe siècle ? | Qui lance les grandes conquêtes de l’Empire mongol au XIIIe siècle ? | D’un seul tenant explicite contigu : ne pas prétendre au plus vaste empire de toute catégorie. |
| Histoire | guerres-religion-france | QCM | Choisis la bonne réponse. Quel édit de 1598 accorde des droits limités aux protestants en France ? | Quel édit accorde des droits limités aux protestants en France en 1598 ? | Date, territoire et droits limités conservés ; rivalités politiques restent dans la correction. |
| Histoire | guerres-religion-france | TRUE_FALSE | Vrai ou faux : Les guerres de Religion françaises sont une série de conflits du XVIe siècle entre catholiques et protestants, dans un contexte de rivalités politiques. | Au XVIe siècle, les guerres de Religion en France opposent catholiques et protestants. | Date, territoire et droits limités conservés ; rivalités politiques restent dans la correction. |
| Histoire | guerres-religion-france | SHORT_ANSWER | Quel édit de 1598 accorde des droits limités aux protestants en France ? | Comment s’appelle l’édit de 1598 qui accorde des droits limités aux protestants en France ? | Date, territoire et droits limités conservés ; rivalités politiques restent dans la correction. |
| Histoire | monarchie-absolue-louis-xiv | QCM | Choisis la bonne réponse. Quel palais devient un centre politique et symbolique du pouvoir de Louis XIV ? | Quel palais devient un centre politique et symbolique du pouvoir de Louis XIV ? | Pas de capitale unique ni d’absence absolue de contre-pouvoirs ; réponses Versailles et variantes conservées. |
| Histoire | monarchie-absolue-louis-xiv | TRUE_FALSE | Vrai ou faux : Le règne de Louis XIV renforce la centralisation monarchique et la mise en scène du pouvoir royal, sans supprimer tous les contre-pouvoirs locaux et institutionnels. | Louis XIV renforce le pouvoir royal sans supprimer tous les contre-pouvoirs locaux et institutionnels. | Pas de capitale unique ni d’absence absolue de contre-pouvoirs ; réponses Versailles et variantes conservées. |
| Histoire | monarchie-absolue-louis-xiv | SHORT_ANSWER | Quel palais devient un centre politique et symbolique du pouvoir de Louis XIV ? | Sous Louis XIV, quel palais devient un centre politique et symbolique du pouvoir royal ? | Pas de capitale unique ni d’absence absolue de contre-pouvoirs ; réponses Versailles et variantes conservées. |
| Histoire | shoah-genocide-nazi | QCM | Choisis la bonne réponse. Quel terme désigne le génocide des Juifs d’Europe perpétré par le régime nazi et ses collaborateurs ? | Comment appelle-t-on le génocide des Juifs d’Europe commis par les nazis et leurs collaborateurs ? | Génocide, victimes et responsables conservés ; commis remplace perpétré sans atténuer le fait. |
| Histoire | shoah-genocide-nazi | TRUE_FALSE | Vrai ou faux : La Shoah est le génocide des Juifs d’Europe perpétré par l’Allemagne nazie et ses collaborateurs pendant la Seconde Guerre mondiale. | La Shoah est le génocide des Juifs d’Europe commis par les nazis et leurs collaborateurs pendant la Seconde Guerre mondiale. | Génocide, victimes et responsables conservés ; commis remplace perpétré sans atténuer le fait. |
| Histoire | shoah-genocide-nazi | SHORT_ANSWER | Quel terme désigne le génocide des Juifs d’Europe perpétré par le régime nazi et ses collaborateurs ? | Quel nom désigne le génocide des Juifs d’Europe commis par les nazis et leurs collaborateurs ? | Génocide, victimes et responsables conservés ; commis remplace perpétré sans atténuer le fait. |
| Politique & Institutions | citoyennete-nationalite-droits | QCM | Choisis la bonne réponse. Quel terme désigne le lien juridique entre une personne et un État ? | Comment appelle-t-on le lien juridique entre une personne et un État ? | Le lien juridique reste précis ; droits de vote et citoyenneté ne sont pas assimilés automatiquement. |
| Politique & Institutions | citoyennete-nationalite-droits | TRUE_FALSE | Vrai ou faux : La nationalité établit un lien juridique entre une personne et un État, tandis que la citoyenneté renvoie notamment à la participation politique et aux droits associés. | La nationalité établit un lien juridique entre une personne et un État. | Le lien juridique reste précis ; droits de vote et citoyenneté ne sont pas assimilés automatiquement. |
| Politique & Institutions | citoyennete-nationalite-droits | SHORT_ANSWER | Quel terme désigne le lien juridique entre une personne et un État ? | Quel nom donne-t-on au lien juridique entre une personne et un État ? | Le lien juridique reste précis ; droits de vote et citoyenneté ne sont pas assimilés automatiquement. |
| Politique & Institutions | corruption-transparence-integrite-publique | QCM | Choisis la bonne réponse. Quel terme désigne l’abus d’une fonction confiée pour obtenir un avantage indu ? | Comment appelle-t-on l’abus d’une fonction confiée pour obtenir un avantage auquel on n’a pas droit ? | Avantage indu expliqué dans les questions ; ne pas réduire la corruption au seul pot-de-vin. |
| Politique & Institutions | corruption-transparence-integrite-publique | TRUE_FALSE | Vrai ou faux : La corruption implique l’abus d’une fonction ou d’un pouvoir confié afin d’obtenir un avantage indu ; la prévention repose notamment sur la transparence, le contrôle et les sanctions. | La corruption consiste à abuser d’une fonction ou d’un pouvoir confié pour obtenir un avantage indu. | Avantage indu expliqué dans les questions ; ne pas réduire la corruption au seul pot-de-vin. |
| Politique & Institutions | corruption-transparence-integrite-publique | SHORT_ANSWER | Quel terme désigne l’abus d’une fonction confiée pour obtenir un avantage indu ? | Quel nom désigne l’abus d’une fonction confiée pour obtenir un avantage auquel on n’a pas droit ? | Avantage indu expliqué dans les questions ; ne pas réduire la corruption au seul pot-de-vin. |
| Politique & Institutions | etat-unitaire-etat-federal | QCM | Choisis la bonne réponse. Quel type d’État répartit constitutionnellement les compétences entre la fédération et des entités fédérées ? | Dans quel type d’État la Constitution répartit-elle les compétences entre la fédération et les entités fédérées ? | Constitution et compétences garanties conservées ; fédération et entités fédérées restent techniques mais nécessaires. |
| Politique & Institutions | etat-unitaire-etat-federal | TRUE_FALSE | Vrai ou faux : Un État unitaire possède un ordre constitutionnel central unique, tandis qu’un État fédéral répartit constitutionnellement les compétences entre fédération et entités fédérées. | Dans un État fédéral, la Constitution répartit les compétences entre la fédération et les entités fédérées. | Constitution et compétences garanties conservées ; fédération et entités fédérées restent techniques mais nécessaires. |
| Politique & Institutions | etat-unitaire-etat-federal | SHORT_ANSWER | Quel type d’État répartit constitutionnellement les compétences entre la fédération et des entités fédérées ? | Comment appelle-t-on un État où la Constitution partage les compétences entre la fédération et les entités fédérées ? | Constitution et compétences garanties conservées ; fédération et entités fédérées restent techniques mais nécessaires. |
| Politique & Institutions | liberte-presse-pluralisme | QCM | Choisis la bonne réponse. Quel terme désigne la diversité des voix et des sources d’information accessibles ? | Comment appelle-t-on la diversité des voix et des sources d’information accessibles ? | Pluralisme et liberté de la presse distingués ; aucune absence totale de règles suggérée. |
| Politique & Institutions | liberte-presse-pluralisme | TRUE_FALSE | Vrai ou faux : La liberté de la presse protège la possibilité d’informer et de critiquer le pouvoir, tandis que le pluralisme désigne la diversité des voix et des sources accessibles. | La liberté de la presse protège la possibilité d’informer et de critiquer le pouvoir. | Pluralisme et liberté de la presse distingués ; aucune absence totale de règles suggérée. |
| Politique & Institutions | liberte-presse-pluralisme | SHORT_ANSWER | Quel terme désigne la diversité des voix et des sources d’information accessibles ? | Quel terme désigne la diversité des voix et des sources d’information accessibles ? | Inchangée : énoncé déjà clair et précis.  |
| Politique & Institutions | separation-pouvoirs-regimes | QCM | Choisis la bonne réponse. Quel type de régime repose sur la responsabilité politique du gouvernement devant le Parlement ? | Dans quel type de régime le gouvernement est-il politiquement responsable devant le Parlement ? | Responsabilité politique, pas responsabilité pénale ; la comparaison avec le régime présidentiel quitte le vrai/faux. |
| Politique & Institutions | separation-pouvoirs-regimes | TRUE_FALSE | Vrai ou faux : Les régimes parlementaires reposent sur la responsabilité politique du gouvernement devant le Parlement, tandis que les régimes présidentiels distinguent davantage les mandats exécutif et législatif. | Dans un régime parlementaire, le gouvernement est politiquement responsable devant le Parlement. | Responsabilité politique, pas responsabilité pénale ; la comparaison avec le régime présidentiel quitte le vrai/faux. |
| Politique & Institutions | separation-pouvoirs-regimes | SHORT_ANSWER | Quel type de régime repose sur la responsabilité politique du gouvernement devant le Parlement ? | Comment appelle-t-on un régime où le gouvernement est politiquement responsable devant le Parlement ? | Responsabilité politique, pas responsabilité pénale ; la comparaison avec le régime présidentiel quitte le vrai/faux. |
| Sciences | antibiotiques-resistance-selection | QCM | Choisis la bonne réponse. Comment nomme-t-on la résistance de bactéries à des antibiotiques qui les éliminaient auparavant ? | Comment appelle-t-on la résistance de bactéries aux antibiotiques qui les éliminaient auparavant ? | Résistance des bactéries, pas du patient ; pression de sélection reste précise et demande un arbitrage de difficulté. |
| Sciences | antibiotiques-resistance-selection | TRUE_FALSE | Vrai ou faux : L’antibiorésistance apparaît lorsque des micro-organismes peuvent survivre à des médicaments qui les éliminaient auparavant ; l’usage des antibiotiques exerce une pression de sélection. | L’usage des antibiotiques exerce une pression de sélection sur les bactéries. | Résistance des bactéries, pas du patient ; pression de sélection reste précise et demande un arbitrage de difficulté. |
| Sciences | antibiotiques-resistance-selection | SHORT_ANSWER | Comment nomme-t-on la résistance de bactéries à des antibiotiques qui les éliminaient auparavant ? | Quel nom donne-t-on à la résistance de bactéries aux antibiotiques qui les éliminaient auparavant ? | Résistance des bactéries, pas du patient ; pression de sélection reste précise et demande un arbitrage de difficulté. |
| Sciences | methode-scientifique-hypothese-reproductibilite | QCM | Choisis la bonne réponse. Comment nomme-t-on une proposition scientifique testable que l’on confronte aux observations ? | Comment appelle-t-on une proposition scientifique testable que l’on compare aux observations ? | Testable et confrontation aux observations conservés ; une hypothèse ne devient pas une certitude. |
| Sciences | methode-scientifique-hypothese-reproductibilite | TRUE_FALSE | Vrai ou faux : La recherche scientifique formule des hypothèses testables, confronte les prédictions aux observations et expose les méthodes afin que les résultats puissent être évalués et, si possible, reproduits. | La recherche scientifique confronte les prédictions de ses hypothèses aux observations. | Testable et confrontation aux observations conservés ; une hypothèse ne devient pas une certitude. |
| Sciences | methode-scientifique-hypothese-reproductibilite | SHORT_ANSWER | Comment nomme-t-on une proposition scientifique testable que l’on confronte aux observations ? | Quel nom donne-t-on à une proposition scientifique testable que l’on confronte aux observations ? | Testable et confrontation aux observations conservés ; une hypothèse ne devient pas une certitude. |
| Sciences | reactions-chimiques-conservation-masse | QCM | Choisis la bonne réponse. Dans une réaction chimique ordinaire, que doit-on conserver pour chaque élément en équilibrant l’équation ? | Pour chaque élément, que faut-il conserver quand on équilibre l’équation d’une réaction chimique ordinaire ? | Chaque élément et réaction ordinaire conservés ; ne pas suggérer que le nombre de molécules reste inchangé. |
| Sciences | reactions-chimiques-conservation-masse | TRUE_FALSE | Vrai ou faux : Dans une réaction chimique ordinaire, les atomes sont réarrangés ; le nombre de chaque type d’atome est conservé, ce qui impose d’équilibrer l’équation. | Une réaction chimique ordinaire conserve le nombre d’atomes de chaque élément. | Chaque élément et réaction ordinaire conservés ; ne pas suggérer que le nombre de molécules reste inchangé. |
| Sciences | reactions-chimiques-conservation-masse | SHORT_ANSWER | Dans une réaction chimique ordinaire, que doit-on conserver pour chaque élément en équilibrant l’équation ? | Quand on équilibre une réaction chimique ordinaire, que faut-il conserver pour chaque élément ? | Chaque élément et réaction ordinaire conservés ; ne pas suggérer que le nombre de molécules reste inchangé. |
| Sciences | tectonique-plaques-cycle-roches | QCM | Choisis la bonne réponse. Quel type de roches résulte de transformations à l’état solide sous l’effet de pression et de température ? | Quelles roches résultent de transformations à l’état solide sous l’effet de la pression et de la température ? | État solide indispensable pour distinguer le métamorphisme de la formation magmatique. |
| Sciences | tectonique-plaques-cycle-roches | TRUE_FALSE | Vrai ou faux : Le cycle des roches décrit les transformations entre roches magmatiques, sédimentaires et métamorphiques sous l’effet de processus géologiques. | Le cycle des roches décrit les transformations entre roches magmatiques, sédimentaires et métamorphiques. | État solide indispensable pour distinguer le métamorphisme de la formation magmatique. |
| Sciences | tectonique-plaques-cycle-roches | SHORT_ANSWER | Quel type de roches résulte de transformations à l’état solide sous l’effet de pression et de température ? | Comment appelle-t-on les roches transformées à l’état solide par la pression et la température ? | État solide indispensable pour distinguer le métamorphisme de la formation magmatique. |
| Sciences | thermodynamique-premier-second-principe | QCM | Un système reçoit 100 J de chaleur et fournit 30 J de travail : quelle est la variation de son énergie interne ? | Un système reçoit 100 J de chaleur et fournit 30 J de travail. De combien varie son énergie interne ? | Travail fourni et chaleur reçue explicitent les signes ; affirmation fausse conservée. La notion physique reste exigeante. |
| Sciences | thermodynamique-premier-second-principe | TRUE_FALSE | Vrai ou faux : Dans la convention ΔU = Q − W, le travail fourni par le système augmente son énergie interne à chaleur reçue constante. | Selon ΔU = Q − W, avec W le travail fourni, ce travail augmente l’énergie interne à chaleur reçue constante. | Travail fourni et chaleur reçue explicitent les signes ; affirmation fausse conservée. La notion physique reste exigeante. |
| Sciences | thermodynamique-premier-second-principe | SHORT_ANSWER | Quelle grandeur d'état varie selon le bilan de chaleur et de travail dans le premier principe de la thermodynamique ? | Quelle énergie du système varie selon la chaleur reçue et le travail échangé, dans le premier principe de la thermodynamique ? | Travail fourni et chaleur reçue explicitent les signes ; affirmation fausse conservée. La notion physique reste exigeante. |
| Sport | blessure-sport-prevention-charge | QCM | Choisis la bonne réponse. Quel aspect de l’entraînement doit progresser graduellement pour limiter les risques liés à une hausse trop rapide ? | Quel aspect de l’entraînement faut-il augmenter progressivement pour limiter les risques liés à une hausse trop rapide ? | Progression et limitation des risques, sans promettre zéro blessure. Charge garde ses deux variantes validées. |
| Sport | blessure-sport-prevention-charge | TRUE_FALSE | Vrai ou faux : La prévention des blessures combine préparation physique, progression de la charge, technique, récupération et prise en compte des facteurs individuels. | Prévenir les blessures demande notamment une progression de la charge d’entraînement et une récupération adaptée. | Progression et limitation des risques, sans promettre zéro blessure. Charge garde ses deux variantes validées. |
| Sport | blessure-sport-prevention-charge | SHORT_ANSWER | Quel aspect de l’entraînement doit progresser graduellement pour limiter les risques liés à une hausse trop rapide ? | Que faut-il augmenter progressivement à l’entraînement pour limiter les risques liés à une hausse trop rapide ? | Progression et limitation des risques, sans promettre zéro blessure. Charge garde ses deux variantes validées. |
| Sport | cyclisme-tour-etapes-maillot | QCM | Choisis la bonne réponse. Quelle grandeur cumulée détermine généralement le classement général d’une course cycliste par étapes ? | En cyclisme, quelle grandeur cumulée détermine généralement le classement général d’une course par étapes ? | Temps cumulé et généralement préservent les bonifications et règles propres aux épreuves. |
| Sport | cyclisme-tour-etapes-maillot | TRUE_FALSE | Vrai ou faux : Une course cycliste par étapes additionne plusieurs journées de compétition ; le classement général dépend généralement du temps cumulé, avec des classements annexes. | En cyclisme, le classement général d’une course par étapes dépend généralement du temps cumulé. | Temps cumulé et généralement préservent les bonifications et règles propres aux épreuves. |
| Sport | cyclisme-tour-etapes-maillot | SHORT_ANSWER | Quelle grandeur cumulée détermine généralement le classement général d’une course cycliste par étapes ? | Quelle grandeur additionne-t-on généralement pour établir le classement général d’une course cycliste par étapes ? | Temps cumulé et généralement préservent les bonifications et règles propres aux épreuves. |
| Sport | frequence-cardiaque-zones-effort | QCM | Choisis la bonne réponse. Quel indicateur compte les battements du cœur par unité de temps pendant l’effort ? | Quel indicateur mesure le nombre de battements du cœur par unité de temps pendant l’effort ? | Définition temporelle conservée ; la fréquence cardiaque ne mesure pas à elle seule toute l’intensité de l’effort. |
| Sport | frequence-cardiaque-zones-effort | TRUE_FALSE | Vrai ou faux : La fréquence cardiaque est un indicateur de l’effort cardiovasculaire, mais elle varie avec la chaleur, le stress, la fatigue, l’hydratation et les caractéristiques individuelles. | Pendant l’effort, la fréquence cardiaque peut varier avec la chaleur, le stress ou la fatigue. | Définition temporelle conservée ; la fréquence cardiaque ne mesure pas à elle seule toute l’intensité de l’effort. |
| Sport | frequence-cardiaque-zones-effort | SHORT_ANSWER | Quel indicateur compte les battements du cœur par unité de temps pendant l’effort ? | Comment appelle-t-on le nombre de battements du cœur par unité de temps ? | Définition temporelle conservée ; la fréquence cardiaque ne mesure pas à elle seule toute l’intensité de l’effort. |
| Sport | sport-handicap-inclusion | QCM | Choisis la bonne réponse. Quel objectif vise à permettre une participation sportive équitable par des adaptations de l’environnement ou des règles ? | Quel objectif cherche à rendre la participation sportive équitable en adaptant l’environnement ou les règles ? | Objectif d’inclusion, pas nom d’un équipement ; adaptations possibles et non systématiques. |
| Sport | sport-handicap-inclusion | TRUE_FALSE | Vrai ou faux : L’inclusion sportive cherche à permettre une participation équitable en adaptant l’environnement, les règles ou les équipements lorsque c’est pertinent. | L’inclusion sportive peut passer par des adaptations des règles, de l’environnement ou des équipements. | Objectif d’inclusion, pas nom d’un équipement ; adaptations possibles et non systématiques. |
| Sport | sport-handicap-inclusion | SHORT_ANSWER | Quel objectif vise à permettre une participation sportive équitable par des adaptations de l’environnement ou des règles ? | Comment appelle-t-on l’objectif de participation sportive équitable grâce à des adaptations de l’environnement ou des règles ? | Objectif d’inclusion, pas nom d’un équipement ; adaptations possibles et non systématiques. |
| Sport | volleyball-trois-touches-hors-contre | QCM | Au volleyball en salle, qui peut effectuer la première touche de l’équipe après un contact de contre ? | Au volleyball en salle, qui peut toucher le ballon en premier dans son équipe après un contre ? | Volleyball en salle indispensable ; trois touches maximum, contre exclu, et joueur ayant contré autorisé. Vrai/faux conservé. |
| Sport | volleyball-trois-touches-hors-contre | TRUE_FALSE | Au volleyball en salle, une équipe doit toujours utiliser exactement trois touches avant de renvoyer le ballon. | Au volleyball en salle, une équipe doit toujours utiliser exactement trois touches avant de renvoyer le ballon. | Inchangée : énoncé déjà clair et précis.  |
| Sport | volleyball-trois-touches-hors-contre | SHORT_ANSWER | Quel contact est exclu du décompte des trois touches d’équipe au volleyball en salle ? | Au volleyball en salle, quel contact ne compte pas parmi les trois touches autorisées à l’équipe ? | Volleyball en salle indispensable ; trois touches maximum, contre exclu, et joueur ayant contré autorisé. Vrai/faux conservé. |

## C. Revue éditoriale et arbitrages

### Seconde passe

Les 105 formulations ont été confrontées aux quatre options, à la bonne réponse, à toutes les variantes acceptées et aux corrections existantes. La seconde lecture a précisé sept énoncés : le résultat de la transformation des roches, la convention de travail fourni, le rôle politique et symbolique du palais royal (deux questions), la technique de Hokusai et la production de tissu (deux questions). Le premier contrôle technique a ensuite détecté un prompt normalisé identique QCM/rappel sur la dette publique. Le rappel utilise maintenant « représente-t-elle » ; la notion stock/flux reste la même. Cette adaptation satisfait le validateur sans revendiquer une diversité pédagogique.

Le vrai/faux de l’avantage comparatif citait seulement « cet exemple » : il rappelle maintenant les valeurs A = 2 et B = 4 et peut être posé indépendamment du QCM. L’affirmation sur B reste fausse. Le calcul thermodynamique garde chaleur reçue, travail fourni et les unités ; sa formule précise le sens de W. Aucune équivalence de réponse inventée.

### Difficulté restante et vocabulaire nécessaire

- `thermodynamique-premier-second-principe` : les signes de ΔU = Q − W, la chaleur et le travail restent difficiles malgré un énoncé accessible. Le QCM est niveau 2, le rappel niveau 3. Un accompagnement pédagogique ou un recalibrage demanderait un chantier distinct.
- `avantage-comparatif-specialisation` : le renoncement au blé et le raisonnement économique doivent rester explicites. Les deux pays et les deux valeurs sont conservés dans chaque exercice ; la longueur du rappel est justifiée.
- `etat-unitaire-etat-federal` et `separation-pouvoirs-regimes` : compétences constitutionnelles, entités fédérées et responsabilité politique restent techniques. Retirer ces notions créerait une confusion avec la décentralisation ou la responsabilité pénale.
- `metropolisation-fonctions-commandement` et `banque-centrale-politique-monetaire` : activités stratégiques et conditions monétaires restent abstraites. Les remplacer par croissance des villes ou inflation seule modifierait la connaissance évaluée.
- `antibiotiques-resistance-selection` : pression de sélection reste dans le vrai/faux, niveau 2 ; un exemple concret exigerait une validation éditoriale supplémentaire. L’énoncé n’affirme pas que le patient devient résistant.
- `moliere-comedie-caractere` : avarice reste imposé par le rappel ; la demande demeure précise, mais le lexique peut être difficile pour un débutant.
- `deficit-public-dette-publique` : stock/flux reste la distinction attendue ; une reformulation demandant une définition libre serait incompatible avec la solution unique Stock.

### Réponses acceptées restrictives — aucune variante ajoutée

Les réponses courtes ont été vérifiées contre les données existantes, sans promettre une validation sémantique automatique. Des formes plausibles restent à arbitrer : « un récitatif », « l’avarice », « État fédéral » contre « fédération », « métropolisation » contre la simple « urbanisation », « régime parlementaire » contre « parlementaire », « nombre d’atomes de chaque élément » contre « Nombre d’atomes », ou « durée cumulée » contre « Temps ». Il ne faut pas annoncer ces formulations comme acceptées sans revue explicite des variantes. Le correcteur V1.6 normalise l’orthographe, pas les synonymes non validés.

Les fiches aux variantes déjà explicites (Hokusai, Pacifique, Versailles, taux de chômage, énergie interne, antibiorésistance, charge et contre) gardent exactement ces listes. Les noms et l’année 1789 conservent les protections du correcteur.

### Options et corrections hors périmètre

- Plusieurs distracteurs restent caricaturaux : score/spectateurs/stade pour la charge, natalité/chômage pour les taux directeurs, photosynthèse/fermentation pour l’antibiorésistance. La longueur de certaines options révèle aussi la réponse plausible. Prompts seuls ne suffisent pas à améliorer ces QCM.
- Les QCM à choix stock/flux et les calculs simples restent très guidés ; leurs niveaux ne sont pas changés.
- Sur Louis XIV, le rôle **politique et symbolique** reste explicitement demandé, pour éviter d’élargir la question à tout palais fréquenté par le roi. Relire la distinction avec les autres palais lors d’une revue des options.
- La correction vrai/faux du clair-obscur est générique (« l’un des points essentiels de la fiche ») et peu pédagogique. Elle reste intacte par contrainte.
- Les références éditoriales existantes n’ont pas fait l’objet d’une nouvelle vérification exhaustive de liens. Aucun fait, source ou date de consultation ajouté. Le contrôle décrit la compatibilité avec les contenus fournis, pas une approbation automatique.

### Énoncés proches

Comparaison sur les 900 interactions en minuscules, sans accents ni ponctuation : aucune collision normalisée impliquant le lot 02. Ce contrôle ne mesure pas l’équivalence des connaissances : les 28 recouvrements pédagogiques restent consignés même lorsque les formulations diffèrent.

## D. Validations techniques

Commandes relancées localement le 2026-10-10, après la dernière correction pour les contrôles affectés. Les échecs intermédiaires (validation, qualité, hardening et suite sessions) provenaient tous du prompt identique de la dette publique ; ils ont été corrigés sans affaiblir les tests. Aucun échec final.

| Commande ou contrôle | Résultat |
|---|---|
| node scripts/validate-all-content.mjs | PASS — 300 fiches, 900 interactions, 0 erreur |
| node scripts/audit-content-quality-v2.mjs --check | PASS — 0 erreur, 7 avertissements identiques à l’instantané |
| node scripts/test-content-model-v2.mts | PASS — schéma V2, compatibilité V1 et protection des 50 fiches historiques |
| node scripts/test-content-quality-v2.mts | PASS — gates, doublons probables et immutabilité |
| node scripts/test-alpha-content-hardening-v1.mts | PASS — isolation pending, fixtures bloquantes et CLI sans écriture de contenu |
| node scripts/test-learning-cards-v1.mts | PASS — 300 correspondances, rendu statique et payload public |
| node scripts/test-short-answer-grading-v1-6.mts | PASS — 66 cas, variantes explicites et valeurs protégées |
| node scripts/test-diagnostic-seven-v1.mts | PASS — historique à 7 questions, reprise et validation serveur |
| node scripts/test-diagnostic-two-stage-v1-6.mts | PASS — 10+30 SHORT_ANSWER, 7 domaines, onboarding historique, exclusions, reprise et concurrence |
| node scripts/test-diagnostic-equivalence-v1-6.mts | PASS — registre, exclusions serveur et insuffisance contrôlée |
| node scripts/test-diagnostic-profile-v1-6.mts | PASS — quatre états, CTA accessibles, statistiques et dix badges conservés |
| node scripts/test-session-engine-v1.mjs | PASS — 10 suites locales, Express, récompenses et sortie Factory des 300 fiches |
| node scripts/test-mission-gameplay-v2.mts | PASS — scoring, combos, médailles et dernières tentatives |
| node scripts/test-trainable-knowledge-v1.mjs | PASS — catalogue de 300, 50 missions historiques et cas invalides |
| node scripts/test-review-session-v1.mts | PASS — planification des révisions |
| npm.cmd run lint | PASS |
| node node_modules/typescript/bin/tsc --noEmit | PASS |
| npm.cmd run build | PASS — compilation et 59 pages générées |
| git diff --check | PASS |
| Comparaison logique avec l’instantané avant lot 02 | PASS — seuls les prompts de 35 nouvelles fiches changent |
| SHA-256 des fichiers hors lot 02 et du lot 01 | PASS — 265 JSON et les deux documents du lot 01 intacts octet par octet |
| Préservation Git | PASS — branche, HEAD et stash inchangés ; aucun fichier indexé |
| Contrôle de l’aperçu HTML | PASS — 35 fiches, 105 questions concordantes, aucun script, réseau ou solution sérialisée |
| Énoncés normalisés sur les 900 interactions | PASS — aucune collision impliquant le lot 02 |

Les sept avertissements préexistants sont tous `REDUNDANT_ANSWERS`, hors lot : `equateur-hemispheres-terre`, `formation-himalaya-collision-plaques`, `impressionnisme-lumiere-instant`, `inflation-pouvoir-achat`, `nil-mer-mediterranee`, `offre-demande-prix`, `productivite-horaire-valeur-ajoutee`. Comparaison programmatique avec l’instantané : avertissements strictement identiques. Les warnings Node de type de module sont préexistants. Le diagnostic injecte volontairement une erreur de stockage pour vérifier sa gestion ; son test retourne PASS.

Les tests PostgreSQL n’ont pas été lancés. Aucun test connecté de joueur ni vérification en production revendiqués. Aucun import, migration ou écriture Supabase. L’aperçu HTML est autonome et permet uniquement une relecture locale : pas de script ni d’appel réseau, ni solutions, options correctes ou réponses acceptées sérialisées.

### Fichiers du lot 02

- `content/nodes/arts-culture/clair-obscur-peinture-baroque.json`
- `content/nodes/arts-culture/composantes-opera.json`
- `content/nodes/arts-culture/grande-vague-hokusai-estampe.json`
- `content/nodes/arts-culture/moliere-comedie-caractere.json`
- `content/nodes/arts-culture/motifs-geometriques-art-islamique.json`
- `content/nodes/economie/avantage-comparatif-specialisation.json`
- `content/nodes/economie/banque-centrale-politique-monetaire.json`
- `content/nodes/economie/deficit-public-dette-publique.json`
- `content/nodes/economie/mecanismes-panique-bancaire.json`
- `content/nodes/economie/taux-chomage-population-active.json`
- `content/nodes/geographie/energie-renouvelable-mix-energetique.json`
- `content/nodes/geographie/metropolisation-fonctions-commandement.json`
- `content/nodes/geographie/pacifique-plus-grand-bassin-oceanique.json`
- `content/nodes/geographie/relief-erosion-sedimentation.json`
- `content/nodes/geographie/tourisme-masse-impacts-territoires.json`
- `content/nodes/histoire/declaration-droits-homme-1789.json`
- `content/nodes/histoire/empire-mongol-expansion.json`
- `content/nodes/histoire/guerres-religion-france.json`
- `content/nodes/histoire/monarchie-absolue-louis-xiv.json`
- `content/nodes/histoire/shoah-genocide-nazi.json`
- `content/nodes/politique-institutions/citoyennete-nationalite-droits.json`
- `content/nodes/politique-institutions/corruption-transparence-integrite-publique.json`
- `content/nodes/politique-institutions/etat-unitaire-etat-federal.json`
- `content/nodes/politique-institutions/liberte-presse-pluralisme.json`
- `content/nodes/politique-institutions/separation-pouvoirs-regimes.json`
- `content/nodes/sciences/antibiotiques-resistance-selection.json`
- `content/nodes/sciences/methode-scientifique-hypothese-reproductibilite.json`
- `content/nodes/sciences/reactions-chimiques-conservation-masse.json`
- `content/nodes/sciences/tectonique-plaques-cycle-roches.json`
- `content/nodes/sciences/thermodynamique-premier-second-principe.json`
- `content/nodes/sport/blessure-sport-prevention-charge.json`
- `content/nodes/sport/cyclisme-tour-etapes-maillot.json`
- `content/nodes/sport/frequence-cardiaque-zones-effort.json`
- `content/nodes/sport/sport-handicap-inclusion.json`
- `content/nodes/sport/volleyball-trois-touches-hors-contre.json`

- `docs/editorial/QUESTIONS_CLAIRES_LOT_02.md` : rapport et tableau complet des 105 questions.
- `docs/editorial/QUESTIONS_CLAIRES_LOT_02.html` : aperçu local des mêmes 105 énoncés avant/après.

Par rapport au début de cette tâche : 35 JSON modifiés et deux documents créés. Par rapport à HEAD : 70 JSON modifiés (lots 01 et 02), plus les quatre documents non suivis des deux lots. Aucun fichier moteur, test, configuration, migration ou environnement modifié.

## E. Avancement et arrêt

- Lot 01 : 35 fiches conservées intégralement, dont la dernière passe.
- Lot 02 : 35 nouvelles fiches relues en deux passes.
- Total : **70 fiches examinées sur 300**, 210 questions examinées et 201 reformulées.
- Restantes : **180 fiches non historiques et 50 fiches historiques protégées**.

Arrêt après ce lot. Attendre la validation humaine du tableau et des arbitrages avant un lot 03. Aucun commit, push, PR, import ni déploiement.
