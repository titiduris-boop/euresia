# STEP 25 — Alpha Player Journey V1

## Périmètre et inspection

Branche initiale : `feat/alpha-player-journey-v1-25`. HEAD et `origin/main` après fetch : `c37265b205ea53e86b75ea3b4084fb96c02057e9`. Working tree initial propre. Le premier fetch était bloqué par `.git/FETCH_HEAD` en lecture seule ; le fetch autorisé a réussi. Aucun commit, push ou changement distant.

Audit des routes `/`, `/start`, `app/auth/**`, `/onboarding`, `/diagnostic` et `/diagnostic/result`, `/protected` et ses sections Brain, Knowledge, entraînement, Progression et League, `/express`, `/express/continue`, `/missions/[missionId]`, de leurs layouts/composants, du proxy racine et `lib/supabase/proxy.ts`. `lib/auth/proxy.ts` n’existe pas dans ce repo. Le proxy réel est celui de Supabase.

Audit des opérations d’identité et routing, des services/presentations learning, progression et gamification, des API Express, Mission Runs, attempts, onboarding et diagnostic, du package et des tests associés. Les moteurs et contenus frozen sont inchangés ; seule la présentation et la navigation sont corrigées.

## Journey map

```text
/ ou /start → /auth/continue
ANONYMOUS → /auth/login ↔ /auth/sign-up
  → confirmation email si requise → /auth/callback ou /auth/confirm
AUTHENTICATED sans username → /auth/username
USERNAME OK sans onboarding → /onboarding
ONBOARDING OK sans diagnostic → /diagnostic
  → /diagnostic/result → /start → /auth/continue
DIAGNOSTIC OK → destination protégée sûre sauvegardée, sinon /protected

Home /protected
  → POST /api/sessions/express-v1 (création ou reprise)
  → /express/continue?sessionId=…
  → POST /api/sessions/express-v1/next
  → /missions/[missionId]?sessionId=…
  → POST /api/mission-runs/start (idempotent)
  → Learning Card V2 mobile 1/3 → 2/3 → 3/3
    (desktop : carte complète, un CTA Compréhension)
  → Compréhension → Réactivation → Challenge
  → POST /api/mission-runs/complete
  → replace /express/continue?sessionId=…
  → Mission suivante ou résumé de session
  → Retour à l’accueil /protected
  ↔ /protected/progression /protected/brain
    /protected/knowledge /protected/league
```

La navigation Knowledge « S’entraîner » utilise les Missions existantes. Si la connaissance appartient à la session active, elle reprend cette session dans son ordre. Un domaine Brain détaille ses thèmes et permet de revenir au Brain ou à l’accueil.

## Entry flow et destinations

L’ordre central reste auth → username → onboarding → diagnostic → produit. `/start` passe désormais par le routing central même pour un visiteur ; le proxy ne le court-circuite plus.

Le contrat de sécurité `safeInternalDestination` est inchangé : seulement des chemins `/protected` et leurs segments alphanumériques/underscore/tiret. Pas de query, fragment, URL externe, slash ambigu, encodage, backslash ou espace. Une URL Express/Mission utilisée avant authentification revient donc à Home, puis à la session via le launcher ; ce contrat n’a pas été élargi.

Les routes protégées indiquent explicitement leur destination aux gardes centrales. La destination de retour est conservée dans les liens Login ↔ Signup, sur la page de confirmation email et dans le cookie HTTP-only existant lors du passage aux prerequisites. Les requêtes de prefetch des prerequisites ne réécrivent pas ce cookie. `/auth/continue` le consomme après completion. Le compte sans pseudo reçoit déjà ce cookie au redirect du proxy. Aucune duplication des règles métier d’auth.

Username conserve son action pending, ses erreurs françaises et la completion `already_complete`. Onboarding déjà terminé repart vers le routing central sans réécrire ses préférences. Diagnostic déjà terminé rejoint son résultat. Les loading et erreurs existants restent lisibles ; suppression de l’annonce obsolète « Checkpoint 18D ».

## Home, création et reprise Express

La Home possède déjà des liens secondaires vers les quatre sections ; la navigation compacte du layout les rend persistants partout dans `/protected`.

Le launcher affiche « Reprendre ma session » si une lecture serveur authentifiée retrouve une session Express V1 `planned` ou `in_progress`, sinon « Jouer ». Cette lecture n’effectue aucune mutation. En cas d’échec de lecture, le CTA indique que la session active sera reprise automatiquement. Le POST existant reste l’autorité, y compris si un autre onglet change la session entre le rendu et le clic. Il expose déjà `resumed` et récupère les collisions de création par la contrainte d’unicité existante ; aucun nouvel état serveur.

« Environ 3 min » devient « Une courte session ». Le planner garantit au maximum trois slots et peut en produire moins avec un petit catalogue ; aucune nouvelle durée arbitraire, aucun recalibrage.

Une session terminée garde son résumé à son URL `/express/continue`. Le produit autorise déjà plusieurs sessions par jour : aucune règle « session quotidienne unique » ni nouvel état « journée terminée » n’est inventé. Après retour Home, « Jouer » peut donc créer une nouvelle session uniquement après action explicite.

Le verrou immédiat par ref protège le même tick du double clic ; il se libère sur erreur. `replace` évite de retrouver un launcher pending via Back. `/express` a également un retour accueil.

## Mission et Learning Card

La page garde auth, ownership, type Express, engine V1 et status. Une session terminée retourne directement à sa continuation. Une Mission autre que le premier slot incomplet ne peut être ouverte via changement d’URL ; retour à la continuation canonique. Le serveur API conserve ses gardes d’ordre fondées sur les runs.

Une validation de présentation rejette les Missions vides, les positions/rôles invalides, les interactions manquantes ou non supportées, les QCM sans choix exploitables ou avec identifiants de choix dupliqués. Les trois types existants restent QCM, TRUE_FALSE, SHORT_ANSWER. Les solutions ne sont jamais exposées.

Au refresh/reprise, une lecture de `mission_runs` et `attempts` limitée à l’utilisateur et au contexte session restaure la première interaction sans réponse. Si les trois réponses sont enregistrées, un CTA « Terminer la mission » finalise le run existant. Si l’API start renvoie un autre run que le snapshot, l’UI repart à zéro pour ce run. Le serveur reste responsable des réponses, récompenses et états. Les panels de lecture non soumis ne sont pas persistés : avant la première réponse, le refresh reprend Découverte 1/3.

Learning Card V1/V2 inchangée : mobile trois panels, Retour interne par état React, focus sur le titre du panel, un CTA final vers Compréhension. Desktop : carte complète. Aucun changement Step 24.

Retry local au démarrage. Verrous immédiats sur soumission de réponse et completion ; bouton/input désactivés pendant la requête, aucune réponse vide. Auto-next correct conservé à 900 ms, correction et continuation après réponse incorrecte conservées. L’input de réponse courte est nommé pour les technologies d’assistance.

En cas d’erreur réseau de réponse, « Reprendre la mission » recharge sa lecture serveur avant de répondre à nouveau : cela vérifie si la réponse a été enregistrée malgré la perte d’accusé de réception. L’API Mission attempts autorise historiquement plusieurs essais, contrairement au diagnostic idempotent par item ; ce chantier ne change pas ce contrat ni le scoring. Une erreur de completion propose le retry idempotent existant.

Après completion Express, une seule redirection `replace` puis retour du handler ; pas de setState de résultat autonome ni de second redirect. L’état de finalisation reste verrouillé pendant la navigation. La page Mission expose un retour accueil sans abandonner la session.

## Summary

Le résumé conserve : session terminée, nombre réel de Missions, titres/intention, XP réellement attribués, total XP/niveau/progression, streak, LP et bilan des réponses disponible dans un détail dépliable. CTA primaire « Retour à l’accueil ». Aucun CTA du résumé ne relance une session. Le détail et les actions corrigées ont une hauteur minimale de 44 px.

## États des écrans

| Écran | Loading / empty | Error / récupération | Success |
|---|---|---|---|
| Login / Signup | pending et confirmation email | message français, formulaire réutilisable | auth/continue ou confirmation |
| Username | Suspense, action pending | erreur française, retry formulaire | continuation centrale |
| Onboarding | Suspense, motivation obligatoire, domaines facultatifs | formulaire conservé, nouvelle tentative | continuation centrale |
| Diagnostic | Suspense, préparation question | retry initial ; erreur réponse française | résultat puis routing |
| Home | Suspense ; KR absent, zéro connaissances traités | boundary retry + accueil | launcher et liens produit |
| Express | préparation puis redirect Mission ; ID absent → /express | message français, retry et accueil | summary |
| Mission | Suspense puis start pending ; contenu invalide refusé | boundary, start retry, reprise réponse, completion retry | continuation Express ou résultat autonome |
| Brain / domaine | Suspense ; domaine sans connaissances expliqué | boundary ; domaine invalide → not-found | domaines/thèmes et retours |
| Knowledge | Suspense ; vide global ou filtre expliqué | boundary ; entraînement indisponible expliqué | connaissances et entraînement |
| Progression | Suspense ; historique vide ou incomplet expliqué | boundary | graphiques et évolution existants |
| League | Suspense ; aucun membership invite à faire une session | boundary | classement et LP existants |

`app/error.tsx` masque l’erreur technique et propose Réessayer + retour au routing central. `app/not-found.tsx` fournit un message français et un retour. Une erreur de lecture du profil dans le proxy laisse les pages rejoindre cette boundary ; les API gardent le 503 JSON français. Les logs serveur peuvent rester techniques. Les réponses API historiques techniques ne sont pas injectées dans le texte joueur.

Les fetch des composants de parcours ont une échéance de 20 secondes pour libérer les états pending et afficher la récupération. Une échéance cliente n’annule pas une mutation serveur déjà reçue : reprendre/recharger permet de retrouver les faits persistés.

## Matrice reprise et navigation

| Cas | Comportement |
|---|---|
| Refresh login/username/onboarding | état serveur vérifié ; saisie non enregistrée à ressaisir |
| Refresh diagnostic | item courant fourni par le diagnostic existant |
| Refresh Learning Card sans réponse | Découverte recommence ; aucun scoring |
| Refresh Mission avec réponses | première interaction restante ou finalisation |
| Back / retour plus tard | gardes serveur ; launcher reprend une session active ; replace pour les transitions Express |
| URL protégée directe avec prerequisites incomplets | auth/prerequisite ordonné puis destination whitelistée |
| `sessionId` absent/array | /express, aucune session déduite du client |
| ID invalide/étranger | aucune exposition ; erreur/retour accueil ou launcher suivant la route |
| Mission/slot déjà complété | continuation canonique vers la prochaine Mission ou le résumé |
| Session terminée | summary idempotent via /next |
| API indisponible | échéance/retry utile, aucun message SQL/UUID visible |

## Mobile et accessibilité

Contrôle statique à 320, 375, 400 px et desktop : conteneurs `w-full/max-w-*` avec marges horizontales ; formulaires single-column ; onboarding responsive ; nav `flex-wrap` en flux normal (aucune sidebar ni overlay) ; QCM multiline ; nouveaux CTA 44/48 px et wrapping ; Learning Cards avec `min-w-0`, break-words et focus conservé. Knowledge/counters et listes Brain wrap ; graphique Progression en SVG `viewBox` fluide ; classement League avec colonne centrale `minmax(0,1fr)` et `min-w-0`. Aucun `window.innerWidth` ou HTML injecté.

Ces contrôles statiques ne constituent pas une mesure réelle de `scrollWidth`, des contrastes ou du focus sur navigateur. Aucun navigateur local/Playwright n’est installé dans le workspace ; inspection visuelle et navigation clavier/tactile restent à exécuter aux quatre largeurs, en thèmes clair/sombre.

## Tests

`npm run test:alpha-player-journey-v1` : fonctions réelles de routing/validation/reprise, composants launcher et navigation exécutés avec hooks déterministes, double clic même tick, pending, erreur/retry, lecture active avec ownership, rendu de nav active imbriquée, page de confirmation Signup et vraie page Mission avec ownership, état terminé, steps invalides et réponses persistées isolées ; audit AST des textes JSX/HTML dangereux et contrôles de routes/gardes/integration. Pas de transport distant.

Toutes les commandes requises ont été exécutées :

| Commande | Résultat final |
|---|---|
| npm run test:alpha-player-journey-v1 | PASS |
| npm run test:session-engine | PASS — 10 suites |
| npm run test:player-progression-v1 | PASS — 7 suites |
| npm run test:weekly-leagues-v1 | PASS — PostgreSQL local compris |
| npm run test:auth-public-identity-v1 | PASS — PostgreSQL local compris |
| npm run test:content-model-v2 | PASS |
| npm run test:learning-cards-v1 | PASS |
| npm run test:learning-cards-v2 | PASS |
| npm run test:content-quality-v2 | PASS |
| npm run test:alpha-content-hardening-v1 | PASS |
| npm run test:home | PASS |
| npm run test:knowledge | PASS |
| npm run test:brain | PASS |
| npm run lint | PASS |
| npm run build | PASS |
| git diff --check | PASS |

Les premières exécutions Progression, Content Model et Content Hardening étaient bloquées par `spawnSync EPERM`, Auth/League par Docker ; relancées avec autorisation hors sandbox. Le premier build a révélé `usePathname` hors Suspense ; correction du layout puis build vert. Warnings Node préexistants `MODULE_TYPELESS_PACKAGE_JSON` non bloquants. Le contenu et les migrations ne sont pas modifiés.

## Smoke manuel préparé — non exécuté sur compte distant

Utiliser `npm run dev` et un projet Supabase de test isolé pour tout scénario qui écrit des réponses, crée un compte ou termine une session. Ne pas lancer ces écritures sur production. Aucune modification artificielle d’un utilisateur distant existant.

### A. Compte de test existant complet

- [ ] Login ; arriver à Home.
- [ ] Ouvrir chaque section avec la nav ; contrôler son état actif et Tab/Enter.
- [ ] Jouer ; double clic ; une seule session active. Revenir Home puis reprendre.
- [ ] À 320/375/400 px : Learning Card 1/3 → 2/3 → 3/3, Retour interne et focus ; desktop carte complète.
- [ ] Compréhension, Réactivation, Challenge : réponses vides, correctes/incorrectes, loading/correction ; couvrir QCM/TRUE_FALSE/SHORT_ANSWER selon Missions disponibles.
- [ ] Refresh après une réponse : aucune étape déjà répondue à refaire. Refresh avant une réponse : lecture recommence.
- [ ] Couper le réseau au démarrage et après un submit ; retry/reprise cohérents avec l’état enregistré.
- [ ] Fin Mission → suivante ; URL d’un slot ultérieur refusée ; Back cohérent.
- [ ] Fin Session → résumé (Missions, réponses, XP, streak, LP), refresh idempotent.
- [ ] Retour Home → Progression → Brain → Knowledge → League.
- [ ] `sessionId` absent, invalide, étranger ; aucune donnée d’un autre joueur, chemin de retour visible.
- [ ] Vérifier absence d’overflow/CTA hors écran aux quatre largeurs, clavier, clair/sombre.

### B. Prerequisites

Utiliser des comptes dédiés naturellement à l’étape voulue dans le projet de test : signup confirmé sans username ; compte après username mais avant onboarding ; compte après onboarding mais avant diagnostic. Aucun reset de données d’un vrai utilisateur.

- [ ] Ouvrir `/protected/league` anonymement ; Login ou Signup → username → onboarding → diagnostic → résultat → League.
- [ ] Compte sans username : URL protégée → username ; refresh et completion déjà acquise.
- [ ] Compte sans onboarding : URL protégée → onboarding ; refresh, erreur réseau, retry ; retour à la destination.
- [ ] Compte sans diagnostic : URL protégée → diagnostic ; refresh en cours et après completion ; retour destination.
- [ ] `next` externe/encodé/avec query est ramené à Home ; aucun open redirect.
- [ ] Confirmation email et retour Login/Signup avec destination conservée.

## Limitations et différé

Aucun E2E sur navigateur ni smoke connecté distant exécuté. L’auto-next actuel de 900 ms reste volontairement inchangé ; une correction longue peut ne pas être lue avant avance. Le panel de lecture non soumis n’est pas persisté. Une réponse perdue côté transport nécessite la reprise serveur ; le contrat historique de multiples attempts Mission n’est pas remplacé.

Google OAuth réel et reset-password entre Codespaces/localhost restent à vérifier sur environnement de test, comme documenté dans `docs/auth-public-identity-v1.md`. La flag Google demeure inchangée. Production readiness, review/freeze et déploiement ne sont pas déclarés validés par ces tests locaux.

Step 26 : Alpha Telemetry & Learning Analytics, instrumentation, éventuels E2E de parcours, mesures de durée réelle et de points de friction. Aucun event tracking, table, migration ou dashboard analytics créé au Step 25.

## Git final pour review

HEAD inchangé : `c37265b205ea53e86b75ea3b4084fb96c02057e9`, branche `feat/alpha-player-journey-v1-25`. `git status --short` : 25 fichiers suivis modifiés, 7 fichiers nouveaux non suivis (dont ce document). Aucun fichier staged.

`git diff --stat` sur les fichiers suivis : `25 files changed, 170 insertions(+), 101 deletions(-)`. Les fichiers nouveaux sont absents de cette statistique Git tant qu’ils ne sont pas ajoutés :

- `app/error.tsx`
- `app/not-found.tsx`
- `components/product-navigation-v1.tsx`
- `docs/alpha/ALPHA_PLAYER_JOURNEY_V1.md`
- `lib/learning/express-entry-v1.ts`
- `lib/learning/mission-journey-v1.ts`
- `scripts/test-alpha-player-journey-v1.mts`

Les modifications restent uniquement dans le working tree pour review ChatGPT.
