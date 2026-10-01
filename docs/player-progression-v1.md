# Player Progression V1 — Step 21A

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
