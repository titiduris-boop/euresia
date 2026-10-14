# Culture G V3 — Rapport de chantier, première séquence

14 octobre 2026. **Chantier incomplet : 138/900 interactions examinées, 762 restantes.** Ce rapport constitue un point de reprise, pas un audit final ni une validation de publication.

## Base et périmètre

La PR #69 est ouverte en Draft sur `content/culture-g-v3-pilote-70`. Le point de départ distant était `b471f0f162cdd9904df67841e00edfb66400c525`. `origin/main` était `85a93d5` ; ses changements de duels à 20 secondes ont été intégrés à la branche. Aucun travail d’une autre branche n’a été supprimé ou réinitialisé.

Lecture de la charte, du modèle progressif, de la revue des 70, du plan des 900, du brouillon avancé et des sept JSON pilotes. Les propositions initiales restent intactes, y compris l’atelier hors ligne de 70 questions : **cet atelier montre encore les anciens brouillons, pas les propositions réexaminées**. Pour la nouvelle revue, utiliser `propositions/` et les références de l’inventaire.

La capture éditoriale locale du 13 octobre fournit uniquement les UUID historiques, après vérification SHA-256. Elle n’est pas une photographie actuelle de production. Les 300 fichiers canoniques, les UUID/versions V1-V2 et les données joueurs sont préservés. Aucune connexion Supabase, écriture distante, migration, activation, fusion de PR ou publication Vercel n’a été réalisée pour cette séquence.

## Travail effectivement réalisé

| Lot | Périmètre | Interactions |
| --- | --- | ---: |
| 001 | Dix sujets Histoire accessibles et les trois interactions des deux sujets avancés | 36 |
| 002 | Dix pilotes Sciences, dix Géographie et leurs quatre pilotes avancés | 24 |
| 003 | Dix pilotes Arts, dix Institutions et leurs quatre pilotes avancés | 24 |
| 004 | Dix pilotes Économie, dix Sport et leurs quatre pilotes avancés | 24 |
| 005 | Dix autres connaissances Histoire : Antiquité, Europe, croisades et décolonisation | 30 |
| Total | 70/70 propositions d’accueil et 14/14 avancées réexaminées, plus 54 compléments Histoire | 138 |

Chaque entrée conserve l’UUID et la référence V2, puis propose une question, une solution, une correction, un niveau, une décision A/B/C/D, une justification, les risques et les sources. Les réponses courtes comportent des exemples acceptés et refusés exécutés avec le correcteur réel. Les changements de solution, de type et de difficulté sont signalés.

Les niveaux avancés du pilote n’ont pas été conservés mécaniquement : reconnaître la Pax Romana ou le principe d’une fugue ne devient pas un défi expert par simple étiquette. La relativité garde un niveau 5 avec ses hypothèses ; les autres questions sont calibrées selon leur contenu. La distribution provisoire reste très orientée débutants parce que le pilote d’accueil est surreprésenté : **elle ne représente pas le futur équilibre des 900**.

Un premier doublon de connaissance est remplacé dans la proposition : `chute-empire-romain-occident` → `colisee-spectacles-romains`. La fiche `empire-romain-occident-476` garde la chute de Rome. Les trois correspondances sont explicites ; aucune identité réelle de connaissance nouvelle n’a été créée, et aucune maîtrise n’est transférée. Ce remplacement devra être relu et conçu dans le futur versionnement.

La réponse ouverte « cite un groupe exclu à Athènes » est proposée en QCM pour réduire les refus de formulations légitimes. Les changements de type/niveau demandent une conception de release V3, car les protections de staging V2 exigent actuellement leur stabilité.

## Sources et arbitrages

Les URL, faits contrôlés, dates de consultation et limites d’accès sont enregistrés par entrée. Les références incluent NASA, Inserm, CNRS, NHGRI, EPA, NOAA, USGS, Météo-France, ONU, UNESCO, institutions européennes, Louvre, Met, MoMA, BnF, Comédie-Française, CIO, IFAB et FIBA. `EXTRAIT_RECHERCHE` distingue expressément une lecture d’extrait indexé d’une consultation de page. Un document repéré n’est pas déclaré relu intégralement.

Les entrées `A_ARBITRER` restent bloquées éditorialement. L’inventaire les liste exhaustivement ; le suivi donne leur nombre actuel. Points principaux :

- Périodisation et limites de la Pax Romana ; assertion trop proche de son QCM.
- Latin médiéval ; nom actuel Istanbul éventuellement accepté dans une réponse historique ; Saint-Domingue et place de Louverture.
- Page complète sur Salamine, principe de la fugue, lumière impressionniste et cinémas régionaux indiens.
- Mercator : accès au manuel USGS refusé pendant le contrôle.
- Marathon et article 29 FIBA 2026 : ne pas présenter l’ancienne édition comme vérification de la nouvelle règle.
- Chronologie mondiale des abolitions, communiqué de Bandung, date/partition de l’Inde et forme du Colisée.
- Droit de critique et diffamation ; préciser la portée des sources juridiques.

Les autres propositions restent `A_VALIDER` : cela signifie « à relire humainement », jamais « approuvées ». Pas de nouvelle revue humaine ni de recette bêta V3 revendiquée.

## Contrôles

Après chaque lot : test V3 des références/propositions, test de qualité V2 et `git diff --check`. Les quatre premiers lots ont aussi conservé le contrôle du pilote initial ; ce contrôle ne porte pas sur ses améliorations stockées ailleurs. Le nouveau test du catalogue vérifie ces améliorations.

Contrôles relancés sur les cinq lots : validation des 300 fiches ; modèle V2 et 50 protections historiques ; qualité ; correcteur 66 cas ; tests Histoire 157, Sciences 204, Arts 308, Géographie 46 et Institutions 241 via le modèle ; planner en caractérisation et en mode strict ; confiance des KR par domaine ; diagnostics d’équivalence et deux étapes ; duels et compatibilité 20/10 secondes ; scoring de mission. Aucun test ne s’est connecté aux joueurs réels.

Le contrôle qualité du catalogue V2 donne zéro erreur, 30 avertissements et 714 informations. Ces alertes préexistantes ne sont pas une mesure de qualité des nouvelles propositions.

La simulation de politique adaptative passe séparément. Elle ne change pas la sélection réelle des questions ; voir `PROPOSITION_TECHNIQUE_PROGRESSION.md`.

Lint et TypeScript passent. Une première exécution TypeScript a trouvé une référence obsolète dans `.next/types` à une route de l’ancienne branche d’authentification ; `npx next typegen` l’a corrigée, sans modification applicative. Le lint initial des nouveaux tests a été corrigé avec des types explicites, sans désactivation de règles. Les commandes et leurs résultats sont dans `VALIDATION_SEQUENCE_001.json`.

Le contrôle `--complete` a été exécuté : il refuse explicitement 138 au lieu de 900. Ce résultat attendu démontre que la validation des lots partiels n’est pas présentée comme une validation finale.

Pas de test PostgreSQL ni de recette navigateur V3 exécuté : aucune nouvelle release jouable, logique applicative ou migration V3 n’est créée. Ces vérifications restent nécessaires sur environnement isolé lors de l’intégration ; les anciens résultats V2 ne sont pas présentés comme une recette V3.

## Reprise exacte

Lire `PROGRESSION_REFONTE_900.md`, puis sélectionner dans `INVENTAIRE_REFONTE_900.json` les entrées `status: A_EXAMINER`, en commençant par Histoire. Il reste **69 interactions Histoire, puis 693 dans les autres domaines**. Les 14 sujets avancés du brouillon ont une première proposition liée ; les autres interactions de ces connaissances restent à travailler hors des deux sujets Histoire complets.

Prochain lot suggéré : `empire-mongol-expansion`, `guerre-froide-blocs-crises`, `guerres-religion-france`, `imprimerie-gutenberg-revolution`, `magna-carta-1215`, `mansa-musa-pelerinage-mali`, `mesopotamie-premieres-villes-ecriture`, `monarchie-absolue-louis-xiv`, puis `nalanda-transmission-savoir-asie` et `neolithique-sedentarisation-agriculture` (30 interactions). Les originaux et leurs sources ont été repérés ; **aucune proposition ou vérification factuelle n’est comptée pour ce prochain lot**.

Résoudre les recouvrements entre les deux Gutenberg, les deux routes de la soie et les deux Réformes ; ne pas les traiter comme trois formats différents d’un seul fait. Continuer ensuite les sept domaines dans l’ordre de mission. Préparer l’audit final uniquement à 900/900 ; exécuter alors `node scripts/test-culture-g-v3-catalog.mts --complete` et les régressions d’intégration pertinentes.

Toute modification de contenu de production nécessitera un nouveau catalogue immuable et une autorisation distincte. Aucun document de ce dossier ne vaut autorisation de migration ou de publication.
