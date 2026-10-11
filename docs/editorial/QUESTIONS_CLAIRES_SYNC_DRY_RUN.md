# Questions claires — simulation de synchronisation V1

Verdict : **BLOCKED**. Ce rapport ne vaut pas autorisation de publication.

Branche : feat/questions-claires-v1. Base : 38c1c21cdd0252705da2ae060180fcb69cb578e5. Cible : b823ea059fc726acaed983bb01d6dd6f0ddbc242.

## Volumes et correspondances

Git : 300 connaissances, 900 interactions uniques ; 635 prompts modifiés, 265 conservés ; 50 modifications historiques contrôlées. Aucun autre champ JSON modifié.

Supabase mesuré : non disponible. Deux lectures paginées identiques sont exigées.

Associations certaines : 0/900 ; READY : 0/635 ; changements déjà appliqués : 0 ; inchangés vérifiés : 0/265.

Classes : {"READY":0,"ALREADY_APPLIED":0,"DRIFT":0,"MISSING":0,"DUPLICATE":0,"INCOMPATIBLE":0,"UNVERIFIED":900}. ALREADY_APPLIED comprend les inchangés conformes ; leur nombre est présenté séparément.

Audit antérieur fourni par le demandeur (non remesuré pour les données joueurs) : 320 connaissances physiques, 923 interactions, 900 canoniques, 23 sans slug, 923 solutions ; 538 tentatives, 246 progressions, 50 snapshots de duel, 28 snapshots quotidiens.

## Blocages complets

Read-only request failed: interactions (network or timeout)

Les 900 correspondances restent UNVERIFIED ; aucun UUID ni READY n’est inventé.

## Protections et limites

Seules knowledge_nodes, interactions et interaction_solutions sont lues, par HTTP GET sur le projet fixé, avec lots de 200 et comptes exacts. Ni RPC ni mode de publication. Les solutions ne figurent pas dans les rapports : seule leur empreinte est enregistrée pour les correspondances compatibles. Les 23 interactions sans slug sont exclues ; une quatrième interaction legacy n’invalide pas une fiche canonique.

Aucune lecture ni modification des tentatives, diagnostics, progressions, sessions ou missions jouées. Les prompt_snapshot de daily_challenge_questions_v1 et duel_questions, ainsi que leurs solutions, doivent rester historiques. Le stash est conservé. Deux passes identiques détectent une modification pendant la lecture sans constituer un snapshot transactionnel : les préconditions devront être revérifiées au moment d’une éventuelle écriture autorisée.

## Tests

Contrôles exécutés localement le 2026-10-10 :

| Commande / contrôle | Résultat |
|---|---|
| `node scripts/test-questions-claires-sync-dry-run-v1.mjs` | PASS — 26 tests, données fictives, aucun accès réseau |
| `node scripts/questions-claires-sync-dry-run-v1.mjs --read-only` | BLOCKED — code 1 ; lecture réseau échouée ; manifeste hors ligne conservé |
| Comparaison des deux commits et manifeste historique | PASS — 300 fiches, 900 slugs uniques, 635 changements, 265 inchangés, 50 historiques |
| `node scripts/validate-all-content.mjs` | PASS — 300 fiches, 900 interactions, 0 erreur |
| `node scripts/audit-content-quality-v2.mjs --check` | PASS — 0 erreur, 7 avertissements préexistants |
| `node scripts/test-content-model-v2.mts` | PASS — 50 historiques tracés et sondes de mutation |
| `npm.cmd run lint` | PASS — une variable inutilisée du nouveau simulateur a été corrigée avant relance |
| `node --check` sur les deux nouveaux scripts | PASS |
| `git diff --exit-code HEAD` | PASS — aucun fichier suivi modifié |
| `git diff --check` et contrôle des espaces des quatre fichiers nouveaux | PASS |
| Contrôle des clés locales dans les quatre fichiers nouveaux | PASS — aucune clé serveur incluse |

Les fixtures couvrent les 635 correspondances, les prompts déjà appliqués, divergents, manquants, doublons, types/statuts/solutions incompatibles, options QCM, interactions legacy, les inchangés, l’inventaire canonique supplémentaire, le réseau, la pagination incomplète et les lectures concurrentes. Une erreur de lecture ou une anomalie donne un code de sortie non nul. Aucun échec de lecture n’est converti en succès. Les UUID fictifs des tests ne figurent pas dans le manifeste de synchronisation.

Le résultat Supabase actuel n’est pas établi : 0 association certaine, 0 READY vérifié, 0 changement déjà appliqué vérifié. Aucun nombre de DRIFT ne peut être conclu sans accès à la base ; les 900 entrées sont UNVERIFIED. Les volumes de l’audit fourni restent une référence, pas une mesure réalisée dans cette simulation.

État Git initial : propre, branche et HEAD conformes, parent exact `38c1c21`. État final : quatre fichiers nouveaux non indexés ; aucun changement des contenus ou documents validés, du test éditorial ou des lots 01/02. Stash conservé : `On fix/stability-catalog-300-batched-reads-v1: Tests supplementaires stabilite`. Aucun commit, push, import, build ou déploiement exécuté.

Pour rejouer la simulation : `node scripts/questions-claires-sync-dry-run-v1.mjs --read-only`. Le script régénère les deux rapports ; cette section de résultats locaux doit alors être actualisée selon les validations réellement effectuées. Le mode `--offline` génère un manifeste explicitement non vérifié et retourne également 1. Aucun mode d’écriture n’existe.

## Plan futur — non exécuté

### Préparation GitHub du 2026-10-11

Le demandeur communique le résultat d’un audit indépendant réalisé depuis ChatGPT en lecture seule : 900 interactions associées, 635 READY, 265 inchangées vérifiées, aucune divergence et aucun changement déjà appliqué. Aucune preuve technique de cet audit n’est intégrée aux fichiers locaux : ces résultats ne remplacent donc ni le verdict BLOCKED du dry-run local, ni les 900 entrées UNVERIFIED du manifeste. Aucune synchronisation n’a été effectuée.

Le simulateur autorise désormais les commits d’outillage postérieurs au commit éditorial figé, à condition que celui-ci reste ancêtre de HEAD et que les contenus ainsi que le manifeste historique soient strictement identiques. Les deux commits de comparaison restent inchangés. La PR GitHub peut être préparée indépendamment du blocage réseau de la simulation locale ; toute synchronisation Supabase reste soumise à une autorisation distincte.

Contrôles relancés le 2026-10-11 avant publication GitHub : 26 tests du simulateur PASS ; syntaxe des deux scripts PASS ; comparaison des 900 entrées avec Git et de leurs SHA-256 PASS ; absence de secrets et d’espaces de fin de ligne dans les quatre ajouts PASS ; `git diff --check` PASS. Aucune nouvelle lecture Supabase n’a été lancée.

Publication bloquée tant que la confrontation complète n’est pas réussie.

Sauvegarder au préalable les UUID vérifiés, slugs, anciens prompts exacts, empreintes et updated_at dans un artefact protégé. Dans une seule transaction, reverifier les 900 correspondances, types, statuts et empreintes des solutions, verrouiller les lignes ciblées et comparer exactement chaque ancien texte avant de modifier uniquement interactions.prompt sur les lignes READY. Toute précondition manquante doit annuler intégralement la transaction. Les éventuels ALREADY_APPLIED ne doivent pas être réécrits. Vérifier les 635 nouveaux textes avant validation finale de la transaction. Préserver IDs, relations, 265 inchangés et interactions sans slug.

Le trigger interactions_set_updated_at (migration historique interaction_security_foundation) actualisera updated_at lors d’une écriture : ne pas le désactiver. Retour arrière par transaction avec comparaison exacte du nouveau texte puis restauration de l’ancien, depuis la sauvegarde ; updated_at reflétera cette restauration. Ne restaurer aucun snapshot ni donnée joueur. Aucune fonction SQL persistante ni migration n’est nécessaire à cette préparation.
