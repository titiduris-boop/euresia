# Analyses succincte et approfondie — V1.6

Branche : `feat/diagnostic-two-stage-v1-6`. Migration préparée, non appliquée.
Le correcteur et le référentiel préexistants sont conservés ; aucune ancienne
migration ni Knowledge Node individuel n'est modifié.

## Parcours et sélection

- Nouvel entrant : 10 réponses libres sur les sept domaines, première estimation
  explicitement indicative. Onboarding et préférences existants conservés.
- Mon profil : analyse approfondie facultative, états À réaliser / En cours /
  Terminée / Indisponible, 30 questions supplémentaires sur les sept domaines.
- Joueur historique : aucun onboarding forcé. Sa session ancienne en cours
  conserve ses questions et sa cible ; un ancien diagnostic de 7 questions
  permet 30 questions supplémentaires (37 au total, sans inventer les trois
  réponses absentes d'une ancienne analyse).

La sélection utilise uniquement des interactions SHORT_ANSWER validées,
des nœuds validés et des solutions privées possédant des variantes non vides.
Le plan couvre d'abord tous les domaines, puis équilibre la couverture.
La difficulté initiale explore les cibles 2, 3 et 4 selon la disponibilité réelle.
L'approfondissement réutilise les résultats initiaux du moteur adaptatif V0 et
pondère les domaines selon leur incertitude actuelle. Les préférences servent
au départage déterministe. Aucun arrondi des difficultés du catalogue.

Le batch complet est persisté atomiquement au démarrage de chaque étape.
Il ne se réordonne pas après chaque réponse : ce choix rend les interruptions
et reprises reproductibles. Ce n'est pas une adaptation question par question.
Le premier plan concurrent enregistré devient le plan canonique.

Toutes les questions réservées dans les anciens diagnostics, y compris les
items en attente, sautés ou abandonnés, excluent leur interaction, leur nœud et
leur groupe sémantique. Le filtre TypeScript et la validation SQL utilisent les
mêmes trois groupes explicites (six nœuds), avec contrôle de parité en tests.
Un catalogue insuffisant produit une indisponibilité réessayable, sans plan
partiel ni connaissance répétée pour remplir artificiellement 30 questions.

## Apprentissage entre les analyses

Les Missions restent accessibles entre les étapes et leurs règles ne changent
pas. Leur historique influence normalement le rating et l'incertitude du
profil. Les questions vues en Mission ne sont pas ajoutées à l'exclusion des
diagnostics : seule une connaissance déjà réservée dans une analyse est
exclue ici. Une Mission peut donc préparer un sujet encore non évalué.
Le résultat approfondi représente les deux analyses et les apprentissages
intermédiaires via le moteur de rating existant, pas un scoring isolé de 40 items.
Les diagnostics ne distribuent ni XP de Mission ni nouveaux événements de série.

## Persistance, sécurité et résultats

La migration `20261009160000_diagnostic_two_stage_v1_6.sql` ajoute un type
d'analyse, la référence à l'analyse initiale et un snapshot de résultat.
Elle n'actualise aucun ancien verdict, item, score ou résultat. Les tailles
historiques 7 à 20 restent acceptées ; les nouvelles tailles sont strictement
10 et 30. Les index limitent à une étape de chaque type par utilisateur et
une analyse active. Les plans utilisent un verrou transactionnel par joueur.

Les trois RPC d'écriture sont accessibles exclusivement au rôle serveur,
avec SECURITY DEFINER, search_path vide, SQL qualifié et acteur issu de
l'authentification serveur. Les RLS et autorisations des tables existantes
restent intactes. L'interface reçoit un objet question explicitement limité
aux données publiques ; aucune solution ni variante acceptée avant correction.

La contrainte historique d'un verdict par item arbitre les doubles réponses.
Une réponse vide est refusée avant toute écriture. Un item terminé retourne
son premier verdict, même après changement du correcteur. Les ratings de fin
de session sont figés depuis l'historique source ; ils ne lisent pas le cache
de profil pour restituer un ancien résultat. Si la finalisation échoue après
la dernière réponse, le prochain démarrage réessaie sans créer de tentative.

Le correcteur commun accepte accents et ponctuation ; les fautes approximatives
nécessitent toujours `typo_tolerant_answers` approuvé dans la solution privée.
Aucune nouvelle politique éditoriale n'est activée dans ce chantier.

## Audit et validation

Audit catalogue en lecture seule du 9 octobre 2026 : 125 nœuds validés,
104 réponses libres utilisables, 104 connaissances sémantiques distinctes,
sept domaines. Une séquence nouvelle 10 + 30 est possible ; 94 candidats
restent après la première étape. Certains domaines n'offrent pas les niveaux
les plus élevés (Sport : aucun 4/5 ou 5/5). Le moteur prend le niveau disponible
le plus proche ; aucune question ni équivalence n'est créée automatiquement.

Tests dédiés : `test:short-answer-grading-v1-6`,
`test:diagnostic-equivalence-v1-6`, `test:diagnostic-two-stage-v1-6`.
Les handlers réels sont exécutés sur un transport mémoire isolé : aucune
lecture de données joueurs distantes. Ce transport ne prouve pas les verrous SQL.
`test:diagnostic-postgres-v1-6` utilise un PostgreSQL 17 Docker jetable,
sans réseau et avec le dépôt monté en lecture seule. Docker indisponible : SKIP
explicite local ; en CI, l'absence de Docker échoue. Workflow dédié sur les PR.

À vérifier manuellement avant déploiement : onboarding nouvel utilisateur,
ancien diagnostic interrompu, pause/reprise après déconnexion, résultat figé,
états de la carte Mon profil, navigation clavier et mobile 320–390 px,
thèmes clair/sombre, et résultats de la suite SQL en CI.

Validation locale finale : lint et build réussis ; 16 suites locales réussies
(correcteur 66 cas, équivalences, deux étapes HTTP dont anciens 7 + 30 et panne
de finalisation, profil V1.6, diagnostic historique, Daily Challenge, classement,
résultat quotidien, Home, progression, historique rating, Missions, Session
Engine, contenu modèle/qualité et Duels TypeScript 484 cas).
La suite globale Duels ne termine pas sans Docker ; les tests SQL V1.6 sont
explicitement non exécutés localement. Le test existant profile-badges-v1 échoue
sur le libellé attendu « Mes connaissances », alors que
la navigation existante affiche « Savoirs » ; ces deux fichiers
sont inchangés dans ce chantier. Le test de rendu V1.6 vérifie séparément la
conservation des dix badges, des XP, de la série et du rating.
Le test Missions normalise désormais CRLF avant son découpage de source,
en conservant toutes les assertions existantes.


## Ajustement du 10 octobre 2026 — accueil accessible (V1.7)

Pour les **nouvelles analyses initiales uniquement**, les dix questions de
réponse courte utilisent dorénavant uniquement des interactions validées de
difficulté **1 ou 2 sur 5**. La couverture des sept domaines et l'interdiction
de réutiliser une connaissance réservée restent obligatoires. Un catalogue
insuffisant bloque proprement la génération au lieu d'imposer des questions
de niveau 3–5.

Le départage n'est plus l'identifiant fixe de la question : un mélange
déterministe dérivé de l'identifiant du joueur varie les questions et, à
préférence égale, l'ordre des domaines entre nouveaux comptes. Le plan
complet reste enregistré atomiquement et ne change jamais en cas de reprise,
double clic ou requêtes concurrentes. Aucune donnée joueur n'est recalculée.

L'interface précise que ce n'est pas un examen et propose « Je ne sais pas
encore » pour dévoiler la correction pédagogique sans bloquer l'avancée.
La réponse est enregistrée comme inconnue (incorrecte), avec la logique
existante du diagnostic, sans passe-droit de score.

Les analyses approfondies (30 questions), les diagnostics antérieurs, les
plans déjà créés, les réponses, ratings et historiques existants ne changent
pas. Aucune migration ni import Supabase n'est nécessaire.
