# Eurésia — Plan de recette interactive et publication du mode pseudo V1

Établi le 13 octobre 2026. **Document de préparation**, pas une preuve de publication ni une autorisation de production.

## État de départ vérifié

- Dépôt : `titiduris-boop/euresia` ; PR [#65](https://github.com/titiduris-boop/euresia/pull/65) encore **Draft**.
- Branche : `feat/anonymous-pseudo-onboarding-v1`, tête technique au démarrage du présent plan : `cbd8ceb50ce895cbda1d58805d3ef753400e6d19`. Réactualiser les SHA avant publication.
- Production : `main` au commit `733861cf11121c4fe1b68b7bb75d92ebe9ecf843`.
- Preview de référence : `https://euresia-qg9hkii9y-titiduris-5419.vercel.app/`. Sa recette porte sur **l'interface seulement**, car les opérations anonymes sont volontairement verrouillées si la preview utilise le projet Supabase actif.
- Projet Supabase **actif**, à ne pas utiliser pour une recette : `ishxjyxupdjooiundlfq` (organisation `titiduris-boop's Org`, région `eu-west-1`).
- Contrôle du 13 octobre : un seul projet Supabase accessible, aucune branche Supabase de développement disponible. **Aucun projet de recette hébergé n'a été créé.**
- Accès au projet Vercel de l'équipe `titiduris-5419` : erreur `403` depuis le connecteur utilisé pour la préparation ; rétablir une connexion ou utiliser la CLI *avec les droits propres du mainteneur*, en respectant le même périmètre.
- Le run [isolé validé](https://github.com/titiduris-boop/euresia/actions/runs/38451175881) prouve les parcours fonctionnels sur stack temporaire locale à GitHub Actions ; il ne valide pas le paramétrage Auth/SMTP du futur hébergement indépendant.

**Aucune écriture sur Supabase actif, aucune fusion, aucune publication production dans cette préparation.**

## A. Décision et prérequis pour la recette interactive hébergée

Pour tester de manière interactive la création anonyme depuis un téléphone ou un ordinateur, il faut un **backend Supabase distinct** du projet actif, pas simplement une autre URL Vercel.

1. Faire confirmer l'organisation Supabase destinataire du projet de test.
2. Faire vérifier par l'outil de tarification Supabase le coût d'un second projet ou d'une branche de développement ; obtenir un accord explicite sur tout coût avant création. Ne supposer ni la gratuité, ni le prix.
3. Si autorisé, créer un projet distinct (région européenne cohérente avec le projet existant) ; noter son `project_ref`. Ne pas réutiliser `ishxjyxupdjooiundlfq`.
4. Prévoir sa suppression ou mise en veille après recette selon les contraintes et éventuels coûts confirmés. **Aucune suppression** avant sauvegarde/validation de ce qu'il faudrait conserver.
5. Ne charger **aucun profil ou historique réel** de joueurs dans ce projet. Le catalogue éditorial et des utilisateurs synthétiques suffisent.

Alternative sans second projet hébergé : continuer les recettes automatisées de GitHub Actions en stack Docker éphémère ; cette option est déjà en place et valide le code, mais **ne fournit pas une preview interactive indépendante accessible aux testeurs**.

## B. Reconstitution du backend de recette

Reproduire sur le **projet de test uniquement** le schéma et les fonctions du dépôt, conformément au workflow `.github/workflows/anonymous-auth-v1.yml` et au script `scripts/prepare-content-e2e-v2.mjs` (qui sont actuellement **volontairement restreints au runner éphémère GitHub**, et ne doivent pas être détournés pour un hébergement actif).

- Exécuter les migrations du dépôt dans leur ordre, en comprenant leurs dépendances aux données avant exécution. Ne pas réexécuter les migrations sur la base de production.
- Importer un catalogue éditorial de test conforme à Culture G V2, avec ses dépendances ; ne pas importer les identités, sessions, tentatives, duels ou classements des vrais joueurs.
- Assurer `CONTENT_VERSIONING_V2=1` et la présence des versions nécessaires à la notation. **Ne jamais désactiver `requires_versioned_writes` sur le projet actif.**
- Vérifier le nombre de fiches/questions attendues, les RPC, permissions, RLS et la non-exposition des réponses privées.
- Vérifier les nouvelles tables et objets si besoin avec le *Security Advisor*, sans élargir les droits des utilisateurs.
- Avant recette, noter les comptes synthétiques autorisés et la procédure de nettoyage **du seul backend de test**.

Ne pas recopier des caches ou snapshots de production contenant des secrets, cookies, sessions ou informations de joueurs.

## C. Paramétrage Supabase Auth du seul projet de test

- Activer **Anonymous Sign-ins**.
- Conserver l'authentification par e-mail et la **confirmation d'e-mail** ; vérifier la politique de conversion par `updateUser({email})`, le code OTP `email_change` et la reconnexion `signInWithOtp(... shouldCreateUser:false)`.
- Vérifier l'activation de la liaison manuelle si les contrôles et la configuration du parcours le nécessitent (elle était activée en recette CI). **Google linking reste exclu du sprint.**
- Configurer le modèle de mail et les URL de retour HTTPS exactes de la *nouvelle preview*, en particulier les callbacks existants.
- Prévoir une boîte de test indépendante ou un SMTP contrôlé dont on peut vérifier la délivrabilité. Ne pas exposer les codes OTP dans les logs, captures ou artefacts publics.
- Garder les limites anti-abus. Si un CAPTCHA global est activé, le widget correspondant doit exister et être testé : le simple support de `captchaToken` dans le code n'est pas une intégration CAPTCHA opérationnelle.
- Vérifier les protections des utilisateurs anonymes, qui disposent du rôle PostgreSQL `authenticated`. Les politiques doivent vérifier la propriété par UUID lorsque nécessaire.
- Valider l'absence d'usurpation par pseudo et de transfert implicite entre comptes.

Le bug d'inscription précédemment observé sur la production est un `429 over_email_send_rate_limit`. L'ajout du mode pseudo réduira la dépendance initiale aux e-mails, **mais la sécurisation de profil et les comptes classiques nécessitent toujours un SMTP correctement dimensionné**.

## D. Vercel — preview interactive isolée

1. Rétablir l'accès à l'équipe Vercel `titiduris-5419` et inspecter l'intégration GitHub ; ne pas toucher au domaine `euresia.vercel.app`.
2. Sur une **preview limitée à la branche** `feat/anonymous-pseudo-onboarding-v1` (ou un projet de recette totalement séparé), remplacer la connexion au projet Supabase de production par celle du backend de **test**, avec les variables suivantes :
   - `NEXT_PUBLIC_SUPABASE_URL` : URL **de test**.
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` : clé publiable **de test**.
   - `SUPABASE_SECRET_KEY` : clé secrète **de test**, exposée au serveur uniquement et jamais dans un artefact.
   - `CONTENT_VERSIONING_V2=1`.
   - `ANONYMOUS_PLAY_ENABLED=1`.
   - `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false` si conforme au choix actuel.
3. Vérifier la garde `anonymousPreviewReadOnlyV1` : elle doit permettre les essais **uniquement** lorsque le projet raccordé est le backend isolé, et interdire toute création anonyme vers `ishxjyxupdjooiundlfq`.
4. Redéployer une preview issue du **commit exact validé** et conserver sa protection Vercel / OIDC ; ne pas publier une prévisualisation ouverte à tous.
5. Vérifier les variables de build **et** runtime, les URL de rappel Supabase et les cookies entre navigation et callbacks. Ne pas copier les clés du projet actif vers ce nouvel environnement.
6. Documenter URL, commit, projet Supabase cible (référence non secrète), résultat du build et absence d'opérations production.

En cas de doute sur le périmètre des variables Vercel, privilégier un **projet Vercel de recette indépendant** ou un accès exclusivement contrôlé : ne jamais remplacer par erreur une variable commune à la production.

## E. Scénarios manuels prioritaires sur la preview interactive

1. Visiteur neuf : pseudo libre, création anonyme et profil avec UUID.
2. Pseudo pris ou invalide : message utile, aucun accès au compte du propriétaire.
3. Rafraîchissement, fermeture/réouverture du navigateur : **même UUID et même progression**.
4. Onboarding et diagnostic V2 avec réponse courte, QCM, vrai/faux ; mission, XP et badges.
5. Amis, duel, défi du jour, classements : cohérence de la propriété des données.
6. Conversion par e-mail vérifié : OTP réellement reçu, validation, **même UUID**, mêmes XP et historique.
7. Deuxième navigateur : connexion par e-mail sur le **même UUID** après conversion.
8. Ancien compte e-mail/mot de passe : reconnexion et progression préservées.
9. Connexion à un ancien compte depuis une session anonyme : confirmation, possibilité d'annuler, **aucune fusion**.
10. Collision e-mail / lien ouvert sur un navigateur anonyme : aucune usurpation ni création involontaire.
11. Deux anonymes distincts : isolation RLS ; impossibilité de lire ou modifier les données d'autrui.
12. Téléphone Android / iOS, navigateurs habituels et intégrés lorsque possible, thème clair/sombre, erreurs réseau, retours arrière.
13. Pages confidentialité et mentions légales accessibles hors session ; formulations adaptées à l'anonyme.

Documenter les échecs avec **messages d'erreur anonymisés**, reproduction, navigateur et code HTTP ; jamais avec mots de passe, cookies, URL contenant OTP ou tokens.

## F. Décisions de publication — à ne pas franchir automatiquement

La PR #65 demeure **Draft** jusqu'aux validations suivantes :

- Tous les checks CI requis sont **verts sur le dernier SHA** (les résultats de runs antérieurs ne remplacent pas ceux du dernier commit).
- Recette interactive indépendante et tests de non-régression des comptes permanents passés.
- SMTP de production et quotas d'e-mails opérationnels : résoudre le `429 over_email_send_rate_limit`, tester la délivrabilité et les liens de confirmation.
- Décision anti-abus (limites IP, éventuellement CAPTCHA **entièrement intégré**), contrôle RLS et supervision.
- Formulations confidentialité et accueil de mineurs vérifiées par les responsables du projet.
- Sauvegarde de production et plan de retour arrière adaptés, **sans réinitialiser la base ou les versions Culture G V2**.
- Accord explicite de publication après revue de la PR, des changements de configuration Auth et des variables Vercel.

Ordre de mise en service conseillé : approuver le code et la configuration, faire valider la compatibilité des sessions existantes, déployer un code capable de traiter les comptes permanents et anonymes **avec le flag désactivé**, préparer les réglages Auth/SMTP de production, puis activer `ANONYMOUS_PLAY_ENABLED=1` et vérifier les premiers parcours.

Retour arrière applicatif : repasser le flag à `0` pour **interdire les nouvelles créations anonymes**, sans déconnecter les anonymes déjà inscrits ; garder l'authentification anonyme autorisée au niveau fournisseur tant que ces sessions doivent rester utilisables. Ne pas déployer un ancien code incompatible avec ces comptes ni effacer leurs données.

Après publication, observer l'authentification, les retours 429/4xx/5xx, les créations uniques, la confirmation e-mail, la conversion, les erreurs client et les fonctions sociales, sans collecter d'OTP ou de données privées dans les logs.

## G. Ordre des chantiers suivants

**Après** la publication maîtrisée du mode pseudo :

1. Résoudre définitivement la limite des e-mails d'authentification et suivre la délivrabilité (nécessaire même avec le mode pseudo).
2. Corriger le diagnostic mobile : distinguer « Je ne sais pas » d'une réponse incorrecte, montrer la bonne réponse, clarifier le compteur et réduire les écrans intermédiaires.
3. Harmoniser les thèmes et les parcours dans les navigateurs intégrés à Messenger et sur mobile.
4. Faire une bêta contrôlée avant communication publique.

Les 900 questions V2, leurs versions, les solutions immuables et la progression historique des joueurs **ne sont pas à réimporter ni à modifier** dans ce chantier.
