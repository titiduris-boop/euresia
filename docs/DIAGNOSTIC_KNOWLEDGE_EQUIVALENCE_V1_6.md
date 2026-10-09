# Référentiel d'exclusion des connaissances — V1.6

Version : `knowledge-equivalence-v1.6.1`.
Audit du catalogue Supabase en lecture seule le 9 octobre 2026.
Aucune donnée joueur lue pour l'audit, aucune écriture distante, aucune migration.
Les neuf fichiers du correcteur V1.6 préexistants sont conservés à l'identique.

## Périmètre et décision éditoriale

Le référentiel est un fichier TypeScript versionné, indépendant des JSON des
Knowledge Nodes. Ses trois groupes concernent six nœuds. Il ne fusionne ni ne
supprime rien : les UUID, interactions, solutions, Missions, états de maîtrise,
ratings et historiques demeurent indépendants et inchangés.

Une équivalence concerne l'idée centrale d'un Knowledge Node, pas seulement
la réponse à son interaction libre. Un ancien QCM sur Mercure suffit donc à
réserver cette connaissance, même si le nouveau SHORT_ANSWER porte sur son orbite.

| Groupe | Slugs | Justification et limites |
| --- | --- | --- |
| Mercure | `mercure-planete-proche-soleil` / `mercure-planete-plus-proche-soleil` | Même idée centrale : l'orbite planétaire la plus proche du Soleil. Les autres détails évalués dans ce nœud ne constituent pas de nouvelles connaissances pour ce diagnostic. |
| Coût d'opportunité | `cout-opportunite` / `cout-opportunite-meilleure-alternative` | Même définition : valeur de la meilleure option abandonnée. L'avantage comparatif est lié, mais reste distinct. |
| Motion de censure | `assemblee-nationale-motion-censure` / `motion-censure-assemblee-nationale` | Même mécanisme de mise en cause du Gouvernement par l'Assemblée nationale selon l'article 49. Le délai fait partie du même nœud. L'article 49 alinéa 3 reste distinct. |

Sources locales : `20260928220500_seed_diagnostic_content_v0.sql` pour les
connaissances historiques, et les JSON approuvés des trois nœuds récents.
L'audit distant confirme les six slugs et leurs UUID actuels.

### Rapprochements ambigus, non regroupés

- `inflation-hausse-generale-prix` / `inflation-pouvoir-achat` : une définition
  et son effet conditionnel sur le pouvoir d'achat se recouvrent, mais ne sont
  pas des faits strictement interchangeables. Une décision éditoriale explicite
  serait nécessaire pour réserver l'ensemble comme une seule connaissance.
- `hausse-taux-directeurs-credit` / `taux-directeurs-banque-centrale` : un effet
  causal particulier et un mécanisme monétaire plus large. Recouvrement réel,
  sans assimilation automatique d'une conséquence à l'ensemble du mécanisme.
- Nomination du Premier ministre / direction de l'action du Gouvernement :
  articles et compétences différents, non équivalents.
- Photosynthèse / mitochondries / théorie cellulaire, événements olympiques
  distincts, routes de la soie / routes transsahariennes : thèmes proches,
  connaissances distinctes. Aucun regroupement par mot-clé, domaine ou réponse.

La garantie est relative au référentiel explicite et à l'identité des nœuds.
Une nouvelle équivalence éditoriale doit être ajoutée avec justification, UUID,
tests et changement de version. Aucun détecteur sémantique automatique n'est
présenté comme une preuve d'exhaustivité.

## Exclusion et sécurité serveur

Le filtre exclut indépendamment : interaction déjà réservée, Knowledge Node
déjà réservé, et tout membre d'un groupe déjà réservé. Il ne relâche jamais ces
conditions lorsque le catalogue manque de candidats. Un nœud sans groupe reste
identifié par son UUID. Les groupes se résolvent par UUID connu ou slug explicite,
ce qui protège les renommages historiques et les importations dans une autre base.
Une identité contradictoire entre deux groupes est rejetée.

La route authentifiée reconstruit les réservations depuis les runs appartenant
au joueur (`user_id`) et leurs items persistés. Aucune liste d'exclusion ni
identité d'utilisateur n'est acceptée du navigateur. Les runs terminés,
abandonnés et en cours sont inclus. Tous leurs items, y compris pending/skipped,
réservent leur connaissance : c'est volontairement plus conservateur que de
compter uniquement les réponses correctes ou terminées.

Les lectures d'historique sont paginées et les filtres `IN` fractionnés.
Les anciens nœuds restent résolus même s'ils ne sont plus validés.
Une métadonnée historique introuvable empêche la création d'un nouveau plan ;
elle ne doit jamais être ignorée pour gagner artificiellement des candidats.
Aucune solution privée ni référence d'un autre joueur n'est retournée.

Un plan historique déjà persisté est repris dans son ordre original, sans
réécriture rétroactive. Les nouvelles exclusions s'appliquent à la préparation
de nouveaux items. Les arbitrages de concurrence par contraintes uniques et
relecture du plan gagnant restent en place. La version du référentiel est
ajoutée au motif de sélection des nouveaux items, pas aux anciennes lignes.

## Capacité auditée

| Source | Nœuds approuvés/validés | SHORT_ANSWER utilisables | Connaissances distinctes selon le référentiel |
| --- | ---: | ---: | ---: |
| JSON locaux approuvés | 105 | 103 | 103 |
| Supabase, lecture seule | 125 | 104 | 104 |

Les vingt nœuds historiques hors catalogue JSON expliquent la différence du
nombre de nœuds. Un seul dispose d'une réponse libre utilisable :
`edit-de-nantes-henri-iv-1598`. Les deux nœuds locaux `galilee-lunette-astronomique`
et `sxsw-festival` ne disposent pas de SHORT_ANSWER ; ils ne sont pas inventés.
Les trois groupes ont chacun un seul membre doté d'une réponse libre : les
équivalences ne réduisent donc pas le total de 104 du pool libre actuel.

| Domaine | Réponses libres utilisables |
| --- | ---: |
| Histoire | 16 |
| Géographie | 14 |
| Sciences | 15 |
| Arts & Culture | 16 |
| Économie | 14 |
| Politique & Institutions | 15 |
| Sport | 14 |

L'audit exécute une sélection de dix questions couvrant les sept domaines,
puis trente supplémentaires : **40 identités sémantiques distinctes**, avec
**94 candidats restants après les dix premières**. Réserver les trois groupes
par leurs QCM historiques laisse 101 candidats libres. Ce comptage ne garantit
pas une couverture uniforme de toutes les difficultés : Sport n'a actuellement
aucune réponse libre niveau 4 ou 5 ; Géographie, Arts et Économie n'ont pas de 5.
La difficulté intermédiaire 3.5 en Histoire reste exactement 3.5.

Le planificateur distingue les réservations des preuves réellement répondues :
il ne fabrique pas de résultats pour équilibrer les domaines ou adapter le niveau.
Si moins de trente identités admissibles demeurent, il retourne
`insufficient_content`, sans plan partiel ni doublon. La route actuelle renvoie
HTTP 409 / `DIAGNOSTIC_CONTENT_INSUFFICIENT` lorsqu'une nouvelle couverture
complète est impossible ; aucun batch partiel d'items n'est inséré.

## Intégration des deux étapes

Le planificateur est désormais relié aux analyses succincte (10) et approfondie
(30), via la migration additive V1.6 préparée mais non appliquée. Seules les
anciennes sessions conservent leur taille historique. Voir
[DIAGNOSTIC_TWO_STAGE_V1_6.md](DIAGNOSTIC_TWO_STAGE_V1_6.md) pour la persistance,
les résultats figés, les exclusions SQL et la politique entre les étapes.

Les exclusions de tous les plans interrompus peuvent épuiser le pool après
plusieurs abandons : un état de contenu insuffisant est préférable à une
répétition. Les nouveaux slugs/UUID devront être contrôlés lors des audits.

## Vérification reproductible

```powershell
node scripts/audit-diagnostic-equivalence-v1-6.mts
node scripts/audit-diagnostic-equivalence-v1-6.mts --supabase-read-only
node scripts/test-diagnostic-equivalence-v1-6.mts
npm.cmd run test:short-answer-grading-v1-6
npm.cmd run test:diagnostic-seven-v1
```

Sans option, l'audit reste local et ne charge pas `.env.local`. Le mode distant
ne sélectionne que des tables de catalogue et ne publie que des agrégats.
Les tests serveur utilisent un transport en mémoire, jamais Supabase.
