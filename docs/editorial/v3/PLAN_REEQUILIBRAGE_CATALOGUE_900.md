# Eurésia — Plan de rééquilibrage des 900 questions avant ouverture publique

**État au 14 octobre 2026 : PROPOSITION — non publiée.**
**Priorité produit :** les bêta-testeurs trouvent les sujets et formulations trop complexes **au début de leur parcours**. L'objectif est une expérience agréable dès la première mission **avec une difficulté croissante** pour les joueurs atteignant une maîtrise satisfaisante, confirmée ou experte.

## Périmètre et vérité de départ

- Culture G V2 : **300 connaissances / 900 questions canoniques** dans sept domaines, version active `culture-g-v2-f67f6a8af8591ee4`. Certaines données historiques/legacy existent en supplément. Ne pas confondre le catalogue de connaissances du jeu et les interactions anciennes.
- Le niveau technique enregistré (`base_difficulty`) **ne mesure pas correctement la difficulté ressentie par un débutant** : une notion de droit ou de sciences peut être notée 1 ou 2 sans être vraiment simple.
- Il ne suffit pas de conserver les 900 concepts et de simplifier la syntaxe. Les **sujets**, la cible des bonnes réponses, le format, les distracteurs, le niveau et les corrections doivent être revus ensemble.
- Historique des joueurs, UUID, tentatives, duels, missions, diagnostics, scores et versions de contenu existantes : **à préserver**.

## Étape 1 — Pilote de calibration : 70 connaissances accessibles (FAIT, non publié)

- 10 connaissances distinctes par domaine (70 au total), **50 QCM, 16 vrai/faux, 4 réponses libres**.
- 39 `Découverte`, 31 `Curiosité`, **aucune** `Exploration` / `Approfondissement` / `Expert` **dans ce seul pilote d'accueil**. Les connaissances avancées restent présentes dans le catalogue et seront testées séparément.
- Les 70 propositions sont comparables aux sources V2 et consultables **hors ligne**, avec affichage optionnel de la correction et de l'ancienne version.
- Un changement de bonne réponse ou de verdict vrai/faux est **expressément signalé** ; aucun changement de clé V2 n'est publié.
- Les vérifications statiques CI prouvent une correspondance structurelle, **pas** que tous les faits et distracteurs sont approuvés.

**Livrables** :
- `docs/editorial/v3/pilote/*.json`
- `docs/editorial/v3/REVUE_PILOTE_70.md`
- `docs/editorial/v3/ATELIER_REVUE_70.html`
- `scripts/test-culture-g-v3-pilot.mjs`

## Étape 2 — Retour qualitatif et décisions sur les 70 (À FAIRE)

1. Faire jouer **5 à 10 personnes**, avec des niveaux de culture générale divers, en mélangeant les 7 domaines.
2. Ne pas leur montrer les réponses ni les anciens énoncés avant qu'ils se soient fait une idée.
3. Recueillir pour chaque question : compréhension à la première lecture, intérêt, confiance dans les réponses proposées, envie de lire l'explication, et verbatim libre.
4. Demander aux testeurs **quelle réponse ils auraient spontanément donnée**, surtout sur les quatre réponses libres.
5. Marquer chaque question `conserver / reformuler / remplacer / corriger la notation`. Tout problème de vérité factuelle ou deux bonnes réponses dans un QCM bloque la validation.

**Seuils de décision proposés (à valider, et non résultats observés)** :
- Médiane de clarté **au moins 4/5**, et aucune question jugée injuste par plusieurs testeurs sans correction.
- Médiane d'intérêt **au moins 4/5**.
- **Zéro** solution légitime refusée par le correcteur et **zéro** QCM à deux bonnes réponses.
- Les joueurs débutants doivent pouvoir entrer dans le jeu sans devoir lire des mots scientifiques ou juridiques spécialisés.

## Étape 3 — Classer et traiter les **830 autres interactions** (À FAIRE)

Chaque connaissance doit passer par une **décision humaine**, pas un simple score basé sur la longueur :

| Classe | Diagnostic | Traitement |
| --- | --- | --- |
| A — accessible | Fait connu ou découverte amusante, question déjà claire | Conserver ou retoucher légèrement, compléter la correction |
| B — intéressante mais trop scolaire | Sujet bon, formulation trop technique ou réponse courte arbitraire | Nouvelle question plus concrète ; choisir un format adapté ; vérifier les réponses |
| C — spécialisée mais intéressante | Sujet qui suppose des bases préalables (physique, droit, économie, sport) | **Conserver dans le catalogue avancé** et reclasser en niveau 3–5, avec réécriture pédagogique ; ne remplacer que si la connaissance n'est ni juste, ni intéressante, ni jouable |
| D — ambiguë / contestable | Plusieurs bonnes réponses possibles, date implicite, source incertaine | Bloquer jusqu'à vérification des faits, révision de cible ou remplacement |

**Priorité de passage** : d'abord les questions réellement rencontrées par les débutants (diagnostic, premières missions, défi du jour, duels), puis **un lot expert dédié**, puis le reste du catalogue. Les niveaux avancés doivent rester intéressants mais ne pas être distribués au hasard à un débutant. **Ne pas supprimer les questions difficiles du catalogue actif historique.**

**Revue en lots** : chaque lot comprend l'énoncé, l'intérêt du sujet, les quatre options QCM ou variantes de réponse libre, le niveau, la correction, les sources et les tests automatisés. Présenter les **avant/après** à chaque jalon pour éviter de retomber dans les définitions scolaires.

## Étape 4 — Tester les nouvelles règles de distribution des questions (À CONCEVOIR)

- Séparer **facilité pour commencer** et **difficulté pour progresser**, avec une échelle éditoriale de **1 à 5**, une maîtrise satisfaisante ouvrant progressivement l'exploration et un niveau expert donnant accès aux défis 4–5.
- Ne pas se reposer uniquement sur `base_difficulty` pour sélectionner le premier diagnostic et les missions quotidiennes ; vérifier le **niveau éditorial validé**.
- Étudier la variété : ne pas présenter quatre questions techniques d'économie ou de physique de suite.
- Pour un joueur suffisamment évalué, privilégier la **maîtrise par domaine** plutôt que son seul KR global. Ne pas forcer un débutant en sciences à répondre à une question 5 sous prétexte qu'il excelle en histoire.
- Après observation réelle, introduire progressivement les connaissances 3–5 sans infantiliser les joueurs experts. Conserver des questions faciles de consolidation, et envisager un **Défi expert volontaire**.
- Vérifier les duels avec le chrono de 20 secondes : une difficulté croissante doit provenir des connaissances, jamais du temps nécessaire pour déchiffrer une phrase.

**Ces règles nécessitent un futur changement de logique produit et des tests**. Aucune modification de sélection ou de distribution n'est incluse dans le pilote documentaire.

## Étape 4 bis — Garder une réserve de connaissances exigeantes (À FAIRE)

- **14 sujets canoniques avancés ont été vérifiés dans Git** (deux par domaine), notamment relativité restreinte, effet Doppler, habéas corpus, élasticité-prix, cubisme, Mercator, Pax Romana et physiologie sportive.
- **Créer un pilote avancé de 14 à 28 interactions** : clarté irréprochable, sujets réellement stimulants, réponses justes, niveau 3/4/5 et explications instructives.
- Tester séparément avec des joueurs de niveau satisfaisant et expert. Un taux de bonnes réponses plus faible est normal à ce niveau ; une formulation incompréhensible ne l'est pas.
- Le KR actuel (0–1000, distinct de l'XP) a déjà des ancres aux difficultés 1–5. Les seuils de présentation avancée et leur confiance doivent être conçus/testés ; **le moteur de production n'a pas été modifié par cette charte**.

Lire le [modèle de difficulté progressive V3](MODELE_PROGRESSIF_DIFFICULTE_V3.md) pour les choix techniques, la réserve de sujets vérifiée et les cas d'essai.

## Étape 5 — Préparer la nouvelle release V3 (BLOQUÉE JUSQU'À VALIDATION)

1. Relire et sourcer tous les faits modifiés, réconcilier les clés et accepter les variantes réalistes avec le correcteur véritable.
2. Préparer une **nouvelle version immuable** : ne jamais éditer les versions V2 historiques ni effacer les tentatives.
3. Tester en base PostgreSQL isolée gratuite l'onboarding, les diagnostics, la mission du jour, les duels, les relances, les scores, les archives et la reprise après une mise à jour.
4. Vérifier que les sessions déjà commencées conservent leur version de question et leur bonne réponse d'origine.
5. Faire une recette joueur en prévisualisation et établir un plan de retour arrière.
6. Fusionner et publier **uniquement après autorisation explicite**, aucun import ou SQL de production issu des seuls JSON de proposition.

## « Fini » signifie

- Les sujets proposés aux nouveaux joueurs sont **accessibles et variés**.
- Les joueurs **satisfaisants, confirmés et experts** accèdent progressivement à des connaissances plus exigeantes dans leurs domaines forts, **sans perdre les sujets faciles de révision**.
- La difficulté perçue et le plaisir de jeu sont confirmés par des retours qualitatifs, pas supposés.
- Les QCM ne contiennent pas de distracteurs fantaisistes, et les réponses courtes acceptent les variantes normales.
- Chaque erreur apprend quelque chose sans long cours magistral.
- L'intégrité de tous les anciens joueurs est démontrée et la version V3 peut être annulée sans perdre d'historique.

**L'ouverture publique doit rester conditionnée à la qualité éditoriale, indépendamment du bon fonctionnement technique du site.**
