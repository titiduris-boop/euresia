# Questions claires — bilan global des 300 connaissances

Branche : `feat/questions-claires-v1`. HEAD inchangé : `38c1c21cdd0252705da2ae060180fcb69cb578e5`. Revue locale terminée, sans commit, push, PR, import, migration, synchronisation ou déploiement.

## Couverture complète

**300/300 connaissances et 900/900 interactions examinées. 635 prompts réellement reformulés ; 265 conservés.** Les 230 restantes ont chacune été relues deux fois. Les 70 des lots précédents ont été préservées, pas réécrites une troisième fois. 262 JSON diffèrent de HEAD et 38 restent intégralement inchangés.

| Lot | Fiches | Questions | Reformulées | Conservées |
| --- | --- | --- | --- | --- |
| Lot 01 | 35 | 105 | 103 | 2 |
| Lot 02 | 35 | 105 | 98 | 7 |
| 230 restantes | 230 | 690 | 434 | 256 |

| Domaine | Fiches | Questions | Reformulées | Conservées | true | false |
| --- | --- | --- | --- | --- | --- | --- |
| Arts & Culture | 44 | 132 | 71 | 61 | 28 | 16 |
| Économie | 42 | 126 | 91 | 35 | 30 | 12 |
| Géographie | 42 | 126 | 93 | 33 | 34 | 8 |
| Histoire | 45 | 135 | 91 | 44 | 36 | 9 |
| Politique & Institutions | 42 | 126 | 96 | 30 | 37 | 5 |
| Sciences | 46 | 138 | 102 | 36 | 30 | 16 |
| Sport | 39 | 117 | 91 | 26 | 28 | 11 |

Couverture historique : **50/50 fiches, 150/150 questions**, dont 50 prompts modifiés sur 33 fiches et 100 énoncés conservés. 17 fiches historiques restent intégralement conservées.

Le catalogue comporte trois interactions par fiche, mais pas toujours une de chaque type : **302 QCM, 300 TRUE_FALSE et 298 SHORT_ANSWER**. SXSW et Galilée ont chacun deux QCM et aucun rappel. Cette particularité préexistante reste inchangée ; elle ne justifie aucune modification de type ou de solution.

## Qualité éditoriale

Longueur moyenne, découpage sur les espaces : **15,4 mots avant → 13,0 après**. Pour les seules 230 restantes : 14,2 → 12,7 mots. 11 énoncés dépassent encore 20 mots. La précision prévaut sur le nombre de mots ; les niveaux de difficulté n’ont pas été modifiés.

Les consignes répétitives disparaissent des QCM. Les affirmations à plusieurs propositions sont recentrées sur une idée. Les sigles sans contexte et pronoms renvoyant à une autre carte sont explicités lorsque cela ne donne pas la réponse. Les conditions réglementaires et scientifiques restent présentes. Les exercices déjà satisfaisants sont conservés.

### Arbitrages et restrictions conservés

- **Arts & Culture** : Angkor : le rappel accepte les ouvrages/infrastructures hydrauliques, pas nécessairement « canaux » ou « réservoirs » seuls. Montage : les termes parallèle/alterné diffèrent selon les traditions ; l’explication et certaines corrections méritent une mise en cohérence hors prompts. SXSW conserve deux QCM et un vrai/faux, sans rappel. Les voûtes en berceau, le contrepoint et certains procédés artistiques restent techniques.

- **Économie** : Le rappel sur les externalités exige « effet externe » et reste circulaire ; celui sur l’impôt progressif peut laisser hésiter entre taux moyen et marginal. Les formulations ont été conservées lorsque la restriction des réponses empêchait une amélioration sûre. Actif/passif et monnaie scripturale restent des termes nécessaires. Aucun nouveau synonyme économique n’est validé.

- **Géographie** : Minerais : « Inégale » est la seule réponse acceptée au rappel ; la formulation reste contrainte par cet adjectif et les options hétérogènes. Coriolis, mousson et unités marines ne doivent pas perdre leurs conditions. Le schéma classique de transition démographique reste explicitement qualifié. Les ZEE demandent un nombre de milles marins, pas des kilomètres.

- **Histoire** : Code d’Hammurabi : le rappel est désormais autonome grâce à Babylone et à la date approximative vers 1750 avant notre ère, sans nommer le roi dans la question. Nalanda : distinguer la durée de l’institution de celle du site archéologique avant d’approuver la durée acceptée. Routes de la soie : les deux phrases acceptées au rappel sont restrictives ; aucune réponse plus courte n’est inventée. Routes transsahariennes : le rappel demande un exemple mais les variantes se limitent à l’or et au sel.

- **Politique & Institutions** : Les rappels sur la Commission, le Parlement et le Conseil demandent les noms complets présents dans les solutions ; aucun nouvel ordre de mots n’est promis. Les nombres d’articles, majorités, délais et conditions juridiques sont préservés. « Normes internes », « promulgation » et « juridiction » restent techniques lorsqu’une substitution serait imprécise. Aucun audit d’actualité juridique n’est revendiqué.

- **Sciences** : Catalyseur : le rappel sur la voie alternative est abstrait et les variantes restent contraintes ; conservé. Entropie, activité des ions, jeux de chromosomes et allèles restent techniques. Galilée conserve deux QCM et un vrai/faux sans rappel. Microbiote/microbiome sont distingués sans modifier la correction. Certaines explications utilisent encore des mots plus complexes que les prompts.

- **Sport** : Les cadres rugby à XV, nage libre, quatre nages individuel et tie-break standard sont indispensables. Les rappels numériques ne disposent pas tous de variantes avec unités ; les instructions de saisie sont conservées/précisées. Nage libre n’est pas assimilée à une obligation de crawl. Les noms complets et la classification sportive restent restrictifs dans les lots précédents. Aucun nouveau règlement ni conseil d’entraînement n’est ajouté.

Ces réserves ne sont pas automatiquement approuvées. Les options parfois caricaturales, les corrections génériques et les niveaux discutables ne peuvent pas être corrigés par les seuls prompts. Les restrictions des lots 01/02 (non-alignés, ordre administratif, bénéfices nets, classification sportive) demeurent documentées dans leurs rapports. Aucune équivalence sémantique ni réponse supplémentaire n’est inventée ; une formulation plausible n’est pas annoncée comme acceptée sans présence dans les données.

La revue utilise les données et corrections déjà fournies, sans nouvelle vérification exhaustive des références externes ni preuve de rendu dans le jeu connecté. Les fichiers approuvés restent dans leur statut existant ; ce chantier ne les approuve pas à nouveau. Les nouveaux textes ne sont pas synchronisés avec Supabase.

### Recouvrements QCM / rappel

Un contrôle strict des cibles trouve **154 fiches** dont une bonne option QCM et une variante de rappel ont un texte identique après casse/accents/ponctuation normalisés. C’est un indicateur textuel reproductible, pas un inventaire exhaustif des équivalences pédagogiques. Les 29 et 28 recouvrements des lots 01/02 proviennent, eux, de la lecture des solutions et restent dans leurs rapports. Ne pas additionner ces métriques de définition différente.

Le QCM reconnaît et le rappel restitue : ces recouvrements sont conservés, sans chercher une diversité syntaxique artificielle. Les connaissances équivalentes entre fiches restent également à arbitrer ; aucun regroupement, suppression ou modification du registre V1.6 n’a été effectué.

- `abolition-esclavage-atlantique`
- `acides-bases-ph-echelle`
- `actions-obligations-differences`
- `administration-prefet-maire`
- `adn-genes-chromosomes`
- `agriculture-intensive-agroecologie`
- `alexandre-grand-conquetes-heritage`
- `antibiotiques-resistance-selection`
- `arcs-voutes-architecture-romaine`
- `athletisme-distances-pistes`
- `atome-noyau-electrons`
- `avantage-comparatif-specialisation`
- `bacteries-virus-differences`
- `balance-commerciale-balance-paiements`
- `banque-centrale-politique-monetaire`
- `basketball-origines-nba-fiba`
- `biens-publics-rivalite-exclusion`
- `biodiversite-especes-ecosystemes`
- `blessure-sport-prevention-charge`
- `cellule-organites-fonctions`
- `chanson-de-geste-roland`
- `chef-etat-chef-gouvernement`
- `chomage-structurel-conjoncturel`
- `chute-empire-romain-occident`
- `citoyennete-nationalite-droits`
- `clair-obscur-peinture-baroque`
- `climat-meteo-difference`
- `collectivites-territoriales-competences`
- `constitution-suprematie-normes`
- `construction-europeenne-etapes`
- `conteneurisation-commerce-mondial`
- `corruption-transparence-integrite-publique`
- `courants-marins-thermohaline`
- `croisades-causes-consequences`
- `croissance-developpement-difference`
- `croissance-extensive-intensive`
- `cycle-economique-recession`
- `cyclisme-dopage-histoire`
- `cyclisme-tour-etapes-maillot`
- `decentralisation-deconcentration`
- `declaration-droits-homme-1789`
- `decolonisation-independance-processus`
- `deficit-public-dette-publique`
- `democratie-athenienne-limites`
- `democratie-representative-principes`
- `desertification-causes-consequences`
- `dopage-sport-controles`
- `droit-international-traite-coutume`
- `droits-fondamentaux-conventions`
- `effet-serre-naturel-renforce`
- `empire-byzantin-constantinople`
- `empire-mongol-expansion`
- `empreinte-carbone-cycle-vie`
- `endurance-aerobie-anaerobie`
- `energie-renouvelable-mix-energetique`
- `entrainement-surcharge-recuperation`
- `esport-definition-structures`
- `etat-de-droit-principes`
- `etat-unitaire-etat-federal`
- `fleuves-transfrontaliers-enjeux`
- `force-puissance-vitesse`
- `forets-deforestation-fragmentation`
- `frequence-cardiaque-zones-effort`
- `frontieres-etats-trace-fonctions`
- `genes-alleles-heredite`
- `grands-evenements-sport-impact`
- `guerre-froide-blocs-crises`
- `guerres-mediques-grece-perse`
- `guerres-religion-france`
- `histoire-football-regles`
- `impots-directs-indirects`
- `imprimerie-gutenberg-revolution`
- `inegalites-territoriales-acces-services`
- `inflation-mesure-pouvoir-achat`
- `justice-judiciaire-administrative`
- `latitude-longitude-coordonnees`
- `liberte-presse-pluralisme`
- `littoral-erosion-submersion`
- `lobbying-representation-interets`
- `lois-newton-mouvement`
- `lumiere-refraction-reflexion`
- `mahabharata-epopee-indienne`
- `marathon-distance-42195`
- `mecanismes-panique-bancaire`
- `mediation-arbitrage-justice`
- `mesopotamie-premieres-villes-ecriture`
- `methode-scientifique-hypothese-reproductibilite`
- `metropolisation-fonctions-commandement`
- `microbiome-humain-ecosysteme`
- `migration-solde-migratoire`
- `monarchie-absolue-louis-xiv`
- `mondialisation-flux-reseaux`
- `natation-nages-reglementation`
- `neolithique-sedentarisation-agriculture`
- `offre-demande-travail`
- `ondes-electromagnetiques-spectre`
- `paralympiques-origines-classification`
- `parlement-bicamerisme`
- `partis-politiques-fonctions`
- `pax-romana-empire`
- `performance-mesure-records`
- `photosynthese-respiration-cellulaire`
- `pib-par-habitant-limites`
- `plaques-tectoniques-frontieres`
- `premiere-guerre-mondiale-guerre-totale`
- `pret-taux-fixe-fonctionnement`
- `probabilite-statistique-correlation-causation`
- `progres-technique-productivite`
- `projection-mercator-distortions`
- `reactions-chimiques-conservation-masse`
- `recuperation-sommeil-performance`
- `referendum-democratie-directe`
- `reforme-protestante-causes`
- `regles-arbitrage-var`
- `relativite-restreinte-espace-temps`
- `relief-erosion-sedimentation`
- `renaissance-humanisme-imprimerie`
- `republique-romaine-institutions`
- `responsabilite-gouvernement-motion-censure`
- `ressources-minieres-enjeux-geopolitiques`
- `ressources-renouvelables-non-renouvelables`
- `revolution-francaise-1789-causes`
- `revolution-industrielle-charbon-usine`
- `risque-diversification-portefeuille`
- `risques-naturels-vulnerabilite`
- `rugby-essai-transformation-penalite`
- `salaire-brut-net-cout-travail`
- `scrutin-majoritaire-proportionnel`
- `seismes-magnitude-intensite`
- `selection-naturelle-evolution`
- `separation-eglise-etat-laicite`
- `separation-pouvoirs-montesquieu`
- `separation-pouvoirs-regimes`
- `service-public-principes`
- `shoah-genocide-nazi`
- `sport-feminin-professionnalisation`
- `sport-handicap-inclusion`
- `sport-nutrition-hydratation-effort`
- `sport-sponsoring-droits-medias`
- `systeme-immunitaire-inne-adaptatif`
- `tableau-periodique-elements`
- `taux-interet-nominal-reel`
- `tectonique-plaques-cycle-roches`
- `tennis-jeu-set-match`
- `theorie-big-bang-expansion`
- `tourisme-masse-impacts-territoires`
- `traite-versailles-ordre-europeen`
- `unesco-protection-patrimoine`
- `union-europeenne-commission-parlement-conseil`
- `urbanisation-etalement-urbain`
- `vaccins-memoire-immunitaire`
- `valeur-ajoutee-chiffre-affaires`
- `volcans-types-eruptions`
- `zones-economiques-exclusives`

## Déséquilibre vrai/faux — constat séparé

**223 true (74,3 %) et 77 false (25,7 %) sur les 300 affirmations.** Toutes les solutions sont inchangées. Le déséquilibre reste un chantier pédagogique distinct et ne décrit pas les tirages réellement présentés aux joueurs.

| Lot | true | false |
| --- | --- | --- |
| Lot 01 | 33 | 2 |
| Lot 02 | 30 | 5 |
| 230 restantes | 160 | 70 |

## Préservation et test historique

La comparaison structurée des 300 JSON avec l’instantané, après restauration des seuls prompts, est strictement identique. Les UUID/slugs, ordre et nombre des interactions, types, options, solutions, réponses acceptées, corrections, explications, niveaux, sources et statuts ne changent pas. Les empreintes SHA-256 des 70 fiches et quatre documents précédents sont identiques octet pour octet. HEAD et le stash sont conservés.

Manifeste : `docs/editorial/QUESTIONS_CLAIRES_HISTORICAL_PROMPTS_V1.json`, 50 entrées, avec fichier, slug de connaissance, slug d’interaction et texte exact avant/après. Référence historique inchangée : `8f5f5517a2a5cf9824e76284fcd8abfa9f62525f`.

`scripts/test-content-model-v2.mts` continue de comparer chaque champ historique. Seuls les prompts expressément listés sont remplacés dans la valeur attendue, après contrôle du texte ancien exact contre Git et du nouveau texte exact contre le JSON. L’exception antérieure de dédoublonnage des réponses sous la normalisation figée est conservée. Aucun champ interactions n’est ignoré.

Les sondes de mutation vérifient l’échec pour chacun des 150 prompts historiques, manifesté ou non, puis pour les options, solutions, variantes acceptées, slugs, corrections, types, niveaux, explications, sources et statuts. Les autres assertions V1/V2 et diagrammes demeurent actives. Aucun historique de joueur n’est lu ou modifié : il s’agit de fichiers et de fixtures locales.

## Tests automatisés

| Commande | Résultat |
| --- | --- |
| node scripts/validate-all-content.mjs | PASS |
| node scripts/audit-content-quality-v2.mjs --check | PASS |
| node scripts/test-content-model-v2.mts | PASS |
| node scripts/test-content-quality-v2.mts | PASS |
| node scripts/test-alpha-content-hardening-v1.mts | PASS |
| node scripts/test-learning-cards-v1.mts | PASS |
| node scripts/test-learning-cards-v2.mts | PASS |
| node scripts/test-short-answer-grading-v1-6.mts | PASS |
| node scripts/test-diagnostic-seven-v1.mts | PASS |
| node scripts/test-diagnostic-two-stage-v1-6.mts | PASS |
| node scripts/test-diagnostic-equivalence-v1-6.mts | PASS |
| node scripts/test-diagnostic-profile-v1-6.mts | PASS |
| node scripts/test-session-engine-v1.mjs | PASS |
| node scripts/test-mission-gameplay-v2.mts | PASS |
| node scripts/test-trainable-knowledge-v1.mjs | PASS |
| node scripts/test-review-session-v1.mts | PASS |
| node scripts/test-player-progression-v1.mts | PASS |
| node scripts/test-progression-hardening-v1.mts | PASS |
| node scripts/test-session-candidates-batching-v1.mts | PASS |
| node scripts/test-knowledge-v1.mts | PASS |
| node scripts/test-home-v1.mts | PASS |
| node scripts/test-brain-v1.mts | PASS |
| node scripts/test-profile-badges-v1.mts | PASS |
| node scripts/test-daily-challenge-v1.mts | PASS |
| node scripts/test-daily-challenge-leaderboard-v1-3.mts | PASS |
| node scripts/test-alpha-player-journey-v1.mts | FAIL — assertion de navigation préexistante |
| npm.cmd run lint | PASS |
| node node_modules/typescript/bin/tsc --noEmit | PASS |
| npm.cmd run build | PASS |
| git diff --check | PASS |
| Invariants des 300 JSON, lots précédents, manifeste, énoncés normalisés, aperçu HTML | PASS |

**Un test supplémentaire échoue** : `test-alpha-player-journey-v1.mts:139` attend encore « Mes connaissances » et des destinations sans `mobileLabel`. Le composant utilise déjà « Savoirs » et des labels mobiles. Le test et le composant de navigation sont identiques à HEAD ; cette assertion préexistante est étrangère aux prompts. Une exécution séparée sur une archive Git complète du HEAD `38c1c21cdd0252705da2ae060180fcb69cb578e5`, extraite hors dépôt avec les dépendances locales mais sans `.env.local`, reproduit exactement l’échec à la ligne 139 (« Savoirs »/`mobileLabel`). Cette reproduction ne modifie ni le test ni les composants et n’utilise aucune base de production. Aucun test n’a été désactivé ou assoupli pour la contourner. Les assertions suivantes de ce script ne sont pas réputées exécutées. Sa correction est hors du périmètre autorisé de ce chantier.

Les tests diagnostics couvrent aussi les anciens diagnostics, la reprise, l’onboarding existant et les exclusions 10+30. Le chargement par lots utilise 350 missions et 1 050 interactions factices, avec requêtes bornées, données complètes, erreurs bloquantes et absence d’écriture. Les tests Express et les révisions utilisent des doubles locaux. Les avertissements Node sur le type de module sont préexistants ; l’erreur de stockage volontaire du test diagnostic est une assertion de gestion d’erreur, pas un échec.

La validation confirme 300 fiches, 900 interactions, 0 erreur. L’audit qualité garde 7 avertissements REDUNDANT_ANSWERS identiques à l’instantané, hors nouveaux changements de prompts. Aucun doublon exact d’énoncé après normalisation n’est présent dans les 900 interactions.

Tests SQL/PostgreSQL non exécutés : aucune migration ne change. Aucun import, CLI Supabase, RPC connecté, synchronisation ou test sur les joueurs en production n’a été lancé. Le build charge la configuration locale sans afficher les secrets. Aucun parcours connecté ni vérification factuelle exhaustive des sources n’est présenté comme un test réussi.

### État Git final

Branche `feat/questions-claires-v1` ; HEAD `38c1c21cdd0252705da2ae060180fcb69cb578e5` ; aucun fichier indexé. 262 JSON modifiés, un test historique adapté, les quatre documents des lots précédents et quatre nouveaux documents/manifeste non suivis. Arbre de travail volontairement non propre pour revue. Aucun autre code métier, SQL ou fichier sensible modifié.

Stash conservé : `stash@{0}: On fix/stability-catalog-300-batched-reads-v1: Tests supplementaires stabilite`.

## 15 transformations représentatives

| Domaine | Connaissance | Type | Avant | Après |
| --- | --- | --- | --- | --- |
| Arts & Culture | brecht-distanciation-theatrale | TRUE_FALSE | Chez Brecht, chansons, panneaux ou adresses au public peuvent servir à interrompre l’illusion théâtrale. | Chez Brecht, des chansons ou des panneaux peuvent rappeler au public qu’il assiste à une représentation. |
| Arts & Culture | dante-divine-comedie | TRUE_FALSE | La Divine Comédie est écrite en langue vernaculaire florentine plutôt qu’en latin. | La Divine Comédie est écrite dans la langue courante de Florence, plutôt qu’en latin. |
| Économie | croissance-extensive-intensive | QCM | Choisis la bonne réponse. Quel type de croissance repose sur une meilleure efficacité d’utilisation des facteurs de production ? | Quel type de croissance repose sur une utilisation plus efficace du travail et du capital ? |
| Économie | asymetrie-information-marches | TRUE_FALSE | La sélection adverse concerne généralement la sélection des types ou des risques avant la conclusion du contrat. | La sélection adverse concerne les différences de qualité ou de risque avant la signature d’un contrat. |
| Géographie | frontieres-etats-trace-fonctions | QCM | Choisis la bonne réponse. Quel terme désigne une limite entre des juridictions politiques ? | Comment appelle-t-on une limite entre des territoires soumis à des autorités politiques différentes ? |
| Géographie | conteneurisation-commerce-mondial | TRUE_FALSE | Vrai ou faux : Le conteneur facilite les transferts entre modes de transport. | Un conteneur facilite le passage des marchandises d’un mode de transport à un autre. |
| Histoire | routes-transsahariennes-echanges | QCM | Quel rôle historique ces réseaux de routes jouaient-ils ? | Quel rôle historique les routes transsahariennes jouaient-elles ? |
| Histoire | democratie-athenienne-limites | TRUE_FALSE | Vrai ou faux : Les citoyens masculins participent directement à l’Assemblée. | À Athènes, les citoyens masculins participent directement à l’Assemblée. |
| Politique & Institutions | partis-politiques-fonctions | TRUE_FALSE | Vrai ou faux : Les partis politiques agrègent des préférences, sélectionnent des candidats, structurent les débats et organisent la compétition électorale. | Les partis politiques choisissent des candidats aux élections. |
| Politique & Institutions | qpc-article-61-1 | TRUE_FALSE | Une QPC peut être soulevée à l'occasion d'une instance en cours devant une juridiction. | Une QPC peut être soulevée lors d’une procédure en cours devant une juridiction. |
| Sciences | selection-naturelle-variation-hereditaire | SHORT_ANSWER | La sélection naturelle modifie surtout les caractéristiques d'un individu au cours de sa vie ou la fréquence des traits dans une population au fil de quoi ? | Au fil de quoi la sélection naturelle change-t-elle la fréquence des caractères dans une population ? |
| Sciences | vitesse-lumiere-vide | QCM | Quel ordre de grandeur correspond à c ? | Quel ordre de grandeur correspond à la vitesse de la lumière dans le vide ? |
| Sport | athletisme-distances-pistes | QCM | Choisis la bonne réponse. Combien de mètres mesure une piste d’athlétisme extérieure standard ? Réponds par un nombre. | Combien de mètres mesure un tour de piste d’athlétisme extérieure standard ? |
| Sport | tennis-jeu-set-match | TRUE_FALSE | Vrai ou faux : Au tennis, les points composent un jeu, les jeux composent un set et les sets déterminent le vainqueur du match selon le format prévu. | Au tennis, plusieurs jeux composent un set. |
| Sciences | vaccins-memoire-immunitaire | TRUE_FALSE | Vrai ou faux : Les vaccins exposent le système immunitaire à un antigène ou à ses instructions. | Un vaccin peut présenter au système immunitaire un antigène ou les instructions pour le produire. |

## Rapports et suite

- `docs/editorial/QUESTIONS_CLAIRES_RESTANTES_230.md` : 690 comparaisons et arbitrages par domaine.
- `docs/editorial/QUESTIONS_CLAIRES_RESTANTES_230.html` : aperçu autonome de 230 fiches et 690 interactions, énoncés uniquement.
- `docs/editorial/QUESTIONS_CLAIRES_HISTORICAL_PROMPTS_V1.json` : changements historiques exacts.
- `docs/editorial/QUESTIONS_CLAIRES_BILAN_GLOBAL.md` : présent bilan.

Le chantier éditorial est terminé et prêt à la revue humaine. La campagne n’est pas entièrement verte à cause du test Alpha Player Journey préexistant. Les réserves factuelles et pédagogiques demeurent explicites avant publication. Arrêt sans commit, push ni synchronisation.

## Fichiers JSON modifiés dans la passe des 230

192 JSON, exclusivement `interactions[].prompt`. Les 70 JSON des lots 01/02 restent dans leurs listes précédentes et ne sont pas inclus une seconde fois ci-dessous.

- `content/nodes/arts-culture/allegorie-caverne-platon.json`
- `content/nodes/arts-culture/angkor-ville-temples-hydraulique.json`
- `content/nodes/arts-culture/arcs-voutes-architecture-romaine.json`
- `content/nodes/arts-culture/art-conceptuel-idee-oeuvre.json`
- `content/nodes/arts-culture/brecht-distanciation-theatrale.json`
- `content/nodes/arts-culture/chinua-achebe-roman-postcolonial.json`
- `content/nodes/arts-culture/cinema-bollywood-industrie-codes.json`
- `content/nodes/arts-culture/courant-de-conscience-litterature.json`
- `content/nodes/arts-culture/cubisme-picasso-braque.json`
- `content/nodes/arts-culture/dante-divine-comedie.json`
- `content/nodes/arts-culture/dostoievski-roman-psychologique.json`
- `content/nodes/arts-culture/estampe-japonaise-ukiyo-e.json`
- `content/nodes/arts-culture/fugue-voix-sujet-musical.json`
- `content/nodes/arts-culture/gamelan-indonesien-rythmes-instruments.json`
- `content/nodes/arts-culture/grande-mosquee-djenne-architecture-terre.json`
- `content/nodes/arts-culture/impressionnisme-lumiere-instant.json`
- `content/nodes/arts-culture/mahabharata-epopee-indienne.json`
- `content/nodes/arts-culture/montage-langage-cinematographique.json`
- `content/nodes/arts-culture/neuvieme-symphonie-beethoven.json`
- `content/nodes/arts-culture/odyssee-homere.json`
- `content/nodes/arts-culture/ordres-architecturaux-grecs.json`
- `content/nodes/arts-culture/origines-jazz-nouvelle-orleans.json`
- `content/nodes/arts-culture/perspective-lineaire-renaissance.json`
- `content/nodes/arts-culture/premieres-projections-lumiere-1895.json`
- `content/nodes/arts-culture/renaissance-humanisme-redecouverte-antiquite.json`
- `content/nodes/arts-culture/surrealisme-inconscient.json`
- `content/nodes/arts-culture/sxsw-festival.json`
- `content/nodes/arts-culture/tragedie-grecque-conventions.json`
- `content/nodes/arts-culture/wayang-theatre-ombres-indonesie.json`
- `content/nodes/economie/actions-obligations-differences.json`
- `content/nodes/economie/asymetrie-information-marches.json`
- `content/nodes/economie/avantage-comparatif.json`
- `content/nodes/economie/bien-public-non-rival-non-excluable.json`
- `content/nodes/economie/biens-publics-rivalite-exclusion.json`
- `content/nodes/economie/chomage-structurel-conjoncturel.json`
- `content/nodes/economie/concurrence-parfaite-modele.json`
- `content/nodes/economie/cout-opportunite-meilleure-alternative.json`
- `content/nodes/economie/croissance-developpement-difference.json`
- `content/nodes/economie/croissance-extensive-intensive.json`
- `content/nodes/economie/cycle-economique-recession.json`
- `content/nodes/economie/externalites-couts-sociaux.json`
- `content/nodes/economie/inflation-mesure-pouvoir-achat.json`
- `content/nodes/economie/inflation-pouvoir-achat.json`
- `content/nodes/economie/interets-composes.json`
- `content/nodes/economie/monnaie-fonctions-confiance.json`
- `content/nodes/economie/monnaie-trois-fonctions.json`
- `content/nodes/economie/monopole-pouvoir-marche.json`
- `content/nodes/economie/offre-demande-prix.json`
- `content/nodes/economie/offre-demande-travail.json`
- `content/nodes/economie/pib-mesure-production.json`
- `content/nodes/economie/productivite-horaire-valeur-ajoutee.json`
- `content/nodes/economie/progres-technique-productivite.json`
- `content/nodes/economie/risque-diversification-portefeuille.json`
- `content/nodes/economie/role-banques-commerciales.json`
- `content/nodes/economie/salaire-brut-net-cout-travail.json`
- `content/nodes/economie/taux-directeurs-banque-centrale.json`
- `content/nodes/economie/utilite-marginale-consommateur.json`
- `content/nodes/economie/valeur-ajoutee-chiffre-affaires.json`
- `content/nodes/geographie/bassin-versant-exutoire-commun.json`
- `content/nodes/geographie/circulation-thermohaline-oceanique.json`
- `content/nodes/geographie/climat-meteo-difference.json`
- `content/nodes/geographie/conteneurisation-commerce-mondial.json`
- `content/nodes/geographie/courants-marins-thermohaline.json`
- `content/nodes/geographie/desertification-causes-consequences.json`
- `content/nodes/geographie/dorsale-medio-atlantique-divergence-plaques.json`
- `content/nodes/geographie/effet-coriolis-hemispheres.json`
- `content/nodes/geographie/equateur-hemispheres-terre.json`
- `content/nodes/geographie/fleuves-transfrontaliers-enjeux.json`
- `content/nodes/geographie/formation-himalaya-collision-plaques.json`
- `content/nodes/geographie/frontieres-etats-trace-fonctions.json`
- `content/nodes/geographie/latitude-longitude-coordonnees.json`
- `content/nodes/geographie/migration-solde-migratoire.json`
- `content/nodes/geographie/mondialisation-flux-reseaux.json`
- `content/nodes/geographie/mousson-renversement-saisonnier-vents.json`
- `content/nodes/geographie/pib-par-habitant-limites.json`
- `content/nodes/geographie/plaques-tectoniques-frontieres.json`
- `content/nodes/geographie/projection-mercator-distortions.json`
- `content/nodes/geographie/ressources-minieres-enjeux-geopolitiques.json`
- `content/nodes/geographie/ressources-renouvelables-non-renouvelables.json`
- `content/nodes/geographie/risques-naturels-vulnerabilite.json`
- `content/nodes/geographie/transition-demographique.json`
- `content/nodes/geographie/urbanisation-etalement-urbain.json`
- `content/nodes/geographie/urbanisation-geographie-humaine.json`
- `content/nodes/geographie/volcans-types-eruptions.json`
- `content/nodes/geographie/zones-economiques-exclusives.json`
- `content/nodes/histoire/alexandre-grand-conquetes-heritage.json`
- `content/nodes/histoire/chute-empire-romain-occident.json`
- `content/nodes/histoire/chute-mur-berlin-1989.json`
- `content/nodes/histoire/construction-europeenne-etapes.json`
- `content/nodes/histoire/croisades-causes-consequences.json`
- `content/nodes/histoire/decolonisation-independance-processus.json`
- `content/nodes/histoire/democratie-athenienne-limites.json`
- `content/nodes/histoire/empire-byzantin-constantinople.json`
- `content/nodes/histoire/empire-romain-occident-476.json`
- `content/nodes/histoire/guerres-mediques-grece-perse.json`
- `content/nodes/histoire/imprimerie-gutenberg-revolution.json`
- `content/nodes/histoire/mansa-musa-pelerinage-mali.json`
- `content/nodes/histoire/mesopotamie-premieres-villes-ecriture.json`
- `content/nodes/histoire/neolithique-sedentarisation-agriculture.json`
- `content/nodes/histoire/pax-romana-empire.json`
- `content/nodes/histoire/pierre-rosette-hieroglyphes.json`
- `content/nodes/histoire/premieres-villes-ecriture-mesopotamie.json`
- `content/nodes/histoire/reforme-protestante-causes.json`
- `content/nodes/histoire/renaissance-humanisme-imprimerie.json`
- `content/nodes/histoire/republique-romaine-institutions.json`
- `content/nodes/histoire/revolution-francaise-1789-causes.json`
- `content/nodes/histoire/routes-soie-echanges.json`
- `content/nodes/histoire/routes-transsahariennes-echanges.json`
- `content/nodes/histoire/traite-tordesillas-1494.json`
- `content/nodes/politique-institutions/assemblee-generale-onu-une-voix.json`
- `content/nodes/politique-institutions/collectivites-territoriales-competences.json`
- `content/nodes/politique-institutions/constitution-suprematie-normes.json`
- `content/nodes/politique-institutions/controle-constitutionnalite-article-61.json`
- `content/nodes/politique-institutions/convention-europeenne-droits-homme.json`
- `content/nodes/politique-institutions/decentralisation-deconcentration.json`
- `content/nodes/politique-institutions/declaration-universelle-droits-homme.json`
- `content/nodes/politique-institutions/democratie-representative-principes.json`
- `content/nodes/politique-institutions/droits-fondamentaux-conventions.json`
- `content/nodes/politique-institutions/etat-de-droit-principes.json`
- `content/nodes/politique-institutions/gouvernement-politique-nation-article-20.json`
- `content/nodes/politique-institutions/habeas-corpus-controle-detention.json`
- `content/nodes/politique-institutions/lobbying-representation-interets.json`
- `content/nodes/politique-institutions/motion-censure-assemblee-nationale.json`
- `content/nodes/politique-institutions/navette-parlementaire.json`
- `content/nodes/politique-institutions/parlement-bicamerisme.json`
- `content/nodes/politique-institutions/parlement-francais-deux-chambres.json`
- `content/nodes/politique-institutions/partis-politiques-fonctions.json`
- `content/nodes/politique-institutions/premier-ministre-dirige-action-gouvernement.json`
- `content/nodes/politique-institutions/qpc-article-61-1.json`
- `content/nodes/politique-institutions/referendum-democratie-directe.json`
- `content/nodes/politique-institutions/responsabilite-gouvernement-motion-censure.json`
- `content/nodes/politique-institutions/scrutin-majoritaire-proportionnel.json`
- `content/nodes/politique-institutions/separation-eglise-etat-laicite.json`
- `content/nodes/politique-institutions/separation-pouvoirs-montesquieu.json`
- `content/nodes/politique-institutions/separation-pouvoirs-principe.json`
- `content/nodes/politique-institutions/service-public-principes.json`
- `content/nodes/politique-institutions/union-europeenne-commission-parlement-conseil.json`
- `content/nodes/sciences/acides-bases-ph-echelle.json`
- `content/nodes/sciences/adn-genes-chromosomes.json`
- `content/nodes/sciences/atome-noyau-electrons.json`
- `content/nodes/sciences/bacteries-virus-differences.json`
- `content/nodes/sciences/biodiversite-especes-ecosystemes.json`
- `content/nodes/sciences/cellule-organites-fonctions.json`
- `content/nodes/sciences/cycle-carbone-reservoirs-terre.json`
- `content/nodes/sciences/echelle-ph-logarithmique.json`
- `content/nodes/sciences/effet-doppler-frequence-onde.json`
- `content/nodes/sciences/effet-serre-naturel-renforce.json`
- `content/nodes/sciences/energie-puissance-difference.json`
- `content/nodes/sciences/entropie-seconde-loi-thermodynamique.json`
- `content/nodes/sciences/genes-alleles-heredite.json`
- `content/nodes/sciences/lois-newton-mouvement.json`
- `content/nodes/sciences/mercure-planete-plus-proche-soleil.json`
- `content/nodes/sciences/microbiome-humain-ecosysteme.json`
- `content/nodes/sciences/mitose-repartition-chromosomes.json`
- `content/nodes/sciences/ondes-electromagnetiques-spectre.json`
- `content/nodes/sciences/osmose-membrane-semi-permeable.json`
- `content/nodes/sciences/photosynthese-energie-lumineuse.json`
- `content/nodes/sciences/probabilite-statistique-correlation-causation.json`
- `content/nodes/sciences/selection-naturelle-evolution.json`
- `content/nodes/sciences/selection-naturelle-variation-hereditaire.json`
- `content/nodes/sciences/spectre-electromagnetique-lumiere-visible.json`
- `content/nodes/sciences/tableau-periodique-elements.json`
- `content/nodes/sciences/theorie-big-bang-expansion.json`
- `content/nodes/sciences/theorie-cellulaire-unite-vie.json`
- `content/nodes/sciences/theorie-microbienne-maladies-infectieuses.json`
- `content/nodes/sciences/vaccins-memoire-immunitaire.json`
- `content/nodes/sciences/vitesse-lumiere-vide.json`
- `content/nodes/sport/athletisme-distances-pistes.json`
- `content/nodes/sport/basketball-origines-nba-fiba.json`
- `content/nodes/sport/cyclisme-dopage-histoire.json`
- `content/nodes/sport/dopage-sport-controles.json`
- `content/nodes/sport/endurance-aerobie-anaerobie.json`
- `content/nodes/sport/entrainement-surcharge-recuperation.json`
- `content/nodes/sport/esport-definition-structures.json`
- `content/nodes/sport/fosbury-flop-saut-hauteur.json`
- `content/nodes/sport/goalball-ballon-sonore-masque.json`
- `content/nodes/sport/histoire-football-regles.json`
- `content/nodes/sport/jeux-olympiques-antiques-olympie.json`
- `content/nodes/sport/jeux-olympiques-histoire-symboles.json`
- `content/nodes/sport/maillot-jaune-tour-france.json`
- `content/nodes/sport/natation-nages-reglementation.json`
- `content/nodes/sport/origines-jeux-paralympiques-stoke-mandeville-rome.json`
- `content/nodes/sport/participation-femmes-jeux-olympiques-paris-1900.json`
- `content/nodes/sport/performance-mesure-records.json`
- `content/nodes/sport/quatre-nages-individuel-ordre.json`
- `content/nodes/sport/recuperation-sommeil-performance.json`
- `content/nodes/sport/regles-arbitrage-var.json`
- `content/nodes/sport/rugby-essai-transformation-penalite.json`
- `content/nodes/sport/sport-feminin-professionnalisation.json`
- `content/nodes/sport/sport-nutrition-hydratation-effort.json`
- `content/nodes/sport/tennis-jeu-set-match.json`

- `content/nodes/histoire/code-hammurabi-babylone.json`

## Validation éditoriale finale V1 — six décisions

Sept prompts corrigés dans six fiches. Toutes les autres formulations sont identiques à l’instantané de début de cette passe. Aucun changement hors prompts n’a été nécessaire.

| Fiche / interaction | Avant cette passe | Après |
| --- | --- | --- |
| code-hammurabi-babylone / SHORT_ANSWER | Quel roi de Babylone donne son nom à cette célèbre stèle juridique ? | Vers 1750 avant notre ère, quel roi de Babylone est associé à une célèbre stèle de lois ? |
| separation-pouvoirs-principe / SHORT_ANSWER | Quelle fonction du pouvoir tranche les litiges selon le droit ? | Quel pouvoir est chargé de trancher les litiges selon le droit ? |
| origines-jeux-paralympiques-stoke-mandeville-rome / QCM | Quelle compétition est reconnue comme les premiers Jeux paralympiques ? | Où et en quelle année ont eu lieu les premiers Jeux paralympiques ? |
| histoire-football-regles / SHORT_ANSWER | Où le football moderne s’est-il organisé au XIXe siècle ? | Sur quelle grande île européenne les règles du football moderne se sont-elles structurées au XIXe siècle ? |
| sport-nutrition-hydratation-effort / QCM | Quel groupe de nutriments fournit notamment de l’énergie pendant les efforts prolongés ? | À quel groupe de nutriments appartiennent les sucres et l’amidon, sources d’énergie pendant l’effort ? |
| sport-nutrition-hydratation-effort / SHORT_ANSWER | Comment s’appelle le groupe de nutriments qui fournit notamment de l’énergie pendant les efforts prolongés ? | Comment s’appelle le groupe de nutriments qui comprend les sucres et l’amidon ? |
| echelle-ph-logarithmique / TRUE_FALSE | Passer d’un pH de 4 à 3 change l’acidité comme un simple écart de 1 sur une règle graduée. | Passer d’un pH de 4 à 3 multiplie par deux l’activité des ions hydrogène. |

Hammurabi gagne un contexte autonome ; la séparation des pouvoirs demande le pouvoir judiciaire ; les Jeux paralympiques demandent le lieu et l’année présents dans chaque option. Le football cible une grande île européenne, sans annoncer Grande-Bretagne ; les sucres et l’amidon précisent la famille des glucides, sans exclure l’existence d’autres sources d’énergie. Le vrai/faux du pH affirme un facteur deux et reste faux : la correction conserve le facteur dix sur l’activité des ions hydrogène.

Manifeste historique : 49 → 50 entrées. Pour le pH, seule la valeur `after` existante change. Le rappel d’Hammurabi n’était pas manifesté car il était resté intact : une nouvelle entrée reprend exactement son prompt Git historique en `before`. Les 48 autres entrées sont identiques ; les 49 anciens textes `before` sont conservés. Le test de protection et ses sondes de mutation restent inchangés.

Une exécution séparée sur une archive Git complète du HEAD `38c1c21cdd0252705da2ae060180fcb69cb578e5`, extraite hors dépôt avec les dépendances locales mais sans `.env.local`, reproduit exactement l’échec à la ligne 139 (« Savoirs »/`mobileLabel`). Cette reproduction ne modifie ni le test ni les composants et n’utilise aucune base de production.

Validations relancées lors de cette passe : voir la campagne ci-dessus et le résultat final. Aucun parcours connecté ni écriture Supabase ; tests SQL/PostgreSQL non exécutés.

Résultat final de cette passe : 25 commandes de contenu/non-régression réussies ; ESLint, TypeScript, build et `git diff --check` réussis. Un échec Alpha Player Journey à la ligne 139, reproduit également sur l’archive du HEAD `38c1c21`. Aucune collision d’énoncé normalisé parmi les 900 questions. 262 JSON modifiés au total depuis HEAD (six retouchés dans cette passe), test historique inchangé dans cette passe, huit documents éditoriaux non suivis, aucun fichier indexé. Aucun fichier sensible ou changement hors périmètre.
