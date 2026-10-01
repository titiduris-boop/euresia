# Player Progression V1 — Step 21A à 21F

Les sections 21A/21B/21C conservent le contexte de chaque livraison. La navigation
finale et les consommateurs désormais implémentés sont décrits en 21D/21E/21F.

## Périmètre et sources de vérité

La fondation serveur transforme les données persistées en un contrat commun pour
Home, Profil, Mon cerveau et les futures vues de progression. Aucun changement de
Home, du moteur Step 20, de ses écritures, de l’économie ou de la DA.

| Signal | Signification | Lecture V1 | Preuves de référence |
| --- | --- | --- | --- |
| Knowledge Rating | Niveau estimé de culture générale | `user_global_ratings`, `user_domain_ratings` | États de connaissance ; moteur KR V0.1 |
| Historique KR | Estimations effectivement enregistrées | `user_rating_history` | Source Diagnostic ou Mission de chaque snapshot |
| XP / niveau | Activité et progression joueur | Somme SQL des `xp_events`, puis `player-level-v0.ts` | Événements immuables, anciens 50 XP compris |
| Streak | Régularité | `user_streaks` | Journées dans `streak_events`, fuseau du profil |
| Connaissances | État interprété et révision | `user_knowledge_states` | Tentatives ; moteur Mastery V0 |

Les ratings, états et streak sont les **valeurs courantes persistées**, dérivées
par leurs services existants. Le read model ne les recalcule pas. Un streak est
celui enregistré à la dernière activité ; V1 ne transforme pas sa valeur selon
les jours écoulés depuis cette activité. `lastActiveDate` permet de contextualiser
ce nombre. Un échec antérieur d’écriture KR peut laisser le courant en avance sur
le dernier snapshot ; les deltas sont alors indisponibles plutôt qu’inventés.

## Architecture et sécurité

`lib/progression/player-progression-v1.ts` expose `getPlayerProgressionV1()` sans
argument utilisateur. Le service appelle `auth.getUser()`, refuse une identité
absente/invalide et transmet uniquement cet ID à la RPC serveur. Il vérifie aussi
que les faits retournés appartiennent à cette identité. Les erreurs de lecture
remontent ; elles ne deviennent pas une fausse progression vide.

La RPC `get_player_progression_facts_v1` est SQL, `STABLE`, `SECURITY INVOKER`, avec
search path vide et noms de tables qualifiés. Seul `service_role` a EXECUTE.
Les rôles `PUBLIC`, `anon`, `authenticated` n’y ont pas accès. Elle ne modifie
aucune donnée. Les consommateurs n’exposent jamais un choix de userId au navigateur.
Aucune route API ajoutée.

Un appel SQL fournit les faits dans un snapshot de lecture cohérent. XP et
compteurs sont agrégés dans PostgreSQL : aucun transfert des événements XP ou des
états individuels vers Next.js. React `cache` réutilise le résultat dans une même
requête de rendu serveur ; il n’y a aucun cache persistant ou global entre joueurs.

`player-progression-model-v1.ts` contient l’assemblage pur, les types du modèle,
les libellés produit et les helpers de deltas. Ce module est également `server-only`.
Les tests neutralisent ce marqueur et remplacent seulement les transports.

## Migration

`20261001120000_player_progression_read_v1.sql` ajoute uniquement la RPC et un
index d’historique par utilisateur, périmètre, domaine et ordre `(created_at, id)`.
La clé de domaine utilise COALESCE avec un UUID sentinelle pour que les requêtes
avec domaine NULL (global) et avec domaine renseigné utilisent la même égalité
indexable. Le périmètre différencie global et domaine, y compris si un domaine
avait cet UUID. Aucun nouveau stockage, aucune table dérivée, aucune modification
des migrations Step 20. Migration validée sur PostgreSQL 17 local jetable ; elle
n’est pas appliquée à un Supabase distant.

## Contrat de lecture

L’exemple complet et synthétique est dans
[`player-progression-v1.example.json`](./player-progression-v1.example.json).
Il contient les sept domaines, dont les domaines sans rating ni état.

- `modelVersion`, `asOf` : version de contrat et instant SQL utilisé pour les révisions.
- `knowledgeRating` : rating exact enregistré (pas d’arrondi de présentation),
  estimateStatus, evidenceCount, productStatus, isEstablished, history, evolution.
- `domains[]` : tous les domaines actifs, ordonnés par sortOrder puis ID ; domainId,
  slug, name, sortOrder, même contrat de rating/historique/deltas et résumé knowledge.
- `xp` : totalXp réel et PlayerLevelProgress V0 complet.
- `streak` : currentStreak, longestStreak, lastActiveDate ; défaut 0/0/null.
- `knowledge` : totalKnown, totalSeen, learningCount, fragileCount, masteredCount,
  reviewDueCount et unseenCount.

`totalKnown` et `totalSeen` sont synonymes dans cette V1 : nombre de Nodes ayant
une ligne d’état, et non nombre de Nodes maîtrisés. La distribution learning,
fragile, mastered partitionne cet ensemble. `reviewDueCount` est un compteur
transversal : un Node mastered peut être à revoir. Le prédicat est exclusivement
`next_review_at <= asOf` ; NULL et les dates futures ne sont pas dues.

Les résumés utilisent tous les états du joueur, même si leur Node n’est plus
validé/jouable. La taxonomie Node → chapitre → thème donne le domaine. Le résumé
global inclut aussi les connaissances de domaines inactifs ; seuls les domaines
actifs apparaissent dans `domains`. Cela préserve la réalité des connaissances vues
sans prétendre mesurer une couverture du catalogue jouable actuel.

`unseenCount = null` : le catalogue réellement jouable dépend de la Mission
canonique validée, de trois interactions validées liées au même Node validé et de
la résolution taxonomique. Compter simplement les Nodes validés serait trompeur.
La réutilisation d’une définition commune de ce catalogue sera un lot ultérieur ;
21A ne duplique ni ne remanie le moteur gelé.

## Historique et deltas

Chaque périmètre retourne les **100 derniers snapshots** (borne RPC 2 à 200),
chronologiques, départagés par ID si dates identiques. Pas de points interpolés.
`hasMore` annonce explicitement une fenêtre tronquée. `initialDiagnostic` contient
le premier snapshot Diagnostic du périmètre, même hors fenêtre. Un domaine sans
rating peut garder un historique réel ; le courant reste NULL.

Chaque snapshot expose ID, date, rating, sourceType, estimateStatus et modelVersion.
`sourceType` vaut diagnostic ou mission selon la FK présente. La base permet
les deux FK NULL, notamment après suppression de la source : V1 utilise alors
`unknown`, sans inventer une Mission ou un Diagnostic. Ce cas ne sert pas de
Diagnostic initial. Les IDs sont techniques et ne doivent pas être affichés.

`getRatingEvolution` est pur, ne modifie pas son tableau et trie une copie :

- currentRating vient du courant, jamais d’un fallback historique ;
- previousRating est le snapshot précédant le dernier snapshot ;
- deltaFromPrevious = courant − précédent, en unités KR ;
- deltaFromInitialDiagnostic = courant − Diagnostic initial, en unités KR.

Il faut que le dernier snapshot corresponde au rating courant. Sinon les deltas
sont NULL. Le delta précédent exige au moins deux snapshots. Le delta Diagnostic
exige un Diagnostic identifié et un snapshot ultérieur distinct ; après Diagnostic
seul il reste NULL. Les calculs gardent deux décimales et acceptent baisse, zéro et
hausse : 500 → 520 donne **+20 KR**, jamais un pourcentage de culture. Les versions
d’algorithme sont conservées ; comparer des versions différentes ne garantit pas
une échelle recalibrée comparable et doit être contextualisé par les futures vues.

## États produit et DA

| estimateStatus | productStatus |
| --- | --- |
| initial_estimate | Estimation initiale |
| established | Niveau établi |
| NULL | Pas encore estimé |

Aucun Mastery brut ni Confidence brut dans le contrat. `evidenceCount` est destiné
à contextualiser la fiabilité dans le code, pas à promettre une certitude.
`KNOWLEDGE_STATE_LABELS` centralise Maîtrisé, Fragile, En apprentissage et À revoir.
À revoir est un signal transversal, pas un quatrième état qui remplacerait Mastery.

Les domainId/slug donnent une identité stable pour des tokens futurs. Aucune
palette hex, couleur calculée, layout ou composant visuel imposé. Les futurs
consommateurs pourront appliquer PLAYFUL CULTURE : teinte par domaine, intensité
par état lisible, violet de marque/actions, et KR visuellement prioritaire sur XP.
La connaissance métier restera indépendante des tokens Figma de Mathis.

## Consommateurs et suites 21B

Home et Profil peuvent consommer KR/statut/deltas, niveau, streak et compteurs
sans dupliquer les requêtes. Leur branchement est volontairement reporté : Home
reste strictement inchangée dans 21A. Mon cerveau dispose de l’identité et des
compteurs de chaque domaine ; le modèle ne contient pas encore les Nodes individuels
ou une géométrie de cerveau et ne dessine pas la feature.

21B devra définir les composants mobiles et tokens, le traitement visuel des
estimations initiales, les courbes KR sans interpolation trompeuse, le contexte du
streak et les besoins de détail Mon cerveau. Au-delà de la fenêtre historique,
un contrat de pagination serveur devra être ajouté si une vue demande tout
l’historique ; `hasMore` est déjà présent. Aucune API créée par anticipation.

## Validation reproductible

```sh
npm run test:player-progression
npm run test:session-engine
npm run build
npx eslint lib/progression/player-progression-model-v1.ts lib/progression/player-progression-v1.ts scripts/test-player-progression-v1.mts
git diff --check
```

La suite 21A teste le vrai assemblage et service, avec identité et transport mémoire,
sans réseau ni Supabase distant. Elle vérifie aussi la stabilité de l’exemple JSON.
Pour régénérer cet exemple intentionnellement :
`node scripts/test-player-progression-v1.mts --write-example`.

La fixture SQL séparée s’exécute dans une base PostgreSQL **vide et jetable**, avec
le dépôt monté à `/workspace`. Elle applique les migrations sources pertinentes,
la nouvelle migration et vérifie réellement somme XP, permissions service_role,
isolation, distributions, échéance exacte, baseline Diagnostic et borne/ordre de
1 100 snapshots de domaine. Aucun accès distant :

```sh
docker run --detach --rm --name cpg-progression-21a -e POSTGRES_HOST_AUTH_METHOD=trust -v "$PWD:/workspace:ro" postgres:17
docker exec cpg-progression-21a psql -U postgres -v ON_ERROR_STOP=1 -f /workspace/scripts/test-player-progression-v1.sql
docker stop cpg-progression-21a
```

Attendre que PostgreSQL soit prêt avant psql. Ne pas exécuter cette fixture dans
une base existante. Elle ne teste pas les verrous XP, qui restent couverts par les
fixtures Step 20 inchangées.

Résultat local 21A : suite mémoire et fixture PostgreSQL 17 réussies, dix suites
Session Engine réussies, build Turbopack réussi (compilation, TypeScript et 31 pages),
lint ciblé, TypeScript final et `git diff --check` réussis. EXPLAIN confirme un
Index Scan sur `user_rating_history_progression_idx` avec les trois clés de filtre,
sans tri supplémentaire pour la fenêtre de domaine. Le conteneur jetable a été
arrêté et supprimé. Aucun commit ni migration distante.

## Home V1 — Step 21B

`app/protected/page.tsx` conserve les guards auth, onboarding et Diagnostic, puis
appelle `getPlayerProgressionV1()`. Les anciennes lectures directes XP, streak,
ratings et états ont été supprimées. `components/home/home-overview.tsx` compose
l’ordre mobile : header, Session du jour (unique action dominante), Knowledge
Rating, sept domaines actifs, attention, niveau/XP et streak. Les domaines restent
visibles sans KR global. Aucun lien de détail domaine ou Mon cerveau n’est ajouté.

`home-presentation-v1.ts` est un helper pur de présentation. Il conserve les faits
et deltas 21A, mais masque les deltas si le dernier snapshot n’est pas aligné avec
le rating courant, ou si les versions de modèles comparées diffèrent. Le précédent
et le Diagnostic sont filtrés séparément ; Home affiche seulement le delta depuis
la dernière estimation comparable, en unités KR. Les statuts viennent du read model.

À revoir et Fragile sont prioritaires. En apprentissage et Maîtrisé sont discrets.
Aucune addition des compteurs transversaux ; une connaissance maîtrisée peut aussi
être à revoir. Le streak affiché est celui persisté, contextualisé par sa dernière
activité, sans changement du calcul de régularité.

DA V0 : Plus Jakarta Sans via next/font/google, metadata Culture Point G, HTML
français, thème clair ivoire et sombre bleu nuit. `app/globals.css` centralise la
marque validée #7C3AED, les surfaces et les sept teintes sémantiques de domaine.
**Les hex des domaines, les surfaces et les paliers d’intensité sont provisoires :
ils seront remplacés par les valeurs Figma finales de Mathis.** La teinte dépend
du slug produit ; l’intensité décorative dépend des états persistés : aucun état
vu, connaissances en développement, ou au moins la moitié des connaissances vues
maîtrisées. Ce seuil visuel V0 ne mesure pas la couverture du catalogue ni un
pourcentage de culture ; noms, KR et statuts restent lisibles indépendamment de
la couleur. Aucun Mastery/Confidence brut affiché, aucun moteur modifié.

Le layout protégé retire la navigation/footer starter (Deploy, email et promotion
Supabase) et garde thème et déconnexion discrets. Les autres routes starter hors
Home ne font pas partie de ce lot. Le launcher Express reçoit une variante Home ;
POST, reprise, lifecycle et `window.location.replace` restent inchangés.

Vérification 21B :

```sh
npm run test:player-progression
npm run test:home
npm run test:session-engine
npm run build
npx eslint app/protected/page.tsx app/protected/layout.tsx app/layout.tsx components/home components/express-session-launcher.tsx components/logout-button.tsx components/theme-switcher.tsx components/ui/button.tsx lib/progression/home-presentation-v1.ts scripts/test-home-v1.mts
git diff --check
```

Les tests Home utilisent le rendu HTML réel et des assertions ciblées, sans
snapshots UI ni nouvelle dépendance : KR absent/initial/établi, versions KR
incompatibles, révisions 0/>0, domaine sans rating, sept domaines ordonnés et une
seule action principale. Ils ne remplacent pas une vérification visuelle navigateur.
À valider humainement : 390 px et 1440 px en clair/sombre, absence d’overflow,
lisibilité des longs noms, hiérarchie du CTA, focus/clavier, et reprise Express
avec Retour/Suivant/rafraîchissement selon le protocole Step 20.

Résultat local 21B : Player Progression, Home (y compris les guards serveur) et les
dix suites Session Engine passent, ainsi que le lint ciblé et `git diff --check`.
`npm run build` Turbopack réussit : compilation, TypeScript et génération des
31 pages. Contrastes calculés : minimum des textes/domaines 5,22:1 en clair et
6,07:1 en sombre ; blanc sur CTA violet 5,70:1. La fonction `startSession` du
launcher est inchangée octet pour octet. Aucun navigateur disponible pour certifier
le rendu/overflow ou le bfcache : la revue visuelle ci-dessus reste nécessaire.
Aucun commit ni changement de migration.

## Historique KR — Step 21C

`/protected/progression` est accessible par le lien secondaire « Voir ma
progression » dans la carte KR de Home. Session Express conserve son unique
action dominante. La page utilise exclusivement `getPlayerProgressionV1()` pour
les données de progression. `require-player-entry-v1.ts` partage les guards
serveur de Home et de cette page : auth → onboarding → Diagnostic terminé.
Les erreurs de lecture remontent ; elles ne deviennent pas un état vide.

`rating-history-presentation-v1.ts` est un helper pur de présentation :

- Trie une copie des snapshots par date puis ID, comme le read model.
- Exige un rating courant non NULL égal au **dernier** snapshot. Il ne recherche
  jamais un ancien snapshot de même valeur et n’invente pas de point courant.
- Sélectionne uniquement le segment final **contigu** de la même `modelVersion`.
  Même si une ancienne version revient, les segments séparés ne sont pas reliés.
- Calcule le delta depuis le précédent uniquement dans ce segment, à deux
  décimales. Zéro est « Stable » ; hausse et baisse sont du texte neutre.
- Signale les changements de calcul visibles dans la fenêtre ou via le Diagnostic
  initial conservé hors fenêtre. Aucune comparaison entre modèles différents.
- Ne change ni les faits, ni les helpers/deltas 21A/21B, ni les moteurs.

Le contrat `modelVersion: "v1"` du read model est distinct des versions du moteur
de rating portées par les snapshots. Le courant ne contient pas de version de
calcul : l’alignement vérifiable dans le contrat V1 reste l’égalité du rating avec
le dernier snapshot. La fenêtre de 100 estimations suffit ; `hasMore` produit une
note d’historique récent/partiel, sans pagination ni nouvelle requête.

Le SVG est un composant de présentation et reçoit seulement dates et ratings
sélectionnés. Chaque point est réel ; la liaison est droite, sans lissage.
L’échelle reste fixe de 0 à 1 000 KR pour ne pas amplifier les petits ajustements.
L’axe horizontal représente les estimations successives espacées régulièrement,
explicitement indiqué ; il ne prétend pas représenter le temps écoulé.
Un snapshot produit un point seul ; aucun rating, aucun historique ou un courant
désaligné produisent un état expliqué sans courbe. Le rating courant reste visible.
Titre/description SVG, résumé textuel, valeurs clés et liste dépliable de toutes
les estimations affichées rendent l’information accessible hors du graphique.

Les sept domaines conservent l’ordre produit fourni par le read model. Chaque
carte présente nom, KR/statut et variation comparable ou « Pas assez de recul ».
Les cartes ne sont pas des liens. Les teintes et intensités réutilisent exactement
les tokens Home 21B ; aucun vert/rouge de jugement, classement ou nouveau token.
XP, streak, Mon cerveau et détails thème/sujet restent hors de cette page.

Validation locale :

```sh
npm run test:player-progression
npm run test:home
npm run test:rating-history
npm run test:session-engine
npm run build
npx eslint app/protected/page.tsx app/protected/progression/page.tsx components/home/knowledge-rating-card.tsx components/progression lib/progression/rating-history-presentation-v1.ts lib/progression/require-player-entry-v1.ts scripts/test-home-v1.mts scripts/test-rating-history-v1.mts
git diff --check
```

La suite historique vérifie les cas absents/uniques/multiples, l’alignement du
courant, la contiguïté avec retour de version, les deltas positifs/négatifs/nuls,
les dates identiques, le Diagnostic ancien hors fenêtre, les 100 points réels,
les notes nécessaires seulement, sept domaines ordonnés et sans rating, les
guards réels de la route et l’absence d’IDs techniques dans le HTML rendu.
Le rendu HTML ne certifie pas la mise en page dans un navigateur.

Revue humaine attendue à **390 px dark, 390 px light, 1440 px dark et 1440 px
light** : compréhension immédiate de l’évolution, absence d’effet trading,
lisibilité de la courbe (y compris petits ajustements et 100 points), densité des
sept domaines, hiérarchie KR > détails, note de changement de calcul comprise,
absence d’overflow et focus/clavier sur les liens et la liste dépliable.
Aucune migration, dépendance chart ou commit.

## Ma connaissance / révisions — Step 21D

`/protected/knowledge` est accessible depuis « Ce qui mérite ton attention » de
Home. Les guards auth → onboarding → Diagnostic précèdent la lecture serveur.
Le filtre est un paramètre URL (`review`, `fragile`, `learning`, `mastered`, `all`) ;
une valeur absente/invalide sélectionne Tous. Les liens sont utilisables au clavier,
le filtre actif a `aria-current="page"`. Aucun moteur de recherche ajouté.

`getPlayerKnowledgeV1()` authentifie le joueur, appelle une seule RPC et contrôle
l’identité du résultat. React `cache` réutilise une lecture identique dans une
requête serveur, sans cache persistant entre joueurs. Les erreurs remontent.
`player-knowledge-model-v1.ts` assemble explicitement les champs permis :

- Node interne, slug, titre, domaine actif/inactif, thème et chapitre ;
- état persisté traduit en Maîtrisé, Fragile ou En apprentissage ;
- `reviewDue`, dates `lastSeenAt` et `nextReviewAt` ;
- disponibilité et Mission/session internes pour la navigation uniquement.

À revoir est transversal et ne remplace jamais l’état. Son prédicat reste
`nextReviewAt <= asOf` ; NULL/futur ne sont pas dus. Les dates affichées sont
calendaires en UTC, comme l’historique KR, sans promesse d’heure personnalisée.
La page affiche le résumé réel, le domaine/thème, l’état textuel, la dernière
activité et la prochaine révision future. Aucun Mastery/Confidence brut, UUID ou
compteur de tentatives approximatif n’est affiché.

Le tri suit : à revoir maintenant → fragile → en apprentissage → maîtrisé.
Dans chaque groupe : ordre domaine/thème/chapitre, puis slugs et ID interne pour
départager ; aucun classement meilleur/pire. Les filtres conservent cet ordre.
Le modèle charge uniquement les Nodes ayant un état du joueur, sans transférer
le catalogue inédit. Depuis la correction de frontière produit, seuls les Nodes
Git approved, validés, dans un domaine actif et avec une Mission Factory jouable
sont exposés. Les autres états restent historiques internes, sans carte produit.

### Entraînement ciblé

« S’entraîner » apparaît uniquement pour une Mission canonique validée : même
slug et chapitre que le Node validé, domaine actif, découverte et trois rôles
interactifs avec des interactions validées appartenant au même Node. La lecture
est volontairement conservatrice sur la forme produite par la Factory.
Une Mission canonique absente/invalide est une erreur de contenu : l’audit échoue
et la connaissance n’est pas exposée. « Entraînement indisponible pour le moment »
reste uniquement un fallback défensif si un renderer reçoit un modèle incohérent.

Le lien utilise les quatre slugs domaine/thème/chapitre/Node, sans UUID dans le
HTML de cette page. `/protected/knowledge/train/[...nodePath]` revalide les guards
et la présence de cette connaissance dans la lecture du joueur. C’est uniquement
une passerelle de navigation, sans création de run ni écriture :

- Mission isolée → route existante `/missions/[missionId]` ; son runner utilise
  les APIs existantes start/answers/complete, puis « Terminer » revient à Home.
- Mission présente dans un slot pending/in_progress d’une Session Express active
  du joueur → `/express/continue?sessionId=…`, qui reprend le prochain slot permis.
  La page explique cette reprise : un entraînement ne saute pas les slots antérieurs.

Les IDs de transport restent internes jusqu’à la redirection vers les routes
historiques ; leur présence dans ces URLs/API existantes n’est pas un affichage
produit. Aucun XP/KR/état n’est écrit directement par la nouvelle interface.
L’économie 15 XP, le cooldown de 24 h, le streak et l’apprentissage demeurent
ceux du lifecycle gelé. Un entraînement peut apprendre sans gagner d’XP.
La disponibilité est un snapshot ; les routes Mission restent autoritaires si
le contenu ou la session change après la lecture.

### Migration 21D

`20261001130000_player_knowledge_read_v1.sql` ajoute seulement
`get_player_knowledge_facts_v1(uuid,timestamptz)` : SQL `STABLE`, `SECURITY INVOKER`,
search path vide, tables qualifiées, EXECUTE réservé à `service_role` et révoqué
à PUBLIC/anon/authenticated. Aucune table dérivée, index superflu, écriture ni
modification de la RPC 21A. Cette lecture détaillée est nécessaire car 21A ne
transfère que des agrégats. La sélection ne contient aucun Mastery/Confidence.
La disponibilité canonique ne change ni le catalogue ni les poids du planner.

## Mon cerveau foundation — Step 21E

`/protected/brain` : titre « 🧠 Mon cerveau », sous-titre « Ton niveau de culture
générale en un coup d’œil. ». Une lecture 21A fournit les ratings et domaines
actifs ; une lecture 21D au même `asOf` fournit le catalogue produit rencontré : nom, teinte sémantique, KR/statut, vues, maîtrisées, fragiles, en
apprentissage et à revoir. Un domaine sans rating affiche « — KR / Pas encore
estimé » ; sans état vu, il affiche zéro et « Aucune connaissance vue ».

`presentBrainDomains()` produit `BrainDomainPresentationV1` : slug, nom, lien,
rating présenté, compteurs, token couleur, intensité et libellé textuel. Aucun ID,
géométrie, métrique brute ou pourcentage ajouté. Les paliers décoratifs reprennent
21B : aucune connaissance vue, connaissances en développement, connaissances
consolidées (au moins la moitié des Nodes vus maîtrisés). Ce palier est calculé
sur les états produit et reste explicité par un texte ; il ne mesure pas une
couverture du domaine. La couleur n’est jamais l’unique information.

`/protected/brain/[domainSlug]` vérifie un domaine réellement actif, affiche KR et
résumé, puis les thèmes rencontrés, ordonnés selon la taxonomie. Chaque thème
présente uniquement les compteurs d’états réels des Nodes vus, sans faux « % de
maîtrise ». Les thèmes sans connaissance vue ne sont pas chargés par anticipation.
Un domaine inconnu/inactif retourne 404 avant la lecture détaillée des Nodes.
Le détail utilise une lecture 21A et une lecture 21D ; le `asOf` 21A est transmis
à 21D pour une frontière temporelle de révision identique. Chaque RPC a son
snapshot SQL : une activité concurrente peut faire évoluer les états entre les
deux lectures. Elles ne constituent pas une transaction globale et le modèle
n’invente pas une synchronisation atomique avec les écritures du moteur.

**VISUAL PLACEHOLDER UNTIL FIGMA BRAIN ASSET.**

`BrainDomainModules` est le renderer remplaçable : cartes abstraites aujourd’hui,
sept zones Figma plus tard, avec le même contrat. Aucune anatomie ni coordonnées
de zones finales, aucun PNG. Les tokens CSS des domaines 21B et leurs intensités
restent provisoires en attendant Mathis. La requête serveur et les règles métier
ne dépendent pas du futur asset. Aucune migration spécifique 21E.

## Hardening et navigation finale — Step 21F

Home garde l’ordre : Session du jour → KR → domaines → attention → XP/streak.
« Jouer » reste son seul bouton/action dominante. Trois liens secondaires intégrés
aux sections conduisent à Progression, Ma connaissance et Mon cerveau.

| Parcours | Question produit | Retour |
| --- | --- | --- |
| Home | Que dois-je faire maintenant ? | — |
| Home → Progression | Comment mon niveau évolue-t-il ? | Accueil |
| Home → Ma connaissance → filtre → entraînement disponible | Qu’est-ce que je sais / dois revoir ? | Accueil ; fin de Mission isolée vers Home |
| Home → Mon cerveau → domaine | Dans quels domaines se situe ma connaissance ? | Mon cerveau et Accueil |

KR reste une estimation de niveau réel, XP une mesure d’activité/progression de
compte, streak une mesure de régularité. Mastery/Confidence demeurent internes.
Les historiques 21C gardent leurs segments comparables de même modelVersion.
Les nouveaux modules sont des composants serveur : aucune lecture navigateur
autoritaire ni nouveau client de données. Les liens ont des cibles tactiles de
44 px et un focus visible ; le contrôle dépliable de l’historique a aussi été
agrandi. Les SVG KR conservent leur nom/description accessibles et leur liste.
L’audit Step 21 ne trouve ni logs debug, TODO temporaires, UI starter ou IDs
affichés. Les `console.error` utiles et le Session Engine restent inchangés.

### Validation finale reproductible

```sh
npm run test:player-progression-v1
npm run test:session-engine
npm run build
npx eslint app/protected components/home components/progression components/knowledge components/brain lib/progression scripts/test-home-v1.mts scripts/test-knowledge-v1.mts scripts/test-brain-v1.mts scripts/test-progression-hardening-v1.mts scripts/player-progression-test-runtime.mts scripts/test-player-progression-all-v1.mjs scripts/check-progression-browser-v1.mjs
npx tsc --noEmit
git diff --check
```

La commande finale lance sept processus isolés : couverture canonique, 21A,
21B, 21C, 21D, 21E, 21F.
Elle fonctionne sans Docker, réseau, secrets ou Supabase distant. 21D couvre
vide/états/échéance exacte/futur/filtres/tri/taxonomie/HTML sûr/disponibilité,
auth/isolation/erreurs et les vraies routes serveur de navigation. 21E couvre
sept domaines sans rating/états, compteurs thèmes, tokens, contrat remplaçable,
longs noms, absence de pourcentage et guards. 21F audite les destinations rendues,
la hiérarchie Home, les titres et le nettoyage.

La fixture PostgreSQL reste **séparée**, exclusivement sur une base vide jetable :

```sh
docker run --detach --rm --name cpg-step21-final -e POSTGRES_HOST_AUTH_METHOD=trust -v "$PWD:/workspace:ro" postgres:17
# Attendre que PostgreSQL soit prêt.
docker exec cpg-step21-final psql -U postgres -v ON_ERROR_STOP=1 -f /workspace/scripts/test-player-knowledge-v1.sql
docker stop cpg-step21-final
```

Elle inclut les scénarios SQL 21A et vérifie réellement les jointures, permissions,
isolation, contrat canonique, session active, interaction dévalidée/mauvais Node,
domaine inactif et suppression physique. Exécutée avec succès sur PostgreSQL 17
local ; conteneur arrêté/supprimé. Aucune migration distante appliquée.

Un contrôle navigateur optionnel consomme les rendus des vrais composants et le
CSS/font de production, sans ajouter Playwright aux dépendances du projet :

```sh
node scripts/test-progression-hardening-v1.mts --write-preview
PLAYWRIGHT_BROWSERS_PATH=<installed-browser-cache> node scripts/check-progression-browser-v1.mjs <installed-playwright-module-path>
```

Les artefacts sont écrits dans `/tmp/cpg-step21-preview`, jamais dans une route
debug de production. Les parcours utilisent des pages de fixture rendues, pas une
connexion Supabase : ils vérifient les liens, filtres, mise en page et accessibilité,
sans prétendre valider un entraînement authentifié réel ni la restauration bfcache.

Résultat final local 21D–21F : les six suites Player Progression et les dix suites
Session Engine passent. Lint ciblé, TypeScript et `git diff --check` réussis.
`npm run build` Turbopack réussit : compilation, vérification TypeScript et
génération des 36 pages. Session Engine, Mastery/Confidence, KR, XP et spaced
repetition inchangés ; aucune dépendance ajoutée et aucun commit.

Chromium a vérifié les 16 vues/filtres de fixture en **390 px light, 390 px dark,
1440 px light et 1440 px dark** : aucune largeur excédant le viewport, aucun
overflow de contenu, longs noms lisibles, hiérarchie des titres, labels SVG
résolus, premier contrôle clavier avec focus visible, liens/boutons/summary de
44 px minimum. Parcours Home → Progression → Home, Home → connaissance → filtre
→ Home et Home → cerveau → domaine → cerveau → Home réussis. Le lien entraînement
est présent dans le filtre dû ; ses redirections serveur sont testées par 21D,
sans exécuter un run dans ces previews. Contraste texte minimal calculé :
**5,25:1 en clair, 5,70:1 en sombre**. Captures inspectées dans
`/tmp/cpg-step21-preview`. Les previews rendent le contenu Step 21 ; elles ne
certifient pas l’hydratation du menu de thème/déconnexion du layout partagé.

Validation humaine restante : acceptation du ressenti produit/DA provisoire,
compréhension des états et de l’intensité, entraînement authentifié (Mission
isolée et reprise de Session active), Retour/Suivant/rafraîchissement/bfcache,
menu thème/déconnexion et lecture assistée. Mathis doit encore fournir l’asset
cerveau, les sept géométries et les tokens finaux. Ces limites ne sont pas
présentées comme des fonctionnalités livrées. La migration devra être appliquée
par le processus habituel avant l’utilisation des nouvelles routes à distance.

## Correction de frontière produit avant gel Step 21

**KR = preuves pédagogiques globales existantes. Ma connaissance / Mon cerveau
= catalogue produit canonique exposable.** Les compteurs de l’accueil sont aussi
projetés sur ce catalogue. La RPC 21A et les moteurs Step 20 sont inchangés.

La nouvelle migration `20261001140000_trainable_player_knowledge_v1.sql` remplace
la signature 21D par `(uuid, jsonb, timestamptz)`. Le serveur authentifié transmet
`p_catalog`, une projection Git versionnée des JSON approved (slug, découverte,
ordre des trois interactions). Aucun slug n’est codé en dur dans le SQL, aucune
table dérivée créée. L’ancienne signature est supprimée ; coordonner l’application
de cette migration avec le déploiement serveur. La migration 130000 reste intacte.

La RPC retourne uniquement des états propres de Nodes approved, validated, dans
un domaine actif, possédant une Mission canonique validated, quatre étapes aux
positions/rôles Factory, et trois interactions distinctes validées, du même Node,
avec les slugs et l’ordre éditoriaux attendus. La découverte doit correspondre au
contenu approved. Aucun legacy n’est projeté en remplaçant un état canonique.
Le doublon Bastille est documenté dans `content/legacy-knowledge-aliases-v1.json` ;
sans état canonique propre, son historique reste interne. Aucune fusion, aucun
recalcul KR, aucune mutation d’attempt, rating, Mastery, Confidence ou état.

`npm run audit:trainable-knowledge` compare les approved Git, leur catalogue
versionné et la fixture DB de contenu datée. Ce mode est local, sans secrets,
réseau ni écriture DB. `--fixture chemin` permet des fixtures alternatives ;
`--remote` contrôle les tables Supabase courantes par SELECT paginés seulement.
`--write-catalog` régénère explicitement uniquement le catalogue Git local.
L’audit échoue sur toute couverture cassée, Mission mixte, ordre incorrect,
interaction répétée ou dérive de provenance. Factory et audit partagent leurs
rôles, construction des étapes et validation dans
`scripts/content/mission-factory-v1.mjs`.

Le [rapport de lecture réelle](../reports/trainable-knowledge-v1-audit.md)
détaille les 34 états antérieurs reconstitués par date de création et les 35
constatés à l’audit. Les 50 approved sont valides ; la nouvelle RPC, exécutée
localement sur la relecture distante, expose 17 connaissances, toutes
entraînables, avec zéro exception. Aucune migration n’a été appliquée à distance.
