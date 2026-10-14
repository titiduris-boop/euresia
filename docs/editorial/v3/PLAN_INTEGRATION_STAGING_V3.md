# Culture G V3 — Intégration technique en environnement isolé

**Statut : STAGING UNIQUEMENT — AUCUN IMPORT, AUCUNE ACTIVATION, AUCUNE MODIFICATION PRODUCTION.**
**Branche :** `feat/culture-g-v3-integration-staging`, issue du commit `818e4fcae84c6ff1cf9b346cf8da19f19fde40c1`.
**Décision produit :** le propriétaire accepte les 900 propositions éditoriales en l'état ; cela ne démontre ni revue humaine factuelle de chacune, ni résolution documentée des 96 réserves. Conserver la traçabilité de ces réserves dans les fichiers sources.

## État vérifié
- 300 connaissances / 900 interactions ; sept domaines ; cinq niveaux proposés.
- Répartition des difficultés : 78 / 329 / 388 / 97 / 8.
- 96 entrées `A_ARBITRER`, 804 `A_VALIDER` dans les données sources : ne pas falsifier ou modifier les statuts historiques pour simuler une revue individuelle.
- Source de travail : `docs/editorial/v3/INVENTAIRE_REFONTE_900.json` et `docs/editorial/v3/propositions/lot-*.json`. Les anciens fichiers `pilote/` ne sont pas les propositions finales.
- Les protections du staging V2 exigent la stabilité de certains champs (type/difficulté). Une release V3 ne peut pas être importée au moyen d'un simple `import-all-content` V2 sans preuve de compatibilité.

## Séquence de mise en œuvre

### Porte 1 — Génération locale, sans base
Créer `scripts/build-culture-g-v3-staging.mts` : entrée strictement limitée aux propositions et à l'inventaire du commit courant ; sortie dans `tmp/culture-g-v3/` ou `artifacts/culture-g-v3/` ignoré de Git, jamais dans `content/nodes`.
Exiger exactement 900 interactions uniques, 300 connaissances, sept domaines, UUID historiques tracés, source V2 inchangée, référence d'interaction exacte et normalisation des payloads QCM/vrai-faux/short. Refuser tout mismatch et créer un rapport de diff machine-readable (type, solution, difficulté, explication, domaine, UUID et sujet remplacé).
Les données de sortie restent explicitement `NOT_FOR_IMPORT` tant que le contrat de staging V3 et ses migrations n'ont pas passé la suite PostgreSQL.

### Porte 2 — Identité et historique
Définir le versionnement d'interaction V3 comme nouvel objet immuable ; ne jamais UPDATE les anciennes lignes `interaction_versions_v2` ni leurs solutions, tentatives ou métadonnées historiques.
Une correction ancienne doit pointer vers la version réellement jouée ; reprendre une session antérieure ne doit pas changer ses solutions.
Pour les cinq substitutions de sujet, attribuer une identité de nouvelle connaissance, sans réutiliser son UUID sémantique historique ; conserver une table explicite de correspondance éditoriale, pas un transfert de KR.
Substitutions :
- `chute-empire-romain-occident` -> `colisee-spectacles-romains`
- `routes-soie-echanges` -> `marco-polo-recit-voyage`
- `droits-fondamentaux-conventions` -> `convention-droits-enfant-1989`
- `premier-ministre-dirige-action-gouvernement` -> `organisation-internationale-travail-tripartisme`
- `entrainement-surcharge-recuperation` -> `jeux-hiver-chamonix-disciplines-glace`
Valider explicitement les trois interactions de chaque remplacement et toute clé étrangère/session existante. Les anciennes connaissances demeurent consultables historiquement.
Examiner aussi les quatre changements SHORT_ANSWER -> QCM décrits dans `ARBITRAGES_REFONTE_900.md`.

### Porte 3 — Base PostgreSQL éphémère
Construire une migration et un import V3 **uniquement sur PostgreSQL isolé** ; jamais avec des credentials live. Fail closed si les variables de production sont visibles ou si l'environnement n'est pas identifié comme test. Ne pas créer de service payant.
Tester deux releases côte à côte et les writes versionnés, rollback de l'activation, idempotence/retry, sous-ensembles de réponses V2 historiques, diagnostic, missions Express, défis, duels, compteurs, classement, KR, badges et parties suspendues.

### Porte 4 — Progression adaptative (séparée)
Partir de `docs/editorial/v3/PROPOSITION_TECHNIQUE_PROGRESSION.md`, pas d'une nouvelle règle inventée. Conserver les ancres existantes KR 300/450/600/750/900 et le seuil de fiabilité domaine (established, 0,65 de confiance, huit preuves).
Ne pas inférer le niveau en Sciences depuis un bon KR Histoire. Sélectionner par **difficulté d'interaction**, sans changer rétroactivement le KR, le niveau XP ou les tentatives historiques. Réduire la difficulté temporairement en cas d'erreurs sans rétrograder le joueur. Prévoir les pénuries de candidats et sessions de trois questions.
Les duels restent des questions communes à difficulté équitable et chrono 20 secondes.

### Porte 5 — Recette et publication future
CI : export déterministe et snapshot de diff ; tests historiques ; correcteur ; planner ; diagnostics ; missions ; duels ; SQL isolé ; lint ; TypeScript ; revue de sécurité.
Récolter des résultats vérifiables par commande, SHA, environnement. Documenter les cas non testés (pas de Docker local) sans les déclarer réussis.
L'activation de release et le merge vers `main` demandent **un nouvel accord explicite**. Préparer un plan de rollback qui réactive la release V2 sans écraser les versions V3 déjà testées.

## Première tâche de développement
Implémenter le constructeur/diff **hors ligne** de la porte 1, ses tests sur les 900 fichiers, et le manifeste des cinq remplacements. Ne commencer la migration SQL qu'après ce résultat. Aucun accès Supabase pour cette étape.

## Définitions de terminé
- Un artefact V3 reproductible et complet, sans modification de `content/nodes`.
- Les changements de type, difficulté, réponses et identités sont explicitement audités.
- Zéro réécriture des versions ou traces historiques.
- SQL d'intégration et rollback démontrés sur base isolée, et tests réussis.
- Compatibilité du moteur de sélection testée par domaine.
- Aucune opération live sans demande explicite de publication.

## Suivi technique — 14 octobre 2026

La porte 1 est implémentée et validée localement : constructeur hors ligne, 300 connaissances / 900 interactions, diff exhaustif, cinq remplacements et snapshot reproductible. Voir `RAPPORT_INTEGRATION_STAGING_V3.md` et `STAGING_ARTIFACTS_SHA256.json`.

Les portes 2–3 disposent d'un contrat SQL expérimental versionné, testé sur PostgreSQL 17.11 portable isolé. Il reste volontairement hors de `supabase/migrations` : ses tables et son pointeur privés ne sont pas encore branchés aux API applicatives. Les historiques V2 restent protégés par leur suite réelle, sans assouplissement de leurs invariants. **Le passage de ces tests ne valide pas encore une activation V3 dans le jeu.** Les artefacts restent `NOT_FOR_IMPORT` ; portes 4–5 et publication non exécutées.
