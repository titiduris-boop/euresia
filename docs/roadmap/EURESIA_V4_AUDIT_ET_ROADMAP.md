# Eurésia V4 — Audit et conception du moteur d'expérience

Statut : **V4.0 lancé — diagnostic initial, sans modification de production**.

## Objectif
Construire un système de progression compréhensible, juste et motivant pour **tous les joueurs**, sans calibrage spécifique à un compte. Séparer XP cumulatif, KR (estimation de maîtrise) et progression pédagogique.

## Sources examinées
- `lib/learning/knowledge-rating-v0.ts`
- `lib/learning/progression-policy-v3.ts`
- `lib/learning/session-planner-v1.ts`
- `lib/progression/player-progression-model-v1.ts`
- Lecture agrégée des tentatives Supabase. Aucun changement sur les données.

## Faits établis sur la version courante
1. KR V0.1 : score 0–1000, indépendante de l'XP.
2. Difficultés 1–5 ancrées à 300, 450, 600, 750, 900.
3. Chaque connaissance distincte contribue une seule preuve courante au KR (déduplication par `knowledgeNodeId`).
4. Rating du domaine = moyenne pondérée des ratings par connaissance, puis repli vers un prior de 300 : `300 + sqrt(confidence) * (raw - 300)`.
5. Confiance du domaine liée à la confiance des connaissances et à leur nombre distinct : `averageConfidence * (1-exp(-nodeCount/3))`.
6. KR global : 70 % de la moyenne pondérée des domaines évalués et 30 % d'un score de couverture/équilibre. Pénalité d'équilibre proportionnelle à l'écart-type des domaines, plafonnée à 150.
7. Niveau de domaine « établi » seulement si au moins 8 connaissances et confiance ≥0,65. Niveau global établi sous des conditions plus strictes.
8. Sélection adaptative V3 : cycles de difficulté discrets et adaptation d'un niveau si au moins deux erreurs parmi les trois dernières réponses.
9. Les données agrégées observées au lancement de l'audit représentent 473 tentatives avec 49 % de réussite. Cet échantillon ne suffit pas à juger la qualité ou la difficulté du catalogue.

## Hypothèses à vérifier, pas encore des bugs confirmés
- Les réussites répétées sur les mêmes connaissances peuvent ne pas faire progresser visiblement le KR.
- Les variations de confiance et la pénalité d'équilibre peuvent produire des mouvements du KR global contre-intuitifs.
- La progression dépend de la couverture du catalogue ; une zone avec peu de connaissances disponibles peut limiter la hausse observable.
- Le choix adaptatif peut produire trop de questions faciles ou difficiles selon le bassin de missions.
- Des questions mal calibrées peuvent biaiser les estimations de maîtrise.

## Simulations obligatoires avant toute modification
Profils : novice régulier, expert, joueur fragile, irrégulier, spécialiste d'un domaine, généraliste, joueur répétant les mêmes connaissances, joueur découvrant continuellement de nouveaux domaines.

Pour chaque profil, exécuter des trajectoires reproductibles :
- 100 % correct difficulté 1 et difficulté 4 ;
- séquences 80 % correct et 50 % correct ;
- une erreur isolée au milieu d'une série parfaite ;
- répétitions d'un même knowledge node vs apprentissage de nodes distincts ;
- variation d'un domaine, tous les autres constants ;
- reprise après plusieurs jours sans jeu ;
- manque de missions disponibles à la difficulté cible.

Mesures : KR par domaine/global, confiance, variation max par session, XP, difficulté proposée, nombre de connaissances distinctes, gain d'apprentissage.

## Cahier des charges V4 — principes proposés, à valider par simulation
- XP cumulatif, jamais réduit.
- KR estimé par domaine avec indice de fiabilité identifiable ; ne pas présenter un score provisoire comme une vérité précise.
- Traçabilité des contributions de chaque connaissance à la progression.
- Affichage explicite des mouvements de KR et de leur cause ; ne pas confondre KR global et domaine.
- Difficulté adaptée au succès, au niveau, à l'incertitude, à la variété et à la disponibilité du contenu.
- Les erreurs servent à planifier des révisions et non uniquement des pénalités.
- Simulations V3 vs V4 à données identiques, avec seuils d'acceptation avant rollout.
- Aucune réécriture des données existantes avant décision explicite et validation du plan de migration.

## Phases et conditions de passage
- **V4.0 Audit complet** : retrouver les règles d'actualisation mastery/confidence, toutes les écritures et événements de recalcul, produire les trajectoires reproductibles.
- **V4.1 Modèle candidat** : spécification mathématique indépendante des écritures et tests unitaires.
- **V4.2 Adaptation** : simulations de sélection des questions et tests de disponibilité.
- **V4.3 Feedback** : XP, KR, confiance et suggestions pédagogiques compréhensibles.
- **V4.4 Révision** : séquences de consolidation et mesure des connaissances réellement acquises.
- **V4.5 Shadow mode** : rejouer des données avec V3/V4 sans écriture de score, analyser les écarts avant toute migration.

## Risques et garde-fous
- Éviter l'optimisation artificielle pour obtenir mécaniquement des hausses de score.
- Préserver les cohortes d'utilisateurs historiques ; distinguer estimation et progression réelle.
- Conserver l'intégralité des XP, historiques, badges, duels et classements.
- Protéger les données individuelles ; privilégier les agrégats et simulations synthétiques.
- Les résultats du moteur actuel ne démontrent pas encore un défaut : vérifier les effets du modèle et les parcours avant conclusion.

## Prochaine action opérationnelle
Cartographier toutes les fonctions SQL et tous les appels qui écrivent `knowledge_states`, `user_domain_ratings`, `user_global_ratings`, `user_rating_history`, puis construire un banc de simulation reproductible V3/V4 avec des joueurs synthétiques.

## Avancement V4.0 — audit transversal (15 octobre 2026)
- Inspection des déclencheurs SQL sur `attempts`, `mission_runs`, `user_domain_ratings`, `user_global_ratings` et `user_rating_history` : aucun déclencheur identifié qui recalcule directement les KR sur ces cinq tables. Les déclencheurs observés concernent notamment le versionnage, le cycle de vie des missions et les timestamps. **Cela ne prouve pas que les écritures sont uniquement applicatives** : vérifier RPC, server actions et jobs.
- Banc synthétique ajouté : `scripts/audit-v4-rating-synthetic.mts`. Il appelle le calcul V0.1 existant sans connexion réseau ni base, sur des profils débutant, expert, fragile et peu documenté. Il vérifie aussi la déduplication des connaissances et l'indépendance du KR d'un domaine vis-à-vis des preuves d'un autre.
- Exécuter localement : `node --experimental-strip-types scripts/audit-v4-rating-synthetic.mts` (selon la version de Node / les réglages TS du dépôt, un runner TS compatible peut être requis). **Exécution non encore vérifiée dans cet environnement**.
- Prochaine investigation : cartographier le recalcul `mastery/confidence` et ses points d'écriture, puis expliquer les cas contre-intuitifs du KR global et définir des simulations plus longues avec trajectoires par session.

## Implémentation expérimentale V4 candidate 1 — sans activation
- `lib/learning/knowledge-rating-v4.ts` : calcul pur et déterministe de maîtrise, fiabilité et couverture distinctes. **Il s'agit d'un candidat non étalonné**, pas d'un modèle validé scientifiquement ou prêt au lancement.
- `lib/learning/adaptive-difficulty-v4.ts` : politique candidate pour progression, défi et consolidation, avec fallback explicite sur la disponibilité du contenu.
- `scripts/test-knowledge-rating-v4.mts` et `scripts/test-adaptive-difficulty-v4.mts` : scénarios synthétiques, invariants mathématiques, déterminisme et isolation des domaines.
- Aucun appel aux fonctions V4 depuis les parcours joueurs ; aucune migration ni mise à jour d'historique. Le code est disponible pour revue et shadow tests.

### Critères restant pour finir V4 — blocage de mise en production
1. Exécuter et faire passer les tests de simulation, TypeScript et build ; constater les vrais résultats.
2. Auditer exhaustivement les écritures applicatives de mastery/confidence, les RPC, les contraintes d'intégrité et l'historique.
3. Étendre les tests aux trajectoires longitudinales (20–100 sessions), aux scénarios de répétition, d'abandon, de spécialisation et aux changements de catalogue.
4. Calibrer les coefficients de V4 et le seuil de fiabilité sur des simulations + données pseudonymisées, et valider avec les retours bêta.
5. Ajouter un mode shadow réel **sans écriture sur les scores historiques**, comparaison V0/V4 et mesures qualité.
6. Développer feedback joueur après chaque session, les révisions dirigées et l'expérience pédagogique (V4.3–V4.4).
7. Valider plan de transition (versions, rollback, mesure de dérive, affichage des scores historiques) avant toute activation.

**Décision** : ne pas substituer un candidat non validé au calcul historique. Ne pas marquer le projet V4 complet sur la seule base de ce prototype.

## V4 candidate 1 — extension 15 octobre 2026
- Politique adaptative isolée et testable : `lib/learning/adaptive-difficulty-v4.ts`.
- Feedback explicatif tenant compte de l'incertitude : `lib/learning/progression-feedback-v4.ts`.
- Simulations synthétiques longitudinales : `scripts/test-v4-longitudinal.mts`.
- Tests de modèle : `scripts/test-knowledge-rating-v4.mts`, `scripts/test-adaptive-difficulty-v4.mts`.
- Build de prévisualisation Vercel du candidat initial : READY. Les fichiers ajoutés après ce build nécessitent une nouvelle compilation.
- **Tests Node non exécutés** dans cette session : le conteneur n'a pas d'accès réseau au dépôt GitHub. Vérification locale via `node scripts/test-knowledge-rating-v4.mts && node scripts/test-adaptive-difficulty-v4.mts && node scripts/test-v4-longitudinal.mts && npm run build` demandée avant activation.
- La V4.3 actuelle ne fait que produire un message candidat ; elle n'est **pas connectée aux écrans**. Les mécanismes de révision V4.4 et le shadow mode de production V4.5 restent à développer et valider.

## Progression V4 — revue ciblée et sécurité adaptative
- `lib/learning/review-recommendations-v4.ts` : recommandations déterministes basées sur échéance, fragilité, faible confiance et historique d'erreurs ; aucune écriture ni connexion utilisateur.
- `scripts/test-review-recommendations-v4.mts` : cas synthétiques couvrant les priorités, la déduplication et la déterminisme.
- `lib/learning/adaptive-difficulty-v4.ts` : limite désormais la progression à un niveau à la fois tant que les missions intermédiaires sont disponibles ; si le catalogue est insuffisant, fallback explicite.
- `scripts/test-adaptive-difficulty-v4.mts` : cas additionnels sans saut de niveau et disponibilité.
- Prévisualisation Vercel `dpl_344nQikmcUXWCeP3kaWTsMGGEGCX` : READY. Les tests Node restent à lancer séparément ; la compilation seule ne valide pas la pertinence de l'algorithme.

**Statut : prototype V4, non intégré au runtime des joueurs.** Reste notamment l'analyse exhaustive des écritures, l'étalonnage statistique, les tests automatisés exécutés, les rapports V3/V4 et le rollout contrôlé.

## V4 — parcours complet de prévisualisation (sans écriture)
- `lib/learning/session-preview-v4.ts` orchestre en mémoire : ancien KR, KR candidat, adaptation de difficulté, priorisation des révisions et feedback explicatif. Entrées/sorties typées, aucune connexion à la base.
- `scripts/test-session-preview-v4.mts` vérifie un scénario entier (connaissance acquise, comparaison, révision, difficulté, reproductibilité, non-mutation des entrées).
- Cette intégration est **une simulation indépendante** : elle ne modifie ni l'interface joueurs ni les scores.
- Critères bloquants : exécution réelle des scripts, audits de données et de formules, études de dérive sur cohortes, calibration V4, interface de feedback et stratégie d'activation réversible. Les tests unitaires ne prouvent pas à eux seuls la pertinence pédagogique.

## 16 octobre — verrou de validation et commande unique
- Correction du test d'onboarding adaptatif : le scénario débute désormais explicitement au niveau 1, cohérent avec la contrainte de changement graduel de difficulté.
- `npm run test:v4:shadow` lance les six suites synthétiques existantes de l'audit, du KR, de la difficulté, des révisions, des trajectoires longitudinales et du parcours complet.
- Build preview Vercel `dpl_3oJYqywziL2jzTbtryG1aowYev7n` : **READY**. Il vérifie la compilation de ce commit, **pas l'exécution des six simulations**.
- Blocage restant : exécuter la commande de test avec Node local et auditer les écarts V0/V4 ; le réseau de l'environnement de contrôle ne permet pas de cloner le dépôt. Aucun branchement à la production ne doit être engagé avant ces preuves.

## V4.5 — audit des situations contre-intuitives
- Outil ajouté : `npm run audit:v4:contrast` (`scripts/audit-v4-contrast.mts`). Il calcule les écarts KR domaine/global entre V0.1 et V4 sur sept scénarios synthétiques : réussite répétée, nouvelle connaissance, erreur isolée, réussite difficile, confiance seule, ajout d'un domaine, affaiblissement d'un autre domaine.
- Chaque scénario produit un enregistrement JSON avec les deltas avant/après des deux moteurs, sans lecture ni écriture Supabase.
- L'audit vérifie l'invariance du KR Sciences lors de l'ajout d'un autre domaine.
- **Attention :** un résultat favorable sur ces scénarios ne vaut pas calibration du moteur ou preuve de qualité pédagogique. Il faudra examiner les valeurs réelles, constituer des trajectoires complémentaires et confronter le comportement à des critères produits explicites avant activation.
- Exécuter localement `npm run audit:v4:contrast` après synchronisation Git. Puis partager la sortie pour analyse des effets.

## Candidate 2 — nouvelle hypothèse mathématique
- `lib/learning/knowledge-rating-v4-candidate-2.ts` : poids stables des connaissances sans pondération par confiance ; confiance et couverture exposées séparément.
- Score global basé sur sept emplacements de domaines, avec prior neutre 300 pour les domaines non observés : une nouvelle exploration ne réévalue plus brutalement une moyenne limitée aux domaines connus. **Le prior 300 est une hypothèse de produit**, à tester avant toute activation.
- `scripts/test-v4-candidate-2-contrast.mts` : sept scénarios V0.1 / candidat 1 / candidat 2, invariants de confiance et d'isolation.
- Commande : `npm run test:v4:candidate2`.
- Preview Vercel `dpl_BL757QeEDnaAKXPhMeaSq4MuD4kn` : READY. Tests Node comparatifs encore à exécuter en local.
- **La V4 reste inactive dans les parcours du jeu**. La formule n'est pas scientifiquement étalonnée et le score global doit faire l'objet d'une validation UX, notamment pour les joueurs spécialistes.

## Candidate 3 — score global observé, sans domaines fictifs (16 octobre)
- `lib/learning/knowledge-rating-v4-candidate-3.ts` conserve le calcul par domaine du candidat 2, mais calcule le global uniquement sur les domaines observés. La couverture (`breadth`) et la fiabilité restent **indépendantes**.
- Le global est marqué `partial` lorsque moins de sept domaines ont été observés ; ne pas afficher cette estimation partielle comme un niveau complet.
- Comparaisons spécialistes, généralistes, explorateurs et fiabilité : `npm run test:v4:candidate3`.
- Garde-fous : domaines inexistants non ajoutés, indépendance des scores de domaine, confiance n'altérant pas la maîtrise.
- **Compromis explicite** : l'ajout d'un domaine faible peut toujours faire baisser une moyenne observée ; le candidat 3 n'est donc **pas encore** une réponse complète au problème de volatilité du global. Il faudra évaluer UX et une normalisation reproductible, sans masquer artificiellement les changements. Ne pas basculer les scores existants.
- La validation des tests Node et du parcours joueur reste nécessaire avant toute adoption.
