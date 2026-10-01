# Step 24A — Learning Card V1

Culture Point G n'est pas une application de quiz : « Ce n'est pas un jeu où tu
prouves ce que tu sais. C'est un jeu où tu construis ce que tu sais. » La Knowledge
Node est l'unité pédagogique ; les questions permettent de comprendre, réactiver
et mobiliser ce qui vient d'être enseigné.

La découverte réduite à `core_idea` laissait l'essentiel de l'explication hors de
la Mission. Learning Card V1 présente le contenu éditorial existant avant toute
interaction, sans génération, résumé automatique ni apport de connaissances externes.

## Chaîne de contenu

`content/nodes/**/*.json` → `validate-content.mjs` / `validate-all-content.mjs`
→ import de la Knowledge Node et des sources → interactions publiques et solutions
privées séparées → Mission Factory V1 → `mission_steps.public_payload` (JSONB)
→ `app/missions/[missionId]/page.tsx` → `MissionRunner` → `DiscoveryCard`
→ `LearningCardV1` → joueur.

L'import conserve déjà les cinq champs pédagogiques dans `knowledge_nodes`.
La Factory construit la fiche à partir du JSON éditorial approuvé, et non depuis
une réponse d'IA ou depuis les solutions d'interaction. La page Mission transmet
le payload existant sans fetch supplémentaire. Aucune migration n'est nécessaire.

## Contrat public

```json
{
  "kind": "learning_card_v1",
  "title": "Titre éditorial",
  "coreIdea": "Idée essentielle",
  "explanation": "Explication pédagogique complète",
  "context": "Contexte complet",
  "whyItMatters": "Valeur de cette connaissance",
  "body": "Idée essentielle",
  "memoryHook": "Mémo éditorial utile"
}
```

`kind` identifie explicitement la version du contrat. Tous les champs, sauf
`memoryHook`, sont obligatoires et sont des chaînes non vides.

| Payload | Knowledge Node | Présentation |
| --- | --- | --- |
| `title` | `title` | Titre |
| `coreIdea` | `core_idea` | À retenir |
| `explanation` | `explanation` | Comprendre |
| `context` | `context` | Contexte |
| `whyItMatters` | `why_it_matters` | Pourquoi c'est important |
| `memoryHook` | `memory_hook` | Mémo facultatif |
| `body` | `core_idea` | Alias de compatibilité, non affiché une seconde fois |

Les valeurs sont copiées exactement, sans troncature ni mutation du contenu
source. Un mémo absent, null ou blanc n'est pas transporté ; aucune section vide
n'est affichée. Le validateur canonique exige déjà les champs pédagogiques et
contrôle le mémo fourni. Ses règles n'ont pas été dupliquées ou modifiées.

`body === coreIdea` est conservé car la RPC existante
`get_player_knowledge_facts_v1` vérifie `public_payload->>'body'` pour établir la
disponibilité d'une Mission. Supprimer cet alias casserait ce contrôle lors d'une
future synchronisation. Aucun changement SQL ni de catalogue n'est requis.

Le constructeur pur `buildLearningCardPayloadV1(content)` utilise une liste
explicite de champs publics. **Aucune solution, answer key, `accepted_answers`,
`correct_option_id`, donnée privée, métadonnée de review ou donnée joueur** ne doit
entrer dans ce payload. Les solutions restent dans `interaction_solutions` ;
seul le serveur corrige les tentatives.

## Compatibilité et audit

`DiscoveryCard` reconnaît un contrat V1 complet et rend la fiche. Une ancienne
découverte `{ "body": "..." }` conserve son affichage textuel ; les anciens
`eyebrow` et `title` sont aussi pris en charge. Un objet incomplet ou une version
inconnue utilise le fallback `body` lorsqu'il existe, sans crash.

L'audit Factory accepte le legacy sans `kind`, avec `body === core_idea` et les
seuls champs historiques `body`, `title`, `eyebrow`. Pour une fiche versionnée,
il exige la liste exacte des clés et l'égalité de chaque champ avec la source,
y compris l'alias et le mémo facultatif. Un payload enrichi avec des clés privées,
un champ manquant ou une version inconnue échoue à l'audit.

Cette compatibilité a permis de reviewer l'UI avant resynchronisation. Après
validation du dry-run (50 Missions inchangées, 50 steps Discovery à mettre à jour,
150 steps inchangés, 0 échec), les 50 Discovery ont été synchronisées sur
`culture-point-g-dev`. Aucun changement de Mission, d'interaction ou de structure
n'a été effectué. Cette synchronisation concerne uniquement l'environnement de
développement ; aucune production n'est concernée.

## Flow et présentation

Les quatre positions restent `discovery`, `comprehension`, `reactivation`,
`challenge`. La découverte n'a pas d'interaction ; les trois suivantes gardent
les trois interactions éditoriales distinctes du même Node, dans le même ordre.

Sur mobile (largeur inférieure à `md`), la découverte contient trois panneaux
internes :

1. Titre, À retenir et `coreIdea` ; compteur 1 / 3 ; CTA « Comprendre ».
2. Comprendre et `explanation` ; compteur 2 / 3 ; CTA « Voir le contexte »
   et bouton « Retour ». Le titre complet n'est pas répété.
3. Contexte, Pourquoi c'est important et Mémo facultatif ; compteur 3 / 3 ;
   CTA « Continuer vers la compréhension » et bouton « Retour ». Le titre complet
   n'est pas répété.

Seul le dernier CTA appelle `onContinue` de la Mission. Les autres boutons
modifient uniquement un état UI local, sans navigation de page, fetch ou écriture.
Après une transition, le focus revient sur le heading pédagogique pertinent :
« Comprendre » au panneau 2 et « Contexte » au panneau 3. Les textes restent
intégraux ; la longueur du troisième panneau dépend du contenu éditorial.

À partir de `md`, la fiche complète montre toutes les sections et le CTA final.
Les deux rendus utilisent le même contrat et les mêmes sections ; Tailwind
(`md:hidden` / `hidden md:block`) assure la visibilité, sans `window.innerWidth`.
Il n'y a toujours qu'une seule étape Discovery et quatre `mission_steps`.

La fiche utilise les
Cards et tokens existants, une taille de texte normale, des headings sémantiques,
des sections nommées et du texte qui conserve ses sauts de ligne et wrap même
pour les chaînes longues. Aucune section n'est tronquée ou repliée par défaut.
React échappe toutes les chaînes ; aucun `dangerouslySetInnerHTML` n'est utilisé.
Le composant est client, avec uniquement un état de panneau UI local, sans fetch,
state métier ou accès Supabase.

Le contexte Express, les corrections pédagogiques après erreur, le feedback et
l'auto-next de 900 ms après bonne réponse, le scoring et les récompenses restent
inchangés. Les estimations de durée ne sont pas recalibrées dans Step 24A ; la
lecture plus riche devra être observée pendant l'alpha.

## Validation locale

`npm run test:learning-cards-v1` couvre les 50 sources approuvées, le mapping exact,
la liste publique, l'immutabilité, les quatre étapes, les contrôles négatifs de
l'audit, le rendu statique réel, le mémo absent, l'échappement HTML et le renderer
legacy utilisé par MissionRunner. Elle contrôle également la visibilité des trois
panneaux, les compteurs, les CTA, Retour et les callbacks : seules les actions du
dernier panneau continuent la Mission. Aucun réseau ou secret n'est requis.

L'assertion de payload du test Session Engine de durée est adaptée au nouveau
contrat volontaire. Ses contrôles de rôles, positions, liens, interactions et
durées 60/180 secondes restent inchangés ; aucun autre test frozen n'est modifié.

## Différé

Content Model V2 pourra ajouter `key_points`, `common_misconception` et
`connections`. Step 24A n'ajoute aucun de ces champs, ne retouche pas les 50 Nodes,
ne lance aucune génération de contenu et ne commence ni Mission Factory V2,
ni Editorial Quality Gates V2, ni scale 300–500, ni Alpha Content Hardening.
