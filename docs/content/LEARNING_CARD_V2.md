# Step 24C — Mission Factory V2

La Factory sélectionne les Nodes approved et produit toujours quatre étapes :
discovery sans interaction, comprehension, reactivation, challenge. Trois
interactions distinctes dans l'ordre éditorial ; estimations 60/180 s conservées.
Le module `scripts/content/mission-factory-v1.mjs` garde son chemin historique
pour partager un contrat unique entre sync, tests et audit de couverture.

`buildLearningCardPayload` choisit V2 pour schema_version 2.0, sinon V1.
V2 conserve l'allowlist V1 (kind, title, coreIdea, explanation, context,
whyItMatters, body, memoryHook facultatif) et ajoute uniquement :

- `kind: learning_card_v2` ;
- `keyPoints`, copie indépendante des 3–4 key_points ;
- `misconception` facultative, projection exacte de claim et correction.

Ni connections, ni sources, schema_version, review, interactions, solutions ou
données joueur ne sont exposés. Les points et la misconception sont validés avant
construction. Aucun champ n'est généré ; aucune mutation des Nodes.

DiscoveryCard reconnaît V2 puis V1, puis le legacy body/title/eyebrow. Les textes
sont échappés par React. Mobile conserve trois panneaux :
1. idée essentielle + points clés ;
2. explication ;
3. contexte + importance + misconception facultative sous « À ne pas confondre »
   + mémo.
Desktop montre la fiche entière dans l'ordre : À retenir, Points clés, Comprendre,
Contexte, Pourquoi c'est important, À ne pas confondre, Mémo. Focus, boutons
Retour et continuation de Mission restent ceux de V1. Une misconception absente
n'a aucune section.

L'audit `factoryMissionErrors` contrôle les clés et valeurs exactes (y compris
les tableaux et l'objet misconception), les liens, rôles, positions et payloads
vides des étapes d'interaction. Il accepte aussi les Discovery V1 et legacy déjà
persistées. Un V2 invalide devient une erreur d'audit, pas une exception.
`auditCoverage` partage ces règles ; le sync futur utilise le même constructeur.
Aucun sync ni import n'est exécuté dans Step 24C.

Les tests V2 couvrent les 50 Nodes, les injections de clés privées, les champs
manquants, pending, ordre des interactions, échappement, panneaux et fiche desktop.
Les tests V1 préservent les fallbacks et callbacks de navigation.
