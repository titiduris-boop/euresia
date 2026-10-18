# Culture G V3 — Lot pilote accessible : 70 questions

> **BROUILLON ÉDITORIAL · Aucun contenu de production modifié.** Les formulations proposées, clés de QCM, verdicts de vrai/faux, variantes et explications doivent être validés avant toute publication. Les retours de la bêta fermée indiquent que **les sujets et les questions actuels sont trop complexes**.

## Le changement de cap

- Nous avons **remplacé les sujets trop techniques**, et pas seulement raccourci les phrases. Le lot reprend 70 connaissances distinctes du catalogue V2 actuel : des lieux, des personnages, des événements, des situations de la vie quotidienne et quelques découvertes.
- **50 QCM · 16 vrai/faux · 4 réponses courtes** : contrairement à la première version du pilote (21 / 21 / 28), les réponses libres sont réservées à des faits aux réponses naturelles et déjà connues du correcteur.
- **39 questions Découverte et 31 Curiosité** dans **ce pilote d'accueil uniquement**. Les niveaux 3–5 et **14 sujets avancés vérifiés** sont maintenus pour les joueurs de maîtrise satisfaisante à experte : voir [le parcours progressif](MODELE_PROGRESSIF_DIFFICULTE_V3.md). Les niveaux de ce lot sont *proposés*, non enregistrés dans l'application.
- **26 libellés de bonnes réponses QCM réécrits** (certains changent de cible), **5 valeurs vrai/faux inversées**. Toute modification des solutions doit être contrôlée sur le fond et dans le correcteur avant toute nouvelle release.
- Le catalogue en production reste sur `culture-g-v2-f67f6a8af8591ee4` ; **aucun UUID, score ou contenu actif n'est touché**.

## Comparatif par domaine

Les tableaux présentent **la nouvelle question et la réponse visée**. Les propositions complètes de QCM (4 choix), les solutions privées V2, les corrections avant/après et les métadonnées de revue figurent dans les sept fichiers `pilote/*.json`.

### Économie

| Format | V2 actuellement active | V3 accessible proposée | Réponse envisagée | Niveau |
| --- | --- | --- | --- | --- |
| QCM | Dans une boutique, tous les prix sont affichés en euros. À quoi sert ici la monnaie ? | **Une pomme coûte 1 € et un pain 2 €. À quoi sert l’euro dans cette comparaison ?** | À comparer les prix | Découverte |
| QCM | Vous placez 100 € à 10 % d’intérêt annuel, réinvesti chaque année. Combien aurez-vous après deux ans, sans frais ni impôts ? | **Tu places 100 € à 10 % d’intérêt par an, sans retirer les gains. Combien as-tu après deux ans ?** | 121 € | Curiosité |
| QCM | Il reste très peu de billets pour un concert très demandé. Dans un marché où les prix peuvent varier, que risque-t-il de se passer ? | **Un concert affiche presque complet alors que beaucoup de gens cherchent des billets. Que peuvent faire les prix ?** | Ils peuvent augmenter | Découverte |
| QCM | Quel indicateur sert à mesurer la valeur de la production réalisée dans un pays sur une année ? | **Quel indicateur sert à mesurer la production réalisée dans un pays sur une année ?** | Le PIB | Curiosité |
| QCM | Pour calculer le taux de chômage, à quel groupe compare-t-on le nombre de personnes au chômage ? | **Pour calculer le taux de chômage, à quel groupe compare-t-on les personnes au chômage ?** | Aux personnes en emploi ou au chômage | Curiosité |
| QCM | Vous empruntez pour acheter un logement et voulez connaître à l’avance le taux prévu au contrat. Quel prêt choisissez-vous ? | **Pour son crédit immobilier, Léa veut un taux qui ne change pas. Quel prêt choisit-elle ?** | Un prêt à taux fixe | Découverte |
| QCM | Sur une fiche de paie, quel montant correspond au salaire avant déduction des cotisations salariales ? | **Sur une fiche de paie, quel montant apparaît avant le retrait des cotisations salariales ?** | Le salaire brut | Découverte |
| Vrai/Faux | Pendant une période d’inflation, tous les produits n’augmentent pas forcément au même rythme. | **En période d’inflation, certains produits peuvent tout de même devenir moins chers.** | Vrai | Découverte |
| Vrai/Faux | Même seul sur son marché, un vendeur doit tenir compte du prix que les clients sont prêts à payer. | **Quand une entreprise est seule à vendre un produit, elle peut augmenter son prix sans jamais perdre de clients.** | Faux | Curiosité |
| Vrai/Faux | Acheter une obligation revient généralement à prêter de l’argent à celui qui l’émet. | **Acheter une obligation revient généralement à prêter de l’argent à son émetteur.** | Vrai | Curiosité |

**Points pédagogiques à contrôler :**
- `monnaie-trois-fonctions-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `offre-demande-equilibre-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `pib-definition-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `monopole-pouvoir-marche-vf` — verdict vrai/faux changé ; vérifier la solution et les trois distracteurs avant intégration.

### Sciences

| Format | V2 actuellement active | V3 accessible proposée | Réponse envisagée | Niveau |
| --- | --- | --- | --- | --- |
| QCM | Quand on range les planètes en partant du Soleil, laquelle vient en premier ? | **Quelle planète du Système solaire se trouve le plus près du Soleil ?** | Mercure | Découverte |
| QCM | Quelle durée correspond à un tour de la Terre autour du Soleil ? | **Combien de temps la Terre met-elle, environ, pour faire le tour du Soleil ?** | Un an | Découverte |
| QCM | Quel savant italien améliore une lunette et la tourne vers le ciel en 1609 ? | **Quel savant italien a observé les lunes de Jupiter avec une lunette au XVIIe siècle ?** | Galilée | Curiosité |
| QCM | De quoi une plante verte se sert-elle pour fabriquer des sucres grâce à la photosynthèse ? | **Grâce à la lumière, les plantes fabriquent des sucres. Quels ingrédients utilisent-elles notamment ?** | De l’eau et du dioxyde de carbone | Curiosité |
| QCM | Un virus ne peut pas produire seul de nouveaux virus. De quoi a-t-il besoin pour se multiplier ? | **Les antibiotiques servent à traiter certaines infections. Contre quoi agissent-ils ?** | Des bactéries | Découverte |
| QCM | Quel phénomène atmosphérique naturel rend la surface de la Terre plus chaude qu’elle ne le serait sans certains gaz ? | **Quel phénomène naturel aide à maintenir la surface de la Terre suffisamment chaude ?** | L’effet de serre | Découverte |
| QCM | Quelle molécule peut-on analyser dans un échantillon de salive pour étudier des liens de parenté ? | **Quelle molécule contient une grande partie de nos informations héréditaires ?** | L’ADN | Découverte |
| Vrai/Faux | Une paille plongée dans l’eau peut paraître cassée à cause du changement de direction de la lumière entre l’eau et l’air. | **Une paille dans un verre d’eau peut paraître tordue à cause de la lumière.** | Vrai | Découverte |
| Vrai/Faux | Un antibiotique peut favoriser les bactéries résistantes en éliminant des bactéries sensibles. | **Les antibiotiques permettent de soigner directement la grippe, qui est causée par un virus.** | Faux | Découverte |
| QCM | Quel indicateur permet de comparer l’acidité d’un jus de citron et celle de l’eau ? | **Pour comparer l’acidité d’un jus de citron et de l’eau, quelle mesure utilise-t-on ?** | Le pH | Curiosité |

**Points pédagogiques à contrôler :**
- `revolution-terre-duree-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `photosynthese-reactifs-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `bacteries-virus-differences-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `antibiotiques-resistance-selection-vrai-faux` — verdict vrai/faux changé ; vérifier la solution et les trois distracteurs avant intégration.

### Politique & Institutions

| Format | V2 actuellement active | V3 accessible proposée | Réponse envisagée | Niveau |
| --- | --- | --- | --- | --- |
| QCM | En France, quelles deux assemblées forment ensemble le Parlement ? | **Quelles sont les deux assemblées du Parlement français ?** | L’Assemblée nationale et le Sénat | Découverte |
| QCM | Lors des élections européennes, quelle institution les citoyens de l’Union élisent-ils directement ? | **Lors des élections européennes, pour quelle institution les citoyens votent-ils ?** | Le Parlement européen | Découverte |
| QCM | Une commune prend un arrêté. Quel représentant de l’État peut en contrôler la légalité ? | **Qui représente l’État français dans un département ?** | Le préfet | Découverte |
| QCM | Après les élections municipales françaises, qui choisit le maire ? | **Après les élections municipales, qui choisit le maire en France ?** | Les conseillers municipaux | Curiosité |
| QCM | Pourquoi éviter de confier à la même autorité le soin de faire les lois, de les appliquer et de juger ? | **Pourquoi répartir les pouvoirs entre différentes institutions ?** | Pour éviter qu’une seule autorité concentre tout le pouvoir | Curiosité |
| QCM | Les électeurs doivent approuver ou rejeter directement un texte, plutôt que choisir des représentants. Quel vote organise-t-on ? | **Comment appelle-t-on un vote où les citoyens répondent directement à une question ?** | Un référendum | Découverte |
| QCM | D’après la Constitution française, qui est chargé de définir et de conduire la politique nationale ? | **Selon la Constitution, qui conduit la politique de la nation en France ?** | Le Gouvernement | Curiosité |
| Vrai/Faux | La liberté de la presse permet aux journalistes d’enquêter sur les gouvernants et de critiquer leur action. | **La liberté de la presse permet de critiquer les décisions du gouvernement.** | Vrai | Découverte |
| Vrai/Faux | La loi de séparation de 1905 garantit aussi la liberté de conscience et le libre exercice des cultes, sous réserve de l’ordre public. | **En France, la loi de 1905 interdit à tous les habitants de pratiquer une religion.** | Faux | Découverte |
| Vrai/Faux | Pour les questions importantes, l’Assemblée générale de l’ONU doit réunir les deux tiers des membres présents et votants. | **À l’Assemblée générale des Nations unies, chaque État membre dispose d’une voix.** | Vrai | Curiosité |

**Points pédagogiques à contrôler :**
- `conseil-municipal-affaires-commune-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `separation-pouvoirs-principe-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `separation-eglise-etat-laicite-vrai-faux` — verdict vrai/faux changé ; vérifier la solution et les trois distracteurs avant intégration.

### Arts & Culture

| Format | V2 actuellement active | V3 accessible proposée | Réponse envisagée | Niveau |
| --- | --- | --- | --- | --- |
| QCM | Quel héros de la mythologie grecque tente de rejoindre Ithaque après la guerre de Troie ? | **Dans L’Odyssée, quel héros cherche à rentrer sur son île d’Ithaque ?** | Ulysse | Découverte |
| QCM | La Grande Vague de Kanagawa n’est pas une peinture à l’huile. Avec quelle technique a-t-elle été produite ? | **La célèbre Grande Vague de Kanagawa est une œuvre venue de quel pays ?** | Du Japon | Découverte |
| QCM | Quel film Pixar sorti en 1995 est considéré comme le premier long métrage entièrement animé par ordinateur ? | **Dans quel film d’animation rencontre-t-on Woody et Buzz l’Éclair ?** | Toy Story | Découverte |
| QCM | En quelle année les frères Lumière organisent-ils leur célèbre séance de cinéma payante à Paris ? | **Quels frères français sont célèbres pour leurs premières projections de cinéma en 1895 ?** | Les frères Lumière | Découverte |
| QCM | Quel peintre néerlandais a réalisé La Nuit étoilée, avec son ciel plein de tourbillons ? | **Quel peintre a réalisé La Nuit étoilée et son ciel aux grands tourbillons ?** | Vincent van Gogh | Découverte |
| QCM | Quelle manière de peindre associe-t-on souvent aux impressionnistes, comme Monet ? | **Qu’essaient souvent de saisir les peintres impressionnistes, comme Monet ?** | Les effets changeants de la lumière | Curiosité |
| QCM | Quel personnage de Molière est célèbre pour son obsession de l’argent ? | **Quel écrivain a créé le personnage avare d’Harpagon au théâtre ?** | Molière | Curiosité |
| QCM | En quelle année a-t-on entendu pour la première fois la Neuvième Symphonie de Beethoven à Vienne ? | **Quel compositeur a écrit la Neuvième Symphonie, associée à l’Ode à la joie ?** | Ludwig van Beethoven | Curiosité |
| Vrai/Faux | Quand un lieu entre au patrimoine mondial, il devient automatiquement la propriété de l’UNESCO. | **Un site inscrit au patrimoine mondial devient automatiquement la propriété de l’UNESCO.** | Faux | Découverte |
| Vrai/Faux | Tous les films réalisés en Inde appartiennent à Bollywood. | **Bollywood désigne à lui seul tous les films produits en Inde.** | Faux | Curiosité |

**Points pédagogiques à contrôler :**
- `grande-vague-hokusai-estampe-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `lumiere-date-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `impressionnisme-caracteristique-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `moliere-comedie-caractere-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.

### Géographie

| Format | V2 actuellement active | V3 accessible proposée | Réponse envisagée | Niveau |
| --- | --- | --- | --- | --- |
| QCM | En traversant l’équateur, on passe entre quelles deux moitiés du globe ? | **L’équateur sépare la Terre en quelles deux grandes moitiés ?** | Nord et Sud | Découverte |
| QCM | Sur les cartes traditionnelles, quelle longitude sert de point de départ au méridien de Greenwich ? | **Sur un globe, quelle longitude correspond au méridien de Greenwich ?** | 0° | Curiosité |
| QCM | Quelle affirmation est juste à propos de la taille de l’océan Pacifique ? | **Quel est le plus grand océan de notre planète ?** | L’océan Pacifique | Découverte |
| QCM | Quand on annonce de la pluie pour demain, parle-t-on de météo ou de climat ? | **Quand on annonce de la pluie pour demain, parle-t-on de météo ou de climat ?** | De météo | Découverte |
| QCM | Sur un globe terrestre, quelle coordonnée indique si vous êtes au nord ou au sud de l’équateur ? | **Quelle coordonnée indique si une ville est au nord ou au sud de l’équateur ?** | La latitude | Curiosité |
| QCM | Les plaques tectoniques regroupent la croûte terrestre et la partie supérieure rigide du manteau. Comment s’appelle cette enveloppe ? | **Le mouvement des plaques terrestres est à l’origine de quel phénomène ?** | De nombreux séismes | Découverte |
| Réponse courte | Dans quel pays se trouve le grand delta du Nil, visible comme un éventail vert sur les images satellites ? | **Dans quel pays le Nil termine-t-il son cours avant de se jeter dans la Méditerranée ?** | égypte / l'égypte | Découverte |
| QCM | Lors d’une tempête, l’eau de mer recouvre temporairement la promenade d’une ville côtière. Quel phénomène se produit ? | **Pendant une tempête, la mer recouvre une rue normalement sèche. Que s’est-il passé ?** | Une inondation par la mer | Découverte |
| Vrai/Faux | Un pays situé à la source d’un fleuve peut toujours l’utiliser sans tenir compte des pays en aval. | **Un barrage sur un fleuve peut modifier la quantité d’eau reçue dans un autre pays, en aval.** | Vrai | Curiosité |
| Vrai/Faux | Le tourisme de masse peut créer des emplois tout en accentuant la pression sur l’eau, les transports et les logements. | **Le tourisme peut créer des emplois et, en même temps, rendre les logements plus chers pour les habitants.** | Vrai | Découverte |

**Points pédagogiques à contrôler :**
- `equateur-hemispheres-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `pacifique-plus-grand-bassin-oceanique-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `climat-meteo-difference-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `latitude-longitude-coordonnees-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.

### Histoire

| Format | V2 actuellement active | V3 accessible proposée | Réponse envisagée | Niveau |
| --- | --- | --- | --- | --- |
| Réponse courte | Quel fleuve coule en Mésopotamie aux côtés de l’Euphrate ? | **La Mésopotamie se situe entre l’Euphrate et un autre grand fleuve. Lequel ?** | Tigre / le Tigre | Curiosité |
| Réponse courte | Durant quel mois de 1989 les Berlinois peuvent-ils enfin franchir librement le mur ? | **En quel mois de 1989 le mur de Berlin a-t-il été ouvert ?** | novembre / en novembre | Curiosité |
| QCM | Quelle technique Gutenberg perfectionne-t-il en Europe au XVe siècle ? | **Quel personnage a perfectionné l’imprimerie à caractères mobiles en Europe au XVe siècle ?** | Johannes Gutenberg | Découverte |
| QCM | Qui dirige au départ l’expédition qui quitte l’Espagne en 1519 et accomplira le premier tour du monde ? | **Quel navigateur dirigeait au départ l’expédition qui a réalisé le premier tour du monde ?** | Ferdinand Magellan | Curiosité |
| QCM | Pourquoi l’année 476 sert-elle de repère à la fin de l’Empire romain d’Occident ? | **Quelle partie de l’Empire romain a conventionnellement pris fin en 476 ?** | L’Empire romain d’Occident | Curiosité |
| QCM | Qui proclame en 1804 l’indépendance de l’ancienne colonie française de Saint-Domingue ? | **Quel pays des Caraïbes a proclamé son indépendance en 1804 après une révolution contre l’esclavage ?** | Haïti | Curiosité |
| QCM | Comment appelle-t-on une guerre qui mobilise largement les usines et la population civile, en plus des armées ? | **Pourquoi dit-on que la Première Guerre mondiale a été une « guerre totale » ?** | Car soldats, civils et usines participaient à l’effort de guerre | Curiosité |
| QCM | De quel royaume Alexandre le Grand était-il roi avant de conquérir une grande partie de l’Empire perse ? | **De quel royaume Alexandre le Grand était-il roi ?** | De Macédoine | Curiosité |
| Vrai/Faux | Le charbon a joué un rôle majeur dans le développement des usines pendant la première révolution industrielle. | **Le charbon a beaucoup servi à faire fonctionner les machines des premières usines industrielles.** | Vrai | Découverte |
| Vrai/Faux | En 1789, les droits proclamés par la Déclaration n’étaient pas appliqués de façon égale à toutes les populations. | **Dès 1789, les femmes ont obtenu les mêmes droits politiques que les hommes en France.** | Faux | Curiosité |

**Points pédagogiques à contrôler :**
- `gutenberg-innovation-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `empire-romain-occident-476-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `haiti-independance-1804-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `premiere-guerre-mondiale-guerre-totale-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.

### Sport

| Format | V2 actuellement active | V3 accessible proposée | Réponse envisagée | Niveau |
| --- | --- | --- | --- | --- |
| QCM | Dans quelle région du monde les règles du football moderne se sont-elles organisées au XIXe siècle ? | **Dans quel pays les règles du football moderne ont-elles été codifiées au XIXe siècle ?** | En Angleterre | Curiosité |
| QCM | Au Tour de France, que signifie le maillot jaune porté par un coureur ? | **Au Tour de France, que signifie le maillot jaune ?** | Son porteur mène le classement général | Découverte |
| QCM | Quelle distance officielle un marathonien doit-il parcourir ? | **Quelle est la distance officielle d’un marathon ?** | 42,195 kilomètres | Découverte |
| QCM | Quelle ville a accueilli les premiers Jeux olympiques de l’ère moderne en 1896 ? | **Quelle ville a accueilli les premiers Jeux olympiques modernes en 1896 ?** | Athènes | Découverte |
| QCM | Au goalball, pourquoi le ballon contient-il de petites clochettes ? | **Au goalball, comment les joueurs repèrent-ils le ballon sans le voir ?** | Grâce aux clochettes à l’intérieur du ballon | Curiosité |
| QCM | Au basket international, combien de secondes une équipe a-t-elle normalement pour tenter un tir ? | **Au basketball, combien de secondes a-t-on normalement pour tenter un tir ?** | 24 secondes | Curiosité |
| Réponse courte | Dans la Grèce antique, les Jeux olympiques revenaient tous les combien d’années ? | **Dans la Grèce antique, tous les combien d’années les Jeux olympiques étaient-ils organisés ?** | quatre ans / 4 ans | Découverte |
| QCM | Que représentent les cinq anneaux du drapeau olympique ? | **Que représentent les cinq anneaux sur le drapeau olympique ?** | L’union des continents et des athlètes | Découverte |
| Vrai/Faux | Les femmes participaient déjà aux premiers Jeux olympiques modernes, en 1896. | **Les femmes participaient déjà aux premiers Jeux olympiques modernes d’Athènes en 1896.** | Faux | Curiosité |
| Vrai/Faux | Au football, un joueur peut être sanctionné pour hors-jeu en recevant directement une rentrée de touche. | **Au football, un joueur peut être sanctionné pour hors-jeu sur un ballon reçu directement d’une rentrée de touche.** | Faux | Curiosité |

**Points pédagogiques à contrôler :**
- `histoire-football-regles-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `maillot-jaune-classement-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.
- `goalball-ballon-sonore-masque-qcm` — bonne réponse réétiquetée ou cible simplifiée ; vérifier la solution et les trois distracteurs avant intégration.

## Garde-fous du test bêta

- Lire les questions **sans afficher d'abord la correction** et noter *clarté, intérêt, adéquation au niveau*. Le fait de réussir la réponse ne suffit pas à approuver la question.
- Pour chaque QCM, vérifier que les trois distracteurs sont **plausibles mais faux** et que le choix correct correspond à l'énoncé actuel (pas à l'ancien).
- Pour chaque vrai/faux, lire l'affirmation sans l'ancienne correction : confirmer univoquement le verdict, notamment les cinq inversions.
- Pour les quatre réponses courtes, tester une réponse ordinaire (ex. Tigre, novembre, Égypte, « quatre ans ») avec le validateur réel, y compris les variantes accentuées.
- Les sept domaines doivent rester variés pendant l'essai : pas de suite de dix définitions d'économie ou de thermodynamique.
- Au moins cinq testeurs avec différents niveaux de culture générale ; conserver leurs commentaires qualitatifs et remplacer toute question ressentie comme injuste.
- Même validé par les joueurs, ce lot **ne couvre pas les 830 autres questions**. Il ne suffit pas à autoriser la diffusion publique de tout le catalogue : révision graduelle, tests et release immuable ensuite.

## État technique

- Source V2 conservée dans le champ `base` de chaque fichier JSON.
- Propositions V3 isolées dans `proposed`. Tous les éléments restent au statut `A_VALIDER` et portent `EDITORIAL_DRAFT_NOT_FOR_IMPORT`.
- Revue hors ligne : `docs/editorial/v3/ATELIER_REVUE_70.html` — questions et réponses dans la page, sans accès à Supabase.
- Validation automatique : `node scripts/test-culture-g-v3-pilot.mjs`. Les tests structurels ne garantissent pas à eux seuls l'exactitude factuelle.
- Aucune migration, aucun changement de composants React ni de base de données.
