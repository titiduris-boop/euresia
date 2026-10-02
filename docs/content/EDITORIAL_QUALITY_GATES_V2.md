# Step 24D — Editorial Quality Gates V2

`npm run audit:content-quality-v2` exécute l'audit sans écrire de fichier et échoue
sur toute ERROR. Les sorties machine sont explicites :
`node scripts/audit-content-quality-v2.mjs --json /tmp/content-quality-v2.json`
et, si nécessaire, `--markdown <path>`. Aucun rapport tracked n'est régénéré à
chaque audit. L'audit pur prend un catalogue en mémoire, ne dépend ni du réseau ni
de la date courante et trie Nodes et findings. Deux exécutions sur le même
catalogue produisent les mêmes octets, même si l'ordre initial des Nodes change.

| Niveau | Critères | Conséquence |
| --- | --- | --- |
| ERROR | Structure V1/V2, catalogue/connexions, 3 interactions, points V2 requis même pending, placeholders, URLs réservées, prompts et options QCM dupliqués | Bloque validation, approval/import via le validateur, et Factory pour approved |
| WARNING | Points >240 caractères, explication >1800 caractères, réponses courtes redondantes selon le moteur (casse, accents, espaces), doublon probable | Review humaine ; aucun changement automatique |
| INFO | Misconception ou mémo absent, rappel de fact-check humain | Information, aucun blocage |

La détection de doublons probables compare les titres ou idées normalisés exacts,
puis, dans un même domaine, une similarité Jaccard des mots de plus de trois
caractères de l'idée essentielle à partir de 0,75. Chaque paire est signalée dans
les deux sens. C'est une heuristique : elle peut manquer des paraphrases ou
signaler deux sujets distincts. Aucune fusion ni suppression automatique.

Le rapport expose couverture par domaine, statuts, comptes par sévérité et
approvedHardErrors. La cible de publication est zéro ERROR sur approved. Les
28 avertissements initiaux concernent les variantes de réponses courtes devenant
identiques après suppression des accents et de la ponctuation. Step 24F classe ces 28 cas : 30 entrées techniquement inutiles retirées de 19 fiches,
sans changer l’ensemble des réponses reconnu par le moteur. Les variantes de ponctuation
encore utiles sur 11 fiches sont conservées et expliquées par INFO
`ACCEPTED_LINGUISTIC_VARIANTS`. La normalisation éditoriale ne sert plus à
déclarer une réponse techniquement redondante. Voir `ALPHA_CONTENT_HARDENING_V1.md`.

Les sources sont contrôlées structurellement, jamais déclarées vérifiées par cet
audit. Les checks automatiques ne prouvent ni exactitude, ni traçabilité d'un fait,
ni bonne qualité d'un distracteur. La review humaine reste obligatoire avant
approval. Aucun pending ne devient approved par l'audit.

`validate-content.mjs` utilise aussi ces ERROR pour le CLI unitaire, y compris la
version temporaire d'approval. La fonction pure validateContent reste le contrat
structurel V1/V2. `validate-all-content.mjs` ajoute les ERROR éditoriales.
La Factory vérifie les hard errors approved avant toute requête DB.

Le test dédié couvre des structures et sources invalides, points manquants et
répétés, misconceptions invalides, cibles inexistantes, mauvaise solution QCM,
options identiques, prompts répétés, placeholders, brouillons incomplets,
WARN/INFO, doublons probables et déterminisme sans mutation du catalogue.
