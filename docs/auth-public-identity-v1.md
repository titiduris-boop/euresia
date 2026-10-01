# STEP 23 — Auth & Public Identity V1

## Architecture et audit initial

Supabase Auth reste l’autorité pour les mots de passe, sessions, confirmations et identities OAuth. Aucun hash de mot de passe n’est créé par l’application. Les clients existants `@supabase/ssr` utilisent les cookies et PKCE ; le proxy renouvelle les sessions avec `getClaims()`. Les opérations sensibles vérifient l’utilisateur avec `getUser()`.

La migration d’origine `20260928125140_core_foundation.sql` définit `public.profiles` : `id` (PK/FK `auth.users.id`, cascade), `display_name`, `created_at`, `updated_at`. Le streak ajoute `timezone` (`UTC` par défaut). `on_auth_user_created` appelle `handle_new_user()` pour insérer un profil vide ; `profiles_set_updated_at` appelle `set_updated_at()`. Le backfill historique reste intact. Aucun nom ni metadata Google n’alimente le pseudo.

Le flow précédent vérifiait onboarding puis diagnostic dans `/start` et le guard Step 21. Le callback allait directement à `/protected`, le signup supposait la confirmation email et `/auth/confirm` acceptait un `next` arbitraire. Step 23 remplace ces comportements, conserve les chemins existants et partage un seul formulaire pour éviter les flows concurrents.

## Email privé, pseudo public

L’email sert uniquement à l’authentification. Il n’est pas ajouté à `profiles`, aux payloads League, aux fallbacks, aux URL, aux logs ou aux props produit. Le helper serveur `getCurrentPublicIdentityV1()` renvoie uniquement `userId` interne, `username` nullable et `identityComplete`. Il ne transporte pas l’email. Aucune page compte/public profile ni API de recherche de joueurs n’est créée.

`display_name` historique reste conservé mais n’est pas une source d’identité publique. Le composant starter `AuthButton`, devenu obsolète après la consolidation du flow Auth, a été supprimé du dépôt lors du cleanup post-Step 23.

## Règles username V1

- Choix obligatoire après authentification, avant l’utilisation normale de l’app.
- 3 à 20 caractères ASCII : `A-Z`, `a-z`, `0-9`, `_` uniquement.
- Espaces, `@`, ponctuation et lettres accentuées refusés.
- Trim des espaces ASCII de début/fin (espace, tabulation, LF, CR, FF, VT), identique en TypeScript et SQL.
- Casing affiché conservé. Unicité PostgreSQL sur `lower(username)` ; `Titouan`, `titouan`, `TITOUAN` désignent la même identité.
- Réservés, sans casse : `admin`, `administrator`, `moderator`, `mod`, `support`, `system`, `culturepointg`, `culture_point_g`, `openai`.

La liste est versionnée dans `identity-rules-v1.ts` et dans les contraintes/RPC SQL ; les tests vérifient leur concordance. Toute modification future doit synchroniser présentation et nouvelle migration.

La page `/auth/username` valide au submit. Le claim réussi poursuit immédiatement le flow. Elle explique les contraintes et affiche les erreurs invalide, réservé, pris, profil indisponible ou réseau. Aucun checker réseau à chaque frappe.

## Claim atomique et sécurité

La Server Action reçoit seulement le pseudo. `claimCurrentUsernameV1()` obtient l’utilisateur via `getUser()`, lit son profil puis appelle `claim_username_v1(p_user_id, p_username)` avec l’ID obtenu côté serveur. Aucun `user_id` envoyé par le navigateur n’est accepté.

Le RPC `SECURITY DEFINER`, avec `search_path = ''`, est exécutable uniquement par `service_role`. Les droits PUBLIC/anon/authenticated sont retirés. Il verrouille le profil (`FOR UPDATE`), refuse de remplacer un choix existant, puis effectue l’UPDATE. L’index unique est l’autorité pour la concurrence entre profils ; `unique_violation` devient le résultat produit `taken`. Deux variantes de casse concurrentes ont exactement un succès. Un retry du même pseudo sans casse renvoie `claimed` sans nouvelle écriture ni changement de casing.

Les contraintes CHECK protègent longueur, caractères et réservations même hors RPC. La RLS conserve la lecture du seul profil courant et l’ownership des modifications historiques. Les droits de mutation de table sont retirés aux rôles navigateur ; seuls `display_name` et `timezone` restent modifiables par l’utilisateur sur son propre profil. Un navigateur ne peut ni modifier directement son pseudo ni celui d’un autre joueur, ni appeler le RPC avec l’ID d’un tiers.

La clé `SUPABASE_SECRET_KEY` reste exclusivement serveur, déjà nécessaire aux lectures progression/League. Aucun secret Google ne se trouve dans le dépôt.

## Existing users et migration

Nouvelle migration transactionnelle : `20261001160000_auth_public_identity_v1.sql`. Elle ajoute `profiles.username text NULL`, trois CHECK, un index unique partiel, le RPC de claim et remplace uniquement `get_weekly_league_v1`.

Modèle final : `id`, `display_name`, `created_at`, `updated_at`, `timezone`, `username`. Les deux triggers restent inchangés. Les anciens utilisateurs conservent exactement leur `auth.users.id`, leurs profils et historiques. Aucun pseudo n’est généré depuis un email ou des metadata. Une session existante avec `username NULL` est dirigée vers le choix du pseudo. Après claim, les vrais états onboarding et diagnostic sont repris.

Aucun historique KR, XP, streak, mission, knowledge, diagnostic ou League n’est réécrit. Aucune migration Step 20/21/22 n’est modifiée. La colonne doit rester nullable puisque chaque nouvel utilisateur est créé avant de choisir son pseudo. Un futur NOT NULL nécessiterait aussi de revoir ce cycle de création, même après migration des anciens comptes.

Step 23 a été appliqué sur `culture-point-g-dev` : la migration `20261001160000_auth_public_identity_v1.sql` a réussi. Un ancien compte réel a été smoke-testé : le claim du username fonctionne, le username reste conservé après refresh et logout/login sans être redemandé, et les historiques ainsi que la Weekly League sont préservés (130 LP, même classement et même membership). Cette validation concerne l’environnement de développement ; elle ne signifie pas qu’un environnement de production existe déjà.

## Email/password

Routes conservées : `/auth/login`, `/auth/sign-up`, `/auth/sign-up-success`, `/auth/forgot-password`, `/auth/update-password`.

Signup : email + mot de passe + confirmation, validation de l’email et minimum 8 caractères sans composition imposée, puis `signUp`. Supabase conserve l’autorité finale et peut appliquer une politique plus forte.

- Session immédiate : `/auth/continue` → choix du pseudo → onboarding → diagnostic → Home.
- Pas de session : écran « Vérifie ta boîte mail » ; le lien de confirmation revient au callback puis reprend le même flow.

Login : `signInWithPassword` → `/auth/continue` → premier prérequis manquant. Les erreurs Supabase sont traduites en messages français, jamais affichées brutes. Les formulaires permettent afficher/masquer les mots de passe.

Forgot password : `resetPasswordForEmail` avec un callback de récupération construit depuis `window.location.origin`. Message neutre : si un compte correspond, un lien sera reçu. Pas de recherche de compte.

Reset : `/auth/callback?recovery=1` échange le code PKCE, vérifie `getUser()`, puis mène à `/auth/update-password`. La page exige une session. Nouveau mot de passe + confirmation → `updateUser({ password })` → `/auth/continue`. La session de récupération est conservée ; les prérequis produit s’appliquent ensuite. Un lien absent/invalide/expiré mène à une erreur française avec liens connexion et récupération.

Logout : `signOut()`, nettoyage du cookie de destination par POST `/auth/logout`, remplacement vers login et rafraîchissement du routeur. Une erreur de nettoyage ne bloque pas le retour login après fermeture de session.

## Google OAuth et callback

Google OAuth reste implémenté, sans suppression du flow ni des callbacks. Le bouton « Continuer avec Google » est masqué par défaut (`NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false` dans `.env.example` ; variable absente ou différente de `"true"` : masqué). `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` l’affiche uniquement sur Login et Signup, jamais sur Forgot ou Update Password, sans changement de code. Cette variable publique est prise en compte au build ; reconstruire et redéployer l’application après son activation. `signInWithOAuth({ provider: 'google', options: { redirectTo } })` utilise le client SSR navigateur PKCE existant.

`/auth/callback` exige un code, appelle `exchangeCodeForSession`, vérifie ensuite `getUser()`, puis utilise le routing central. Code absent, échange échoué, utilisateur absent ou lecture profil indisponible : `/auth/error`, sans message Supabase/token/email en URL.

- Nouveau compte Google : pseudo obligatoire.
- Compte Google existant avec pseudo : onboarding/diagnostic/Home selon ses états.
- Aucun prénom, nom, email ou display name Google ne devient le pseudo.
- Aucune fusion ou liaison custom n’est implémentée. Pour un email déjà utilisé, le comportement dépend des règles natives Supabase, du provider et de la configuration de linking. Vérifier ces cas manuellement ; ne pas recréer un compte métier ni déplacer ses historiques.

`/auth/confirm` reste disponible pour les templates email utilisant `token_hash` ; types acceptés : `signup`, `email`, `recovery`. Après `verifyOtp`, la vérification utilisateur et les destinations sont les mêmes. `recovery` mène au reset. Ne pas transmettre de messages d’erreur bruts dans l’URL.

Références : [Google OAuth Supabase](https://supabase.com/docs/guides/auth/social-login/auth-google), [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow), [password auth](https://supabase.com/docs/guides/auth/passwords).

## Routing et guards

`routing-v1.ts` contient la décision pure ; `player-entry-v1.ts` charge l’identité et les états réels côté serveur. Ordre :

1. Anonyme → login.
2. Pseudo absent → username.
3. Onboarding non terminé → onboarding.
4. Diagnostic non terminé → diagnostic.
5. Complet → `/protected` ou destination interne validée.

`requirePlayerEntryV1` utilise cette logique pour Home, Progression, Knowledge, Brain et League. Les layouts Express, Missions et Play imposent le flow complet. Les layouts Onboarding et Diagnostic protègent leurs prérequis tout en conservant le résultat diagnostic. Le proxy impose l’authentification et le pseudo à tous les accès produit ; les API renvoient 401/403, ou 503 si le profil est indisponible. Les cookies de session renouvelés sont conservés sur les réponses et redirections.

`/auth/continue` centralise la redirection après auth ou claim. `/start` et la racine `/` y renvoient aussi ; la page publique starter obsolète est retirée, sans changement de la Home `/protected`. Une destination interne est conservée dans `cpg-auth-next` (HttpOnly, SameSite=Lax, Secure sur HTTPS, durée 1h) pendant les étapes et consommée après complétion. Ce cookie ne donne aucun privilège.

`safeInternalDestination` accepte uniquement `/protected` et ses chemins composés de segments ASCII lettres/chiffres/underscore/tiret. Pas de query, fragment, encodage %, antislash, espaces ou segments `..`. Les URL externes, `//evil.com`, `javascript:…`, routes auth et autres valeurs tombent sur `/protected`. `/protected/league` est accepté uniquement après les prérequis. Les liens de récupération sont des destinations fixes, séparées de `next`.

## League

La nouvelle définition SQL joint le ranking existant à `profiles` : `coalesce(username, 'Joueur ' || seat_number)` avec padding historique. Un claim change immédiatement la lecture du même membership. Aucun group, seat, membership ni événement LP n’est créé par ce changement.

Le contrat `displayName / leaguePoints / rank / isCurrentUser / zone` reste inchangé. Le helper serveur retire toujours `userId` interne avant props/HTML. L’utilisateur courant reste « Toi ». Aucun changement du composant League ni de l’économie.

## Google OAuth manual setup

Le provider Google n’est pas configuré actuellement. La configuration Google Cloud / Supabase pourra être faite plus tard, entièrement manuellement, avant d’activer `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`. Aucun secret Google ne doit être ajouté dans Git.

1. Google Cloud Console : créer/configurer un projet, l’écran de consentement OAuth et un client OAuth de type application Web. Configurer les test users si l’application est en mode test.
2. Redirect URI Google : copier exactement l’URL callback Supabase indiquée dans le projet/provider (généralement `https://<project-ref>.supabase.co/auth/v1/callback`). Il s’agit du callback Supabase, distinct du callback de l’app.
3. Supabase Dashboard → Authentication → Providers → Google : activer le provider et saisir Client ID et Client Secret. Ne jamais les mettre dans Git, dans une variable NEXT_PUBLIC ou dans la documentation.
4. Authentication → URL Configuration : régler Site URL pour l’origine de l’environnement et ajouter les Redirect URLs autorisées pour le callback de l’app, notamment `https://<codespace-courant>-3000.app.github.dev/auth/callback` et le callback de la future production. Vérifier les URLs avec les paramètres `next` et `recovery` utilisés par l’app selon les règles d’allowlist du Dashboard.
5. Codespaces : copier l’URL HTTPS réelle du port transféré ; chaque Codespace peut changer. Ajouter cette URL courante à l’allowlist Supabase pendant le dev. Le code utilise l’origine effective du navigateur et l’origine de la requête callback ; il ne fait confiance à aucun paramètre origine ni header forwarded fourni par l’utilisateur.
6. Vérifier les templates confirmation/reset, les réglages email confirmation et SMTP : soit callback PKCE via le RedirectTo, soit le template `token_hash` vers `/auth/confirm?type=signup` ou `type=recovery`. Pour PKCE, ouvrir le lien dans le navigateur qui a commencé le flow (cookie de verifier requis). Un lien ouvert ailleurs échoue proprement et doit être redemandé, ou utiliser un template token_hash adapté.

Ne pas configurer Google Cloud réel dans les tests automatisés. Ne pas demander de secrets dans l’application.

## Tests et responsive

`npm run test:auth-public-identity-v1` regroupe les tests TypeScript hors réseau, les composants rendus, les vrais handlers callback/confirm/continue/proxy avec doubles de transport, et PostgreSQL Docker 17 jetable (network none). Il n’accepte aucune URL de base distante.

Couverture : limites 2/3/20/21, caractères, trim, réservés, erreurs françaises, payloads signup/login/reset/update, signup avec/sans session, bouton Google masqué si la flag est absente ou différente de `"true"`, visible uniquement sur Login/Signup si activée, OAuth provider/redirect, callback success/failure/session, routing/guards, open redirects, ownership serveur, legacy NULL, contraintes PostgreSQL, RLS, unicité sans casse et concurrence réelle. League : membership, seat, événements LP, rang et zones préservés, pseudo immédiat et fallback, projection sans email/UUID.

Les régressions Step 20 et Step 22 sont inchangées. Les doubles auth Step 21 incluent désormais la nouvelle colonne et les cookies ; les assertions produit restent intactes.

Préviews des composants réels hors réseau : après `npm run build`, `node scripts/test-auth-public-identity-v1.mts --write-preview`, puis `node scripts/check-auth-public-identity-browser-v1.mjs <chemin-module-playwright>`. Le navigateur vérifie Login, Signup, Username, Forgot et Update à 390/1440 px, light/dark : overflow, cibles de 44px, labels, autocomplete, références aria, focus clavier visible, Enter natif et contraste du texte. Les captures sont écrites sous `/tmp/cpg-step23-preview`. Ces previews ne remplacent pas les tests humains de session, de mail ou de Google réel.

## Validation humaine après migration/configuration

- A : nouveau compte email/password, mot de passe trop court et confirmation différente.
- B : signup avec confirmation email activée ; également vérifier la configuration sans confirmation.
- C : choisir un pseudo valide, puis poursuivre onboarding et diagnostic.
- D : pseudo déjà pris, variantes de casse, réservé et invalide.
- E : logout/login, pseudo demandé une seule fois.
- F : forgot/reset, lien expiré, mauvais navigateur PKCE, nouveau mot de passe.
- G : nouveau compte Google → pseudo obligatoire.
- H : compte Google complet → flow produit ; vérifier annulation/refus provider.
- I : ancien compte réel → pseudo demandé une seule fois, historiques conservés.
- J : League affiche le pseudo sur le même membership, utilisateur courant « Toi ».
- K : mobile/light/dark sur les cinq formulaires, clavier et lecteur d’écran.
- Vérifier aussi le cas d’email déjà présent avec autre identity selon les règles Supabase et `/auth/login?next=/protected/league` avec tous les prérequis.

## Limites V1

Pseudo choisi une seule fois, pas d’UI de modification. Une évolution future peut conserver la colonne/index et remplacer le RPC avec des règles explicites ; aucun changement libre, historique ou cooldown n’est ajouté. Pas d’avatar, bio, profil public détaillé, graph social, duel, modération complète, passkeys ou 2FA. Les destinations `next` sont volontairement limitées aux routes produit `/protected` sans query. Pas de refonte Home ni de changement Session Engine, KR/XP/streak ou économie League.

## Inventaire des fichiers Step 23

Fichiers modifiés :

- `.env.example`
- `app/auth/callback/route.ts`
- `app/auth/confirm/route.ts`
- `app/auth/error/page.tsx`
- `app/auth/forgot-password/page.tsx`
- `app/auth/login/page.tsx`
- `app/auth/sign-up-success/page.tsx`
- `app/auth/sign-up/page.tsx`
- `app/auth/update-password/page.tsx`
- `app/page.tsx`
- `app/start/page.tsx`
- `components/forgot-password-form.tsx`
- `components/login-form.tsx`
- `components/logout-button.tsx`
- `components/sign-up-form.tsx`
- `components/update-password-form.tsx`
- `lib/progression/require-player-entry-v1.ts`
- `lib/supabase/proxy.ts`
- `package.json`
- `scripts/player-progression-test-runtime.mts`
- `scripts/test-home-v1.mts`
- `scripts/test-rating-history-v1.mts`

Fichiers créés :

- `app/auth/continue/route.ts`
- `app/auth/layout.tsx`
- `app/auth/logout/route.ts`
- `app/auth/username/actions.ts`
- `app/auth/username/page.tsx`
- `app/diagnostic/layout.tsx`
- `app/express/layout.tsx`
- `app/missions/layout.tsx`
- `app/onboarding/layout.tsx`
- `app/play/layout.tsx`
- `components/auth-form-v1.tsx`
- `components/username-form-v1.tsx`
- `docs/auth-public-identity-v1.md`
- `lib/auth/auth-operations-v1.ts`
- `lib/auth/callback-v1.ts`
- `lib/auth/identity-rules-v1.ts`
- `lib/auth/player-entry-v1.ts`
- `lib/auth/public-identity-v1.ts`
- `lib/auth/route-response-v1.ts`
- `lib/auth/routing-v1.ts`
- `scripts/check-auth-public-identity-browser-v1.mjs`
- `scripts/test-auth-public-identity-all-v1.mjs`
- `scripts/test-auth-public-identity-postgres-v1.mjs`
- `scripts/test-auth-public-identity-v1.mts`
- `scripts/test-auth-public-identity-v1.sql`
- `scripts/test-auth-routes-v1.mts`
- `supabase/migrations/20261001160000_auth_public_identity_v1.sql`

## Résultats de validation locale

- `npm run test:auth-public-identity-v1` : PASS, y compris PostgreSQL réel jetable et tests des handlers/proxy.
- `npm run test:weekly-leagues-v1` : PASS, y compris PostgreSQL, économie et concurrence Step 22.
- `npm run test:player-progression-v1` : PASS, 7 suites.
- `npm run test:session-engine` : PASS, 10 suites.
- `npm run build` : PASS (compilation, TypeScript et génération des pages).
- Lint ciblé sur tous les fichiers TypeScript/JavaScript modifiés ou créés : PASS, zéro erreur/avertissement.
- `git diff --check` : PASS.
- Chromium offline, 5 formulaires × 2 largeurs × 2 thèmes : PASS. Contraste texte minimum mesuré : 5,70:1. Captures et contrôle visuel réalisés.
- Audit diff : aucune modification des migrations appliquées ou des engines/économies frozen ; aucun secret Google, mot de passe loggé, metadata auth affichée ou écriture navigateur username.

Déjà réalisé : tests automatisés locaux PASS, migration Step 23 réussie sur `culture-point-g-dev`, smoke d’un ancien compte réel, claim username, refresh et logout/login sans nouvelle demande de username, conservation des données historiques et de la Weekly League à 130 LP avec le même classement et le même membership ; le joueur courant reste affiché « Toi ». Le commit et le push des changements Step 23 sur la branche ont été réalisés.

Reste volontairement différé : configuration Google OAuth réelle et smoke Google (Google n’est pas configuré ni testé, et son bouton reste masqué par défaut), validation finale de la cohérence des redirects forgot/reset password entre Codespaces et localhost (known issue, malgré un flow globalement fonctionnel), et environnement de production. Le merge et le freeze de Step 23 restent soumis à la review finale.
