# Content Model V2 — Step 24B

Une Knowledge Node enseigne une connaissance précise. Le JSON versionné dans
`content/nodes` reste la source de vérité éditoriale. V1 demeure lisible ; V2
utilise `schema_version: "2.0"` et conserve tous les champs V1.

Le modèle conserve `slug`, `title`, `domain`, `theme`, `chapter`,
`knowledge_type`, `difficulty`, `importance`, `core_idea`, `explanation`,
`context`, `why_it_matters`, `memory_hook`, `sources`, `interactions`,
`editorial_review`. Les sept domaines restent ceux de V1. Difficulté et importance
restent des entiers de 1 à 5. Les formats runtime sont QCM, TRUE_FALSE et
SHORT_ANSWER. La Factory exige trois interactions distinctes ordonnées.

Chaque source comporte title, publisher, une URL HTTP/HTTPS et accessed_at.
Une approval exige un reviewer non vide et une date ; une fiche pending conserve
reviewed_by et reviewed_at à null. Aucun script de migration éditoriale n'approuve
une nouvelle fiche. Le mémo reste facultatif, non vide lorsqu'il est fourni.

V2 ajoute :

- `key_points` : 3 à 4 chaînes non vides pour une fiche approved. Les brouillons
  peuvent l'omettre au stade de travail ; toute fiche du batch complet et toute
  publication doivent avoir 3–4 points. Points distincts après normalisation des
  accents, casse, ponctuation et espaces. Une idée autonome, concise par point.
  Aucune répétition exacte du core idea, aucun fait ajouté sans source.
- `common_misconception` facultatif : objet exact `{claim, correction}`. Deux
  chaînes utiles, non vides et distinctes ; aucune copie exacte du core idea.
  Seulement une vraie confusion pédagogique, jamais un champ à remplir par défaut.
- `connections` facultatif : 0–4 slugs existants, sans doublon ni auto-connexion.
  Liens directionnels : aucune symétrisation automatique, aucune cible future.

Les 50 fiches existantes conservent tous leurs champs approuvés, sources,
interactions, corrections et reviews. Les points sont des reformulations locales
du contenu approuvé. Les misconceptions reprennent une distinction déjà enseignée.
Le test compare chaque champ original au commit de référence pour prévenir toute
réécriture silencieuse ; depuis 24F, seule la déduplication exacte des accepted_answers
selon la normalisation du moteur est admise. Les ensembles de réponses reconnues
restent identiques. Les additions restent à reviewer comme diff éditorial.

Exemple Berlin : séparation depuis 1961, ouverture des passages le 9 novembre
1989, réunification officielle le 3 octobre 1990. La misconception distingue
explicitement ouverture et réunification ; aucune Node « guerre froide » ou
« réunification » autonome n'existe actuellement, donc aucun slug futur n'est lié.

Exemple photosynthèse : chloroplastes, absorption lumineuse par la chlorophylle,
origine de l'oxygène libéré dans l'eau. Ces trois points reprennent l'explication
approuvée. La misconception distingue eau et dioxyde de carbone pour l'origine
de l'oxygène. Aucune connexion artificielle n'est ajoutée.

La validation structurelle pure est exportée depuis `validate-content.mjs`.
`catalog-v2.mjs` traite les invariants globaux (slugs, interactions, cibles).
`validate-all-content.mjs` charge le catalogue une fois. Le CLI unitaire contrôle
la fiche dans le catalogue, y compris une version temporaire lors d'une approval.
Les règles V1 restent applicables, aucune migration n'est nécessaire.

## Frontières de données

`content/nodes` → validation structurelle et catalogue → audit qualité → review
humaine → import explicitement autorisé → Factory → Discovery JSONB publique →
Learning Card → Mission → interactions → correction serveur → progression frozen.

La Factory V2 et le rendu Learning Card V2 sont implémentés à la phase C.
Les payloads déjà persistés V1 et legacy restent lisibles sans synchronisation.

L'import existant stocke identité, taxonomie et champs pédagogiques V1 dans
`knowledge_nodes`, les références dans `knowledge_node_sources`, les prompts et
options publics dans `interactions`. Les réponses et corrections complètes sont
stockées séparément dans `interaction_solutions` (privé). La correction est
renvoyée par le serveur après une tentative, pas dans Discovery.

La Factory calcule une Mission de 4 étapes, lie les interactions dans l'ordre
éditorial, produit une allowlist publique dans `mission_steps.public_payload`.
Les Missions et steps sont stockés ; les états de connaissance et récompenses
restent calculés/persistés par les moteurs frozen. Aucun champ V2 ne requiert de
colonne SQL : les points et misconception voyagent dans le JSONB Discovery produit localement ;
connections, schema_version et review restent dans le dépôt éditorial.
Les rapports et plans sont calculés localement, sans table supplémentaire.

Une fiche pending n'est jamais trainable : loader approved, guard de publication
et guard Factory sont conservés. Validation automatique ≠ vérité factuelle ≠
approval humaine. L'IA n'est jamais une source.

### Optional Learning V3 diagram

`diagram` is optional: `{ "type": "concept_map", "nodes": ["Moment du ballon", "Position seule ≠ infraction", "Exceptions"] }`.
It contains 1–4 non-empty, single-line editorial labels, at most 40 characters and six words each; only `type` and `nodes` are accepted. Labels summarize existing content and require editorial review, never automatic truncation or generated summaries. The public builder copies only this validated shape and its labels.
Panel 1 shows title/coreIdea and these short labels. Without a diagram, it shows three numbered visual markers, never the keyPoint sentences. Panel 2 retains complete keyPoints and optional misconception; Panel 3 retains importance/memoryHook. Explanation and context remain complete in Approfondir. Only the football offside source currently has a diagram; its three labels correspond to the existing timing, position/infraction distinction and direct-restart exceptions. No other editorial field changed. Existing persisted V1/V2 payloads remain supported; no database migration or remote synchronization performed. Updating the local source does not update previously persisted Mission payloads.
