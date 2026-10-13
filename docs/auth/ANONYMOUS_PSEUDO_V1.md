# Eurésia — Pseudo immédiat et sécurisation facultative

Sprint du 13 octobre 2026, branche `feat/anonymous-pseudo-onboarding-v1`, depuis main `733861cf11121c4fe1b68b7bb75d92ebe9ecf843`. Livraison prévue en PR et preview uniquement. **Aucune configuration Auth, migration, donnée joueur ou publication de production ne doit être modifiée par ce sprint.**

## Parcours implémentés

Le CTA public mène à `/start`. Le serveur vérifie la session actuelle et réutilise `/auth/continue` et les règles existantes d’onboarding/diagnostic. Un utilisateur identifié conserve son UUID et reprend directement le jeu si ses étapes sont terminées. La création anonyme ne survient qu’après soumission explicite du pseudo, via `signInAnonymously()`. Les cookies SSR officiels restent le support de session ; aucun jeton permanent ou pseudo d’authentification maison n’est stocké.

Les pseudos conservent leurs règles, index unique et RPC atomique. Le navigateur sérialise les clics ; les Web Locks sérialisent aussi les onglets compatibles. Une session déjà créée est conservée lors d’un échec de réservation du pseudo. Une erreur réseau de validation d’identité ne déclenche pas de nouvelle création. Si la réponse Auth initiale se perd avant que ses cookies arrivent, Supabase ne fournit pas de garantie d’idempotence de création : aucune relance automatique n’est effectuée et le code vérifie à nouveau la session avant toute demande explicite suivante. Aucune identité n’est récupérable à partir du pseudo.

Un profil anonyme peut demander l’association d’un e-mail avec `updateUser({ email })`, puis saisir le code `email_change` reçu dans ce même navigateur. Le succès exige un utilisateur vérifié, un e-mail confirmé, `is_anonymous: false` et exactement le même UUID. Le profil n’est pas déclaré sécurisé avant ces contrôles. Un e-mail déjà attribué affiche un conflit, sans fusion. La reconnexion sans mot de passe utilise `signInWithOtp` avec `shouldCreateUser: false` ; elle ne crée jamais un autre compte. `signUp` reste uniquement dans l’inscription classique existante.

Les connexions classiques e-mail/mot de passe et Google existantes restent présentes. **Aucune liaison Google n’est ajoutée.** Avant de quitter une session anonyme pour se connecter, une confirmation explique l’absence de fusion. L’annulation conserve les cookies et le profil ; l’authentification échouée ne déconnecte pas préalablement le joueur. Un lien de connexion ou de récupération ouvert dans un navigateur anonyme reçoit aussi une confirmation avant tout échange de code. La déconnexion anonyme propose la sécurisation et permet d’annuler. Pour la conversion, la cible doit correspondre à l’e-mail en attente du joueur ; un client Auth temporaire vérifie l’OTP sans remplacer ses cookies. La session vérifiée n’est installée qu’après contrôle du même UUID et de l’e-mail confirmé.

## Configuration et environnement

`ANONYMOUS_PLAY_ENABLED=0` par défaut. Le mettre à `1` dans un environnement adapté permet le nouveau démarrage ; le remettre à `0` empêche les nouvelles créations par l’interface, sans déconnecter ou convertir les utilisateurs, ni désactiver la connexion classique. Les profils anonymes déjà créés peuvent continuer et sécuriser leur profil. Ne pas modifier le fournisseur Auth pour désactiver simplement la fonctionnalité.

La preview reliée à `ishxjyxupdjooiundlfq` affiche le nouveau formulaire mais interdit ses opérations de création et conversion. C’est un aperçu d’interface, **pas un environnement de recette Auth**. Le contrôle `anonymousPreviewReadOnlyV1` et les boutons désactivés préviennent les essais involontaires sur la base active. Une preview interactive exige un projet Supabase de test indépendant, avec ses propres URL et clés, ou un environnement isolé maintenu. Aucune branche Supabase facturée n’est créée ; la recette complète est exécutée dans GitHub Actions.

Dans cette recette uniquement, le config.toml copié active Anonymous Sign-ins, manual linking et la confirmation e-mail. Une boîte SMTP locale reçoit les vrais codes et liens Auth. Le template `supabase/templates/anonymous-email-change.html` présente le code à six chiffres. Les sessions sont réellement utilisées dans plusieurs contextes/processus navigateur. Le cache ne contient que neuf tables éditoriales, jamais les comptes, sessions ou secrets. Les artefacts excluent cookies, état de stockage et boîtes e-mail.

Avant une éventuelle publication, vérifier dans **l’environnement de test** : Anonymous Sign-ins, liaison manuelle, confirmation e-mail obligatoire, longueur OTP six chiffres, templates et expéditeur SMTP, liens `/auth/callback` autorisés, politiques RLS et prévention des abus. La documentation Supabase recommande CAPTCHA/Turnstile et des limites de création par IP. Les limites Auth natives sont conservées ; un CAPTCHA configuré exige aussi une intégration front avant ouverture publique. Le support de `captchaToken` existe dans l’opération Auth, mais aucun widget fournisseur ni test externe CAPTCHA n’est revendiqué dans ce sprint. Ne pas activer CAPTCHA sans cette intégration, ni lever les limites pour la production.

Les réglages publics du projet actif ont été lus sans mutation : anonyme désactivé, Google désactivé, e-mail activé, auto-confirmation désactivée. Les réglages privés de liaison manuelle et SMTP ne sont pas déclarés vérifiés via ces données publiques. Aucune modification du Dashboard n’a été effectuée.

## Invariants et sécurité

L’application reste fondée sur `auth.users.id`. Aucune requête de transfert, requalification d’un utilisateur existant ou modification des modèles de scores n’est ajoutée. Les claims/propriétés vérifiés Auth déterminent le statut anonyme ; `user_metadata` ne sert jamais à une autorisation. Les handlers et actions serveur valident leur joueur courant. Les callbacks n’échangent pas de code avant confirmation lorsqu’une session anonyme est active.

L’audit en lecture seule de 18 tables confirme RLS activé ; les RPC sensibles examinées ne sont exécutables ni par anon ni par authenticated. [Audit détaillé](ANONYMOUS_PSEUDO_RLS_AUDIT_V1.json). Les anonymes ont le rôle authenticated, mais les politiques restent fondées sur l’UUID propriétaire. Les données privées et solutions versionnées ne sont pas rendues publiques. Aucun changement de RLS ou migration nouvelle n’est nécessaire au modèle de profil, dont la création ne demande pas d’e-mail.

La migration Culture G V2 n’est ni modifiée ni rejouée sur le projet actif. Son pointeur, `CONTENT_VERSIONING_V2`, le marqueur irréversible et la correction versionnée sont conservés. Les migrations sont rejouées uniquement dans la base éphémère neuve des tests. Aucun nettoyage automatique de profil anonyme n’est ajouté.

Les comparaisons de recette conservent chaque champ des historiques, scores et relations. Elles excluent uniquement `player_reward_state_v1.updated_at` : la RPC de lecture/synchronisation des récompenses existante (`20261007140000_player_reward_events_v1.sql`, `advance_player_reward_state_v1`) actualise cet horodatage à chaque lecture, même sans nouveau résultat. Tous ses compteurs et tous les événements de badges restent comparés exactement. Cette RPC et ses protections ne sont ni modifiées ni désactivées.

## État des vérifications

Les nouveaux tests unitaires passent pour la réutilisation d’identités, les collisions, les erreurs réseau, le mode désactivé, les confirmations de changement de profil, la conversion vérifiée et l’absence de seconde création. Les 32 suites locales de non-régression passent : [journal](ANONYMOUS_PSEUDO_REGRESSION_V1.json). Docker absent localement : trois suites du journal nécessitent la CI isolée. Lint et TypeScript passent ; le build et les recettes CI sont suivis séparément pendant la livraison.

`anonymous-auth-v1.yml` démarre d’abord le code de production original `733861c` sur le même stack isolé, crée un compte permanent et lui fait jouer le parcours complet. Il sert ensuite le nouveau code et teste un anonyme : diagnostic, mission, XP, défis, amis, duels et badges. Le compte permanent existe donc réellement avant la mise en service de la nouvelle version dans la recette. La suite dédiée compare ensuite les données publiques/privées historiques par UUID, teste un deuxième anonyme, les collisions, le changement annulé/confirmé vers l’ancien compte, le conflit e-mail, un vrai OTP, la reconnexion dans un second navigateur et le mode désactivé. Les résultats CI ne sont déclarés réussis qu’une fois exécutés.

## Validation humaine avant production

La confidentialité explique l’identifiant sans e-mail, la session, les données de progression, la conversion facultative et les limites de récupération. Les durées de conservation existantes ne sont pas remplacées par une nouvelle garantie ; aucune suppression automatique n’est introduite. Faire approuver ces nouvelles formulations et les modalités d’accueil des mineurs avant publication, en conservant les réserves déjà présentes dans les documents légaux.

La publication production et tout réglage Auth de la base active attendent une autorisation distincte après recette. Aucun Google linking n’est prévu dans cette version.

Sources officielles : [Anonymous Sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous), [updateUser](https://supabase.com/docs/reference/javascript/auth-updateuser), [connexion e-mail sans mot de passe](https://supabase.com/docs/guides/auth/auth-email-passwordless), [sessions SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [API SMTP locale Mailpit](https://mailpit.axllent.org/docs/api-v1/).
