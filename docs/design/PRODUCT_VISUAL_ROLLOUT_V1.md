# Product Visual Rollout V1 — STEP 26C/D/E

## Inspection et architecture frozen
Working tree repris sans reset, stash ou changement de branche. 26A et 26B sont la base 0a4986a. Mission n'a pas de domaine dans son payload ; violet uniquement. Brain dispose de sept domaines/KR/états et de thèmes rencontrés. Knowledge dispose des slugs ; les écrans Diagnostic/Result/Onboarding disposent des noms uniquement. Le mapping DomainNameIconV1 utilise exclusivement les sept noms du catalogue existant ; inconnu → neutre, sans fetch.

KR est une estimation historique présentée par les helpers existants ; XP/niveau/streak viennent des réponses serveur ; LP/rangs/paliers/zones restent dans le read model League. Les guards, la bottom navigation, les endpoints et les actions restent identiques. Aucun modèle, moteur, migration ou calcul de récompense créé ou modifié.

## Refactoring des gates historiques
Les tests 26A/26B utilisaient git diff HEAD et les fichiers non suivis pour imposer que tout le working tree appartienne à leur ancien checkpoint. Cette hypothèse est fausse pour un batch C/D/E. Le contrôle de scope global est retiré des deux tests ; aucune assertion métier ou visuelle frozen n'est supprimée.
Foundation inspecte explicitement layout, Button/Card/Input, DomainIcon et preview : palettes, HSL, contrastes, rayons, motion, reduced-motion, police, cibles, preview production 404, sept domaines et safety. Home conserve mapping, états session, CTA unique, KR/XP/streak, liens, ordre, classes responsive/densité/nav, absence de transport client et de données brutes, action startSession byte-identique. Ses contrôles supplémentaires de fichiers Home frozen et préfixe CSS frozen restent présents.
Le gate test-product-design-v1 possède maintenant une allowlist exacte des surfaces C/D/E, tests, documentation, globals.css et package.json. Tout moteur/lib, SQL/migration, routing Auth ou fichier hors scope est refusé. Il compare les actions Mission/Diagnostic/Onboarding/Auth byte-identiquement et le bloc de calcul/requêtes Result ; package.json ne peut ajouter que les trois scripts de test. Navigation, routes et layout sont inchangés.

## Présentation E
- Diagnostic : en-tête compact, progression fine accessible, tuiles neutres et sélection violette aria-pressed, Input Foundation, feedback Check/X avec explication serveur. Interactions et CTA Valider/Continuer conservés.
- Result : titre 28 px, KR 36 px, sept icônes/couleurs, points fort/progression Lucide, CTA Commencer à progresser. Calculs, ratings et barres KR existantes inchangés.
- Knowledge : header/summary compacts, chips actives, grille dès md, titre et icône domaine, taxonomie, état/révision/date et training existants. Aucun pourcentage.
- Progression : KR compact, cartes domaines tokenisées et graphiques/historique/comparaisons conservés.
- League : Trophy, espacement compact, LP/rang/palier et ligne Toi existants. Économie et zones intactes ; aucune motion de casino.
- Auth/Username : cartes 16 px, titres compacts, inputs/CTA Foundation, labels et erreurs live. Wording, flag Google et routing conservés.
- Onboarding : compteur 1/2, sélection violette avec aria-pressed, icônes domaine par nom connu, numéro de préférence et disabled explicite. API et limites inchangées.
- États : loading existant, empty Knowledge/Brain/League, erreurs forms/Diagnostic et error/not-found habillés. Aucun nouvel état métier.

## Responsive et accessibilité
Mobile principal 390 px ; validation locale prévue à 320/375/390/400/768/1024/1440 en Light/Dark. Conteneurs 800–1200 px, cartes 12–16 px, corps 14–15 px, metadata 12 px, cibles 44 px. Texte complet et wrapping, focus visible et labels ; couleur accompagnée de texte/icône/aria-pressed. La réserve de bottom navigation 26B est conservée.
CSS unique dans globals.css, section opt-in STEP 26C-D ; tokens frozen non dupliqués, layout byte-identique. Les styles ajoutés ne ciblent pas globalement Home.
Motion : contrôles 140 ms, barres/Brain 220 ms, XP 600 ms maximum, reduced-motion global. Aucun confetti, pulse ou animation permanente. Auto-next Mission 900 ms frozen : aucune durée métier modifiée.

## Validation et limites
Gates C et D avant E. Suites locales isolées/mockées ; PostgreSQL jetable local pour les suites League/Auth, sans URL distante. test-product-design-v1 peut écrire des previews dans /tmp avec --write-preview ; les données de démonstration restent dans le harness, jamais dans les composants produit.
Review humaine du batch après validation. Les previews statiques contrôlent la mise en page, pas les sessions réelles. Différés : asset Mathis, domaine Mission absent, potentiel/couverture non calculés et identité Exploria non activée.

## Routes de review humaine
/missions/<missionId> : V1/V2, trois panneaux, trois interactions, correct/incorrect, explication, completion, reprise/erreur ; en session, continuation existante immédiate.
/protected/brain et /protected/brain/history : sept domaines, KR absent/estimé, unseen/developing/consolidated, thèmes/vide.
/diagnostic et /diagnostic/result : types de réponse, feedback, estimation, sept domaines, point fort/progression.
/protected/knowledge?filter=all|review|fragile|learning|mastered : liste/vide, review et training.
/protected/progression : sans historique, un point, plusieurs, changement de modèle.
/protected/league : sans participation, Toi, groupes petits/actifs et zones.
/auth/login, /auth/sign-up, /auth/forgot-password, /auth/username : saisie, attente, erreurs et confirmations.
/onboarding : étapes 1/2, 0–3 préférences, limite et attente.
Page inconnue / error boundary : titre, retour, retry et focus.
