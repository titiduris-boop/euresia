# Step 21 — frontière des connaissances produit entraînables

Audit initial READ-ONLY : 2026-10-01T16:13:59.179Z. Relecture finale : 2026-10-01T16:21:40.772Z.
Git était propre avant toute modification. Aucun commit. Aucune écriture Supabase, aucune migration distante appliquée.

## Écart avec les 34 connaissances annoncées

La base actuelle contient **35 états pour le joueur de test**, dont **33 learning, 2 fragile, 0 mastered** ; la RPC 21D en expose 35 et 17 ont une Mission canonique jouable.
Le dernier état créé est **offre-demande-prix**, à **2026-10-01T15:16:43.079004+00:00**. Les 34 états les plus anciens reproduisent exactement le constat fourni : **32 learning, 2 fragile, 0 mastered, 16 entraînables**. Sans snapshot sauvegardé de 21D, cette identification des 34 antérieurs est une **reconstruction par date de création**, pas une prétendue nouvelle observation de la base à cette date.

| Classe | Définition | 34 états les plus anciens (reconstruction) | 35 états actuels (observés) |
|---|---|---:|---:|
| A | Éditorial approved + Mission Factory jouable | 16 | 17 |
| B | Éditorial approved + Mission cassée/manquante | 0 | 0 |
| C | Legacy avec équivalent canonique déterministe | 1 | 1 |
| D | Legacy sans équivalent vérifiable | 17 | 17 |

## Audit individuel des 34 états les plus anciens

La colonne Mission recense aussi les Missions techniques liées par leurs interactions. Factory exige le catalogue approved Git, le même slug/chapitre, les validations, les positions/rôles 1–4, la découverte éditoriale et trois interactions éditoriales distinctes du même Node.

| ID interne | Slug | Titre | Domaine / thème / chapitre | Validation DB | Approved Git | Mission présente (slug / ID) | Factory | Équivalent canonique | Classe |
|---|---|---|---|---|---|---|---|---|---|
| 64f026c6-249c-4e2f-a609-3eb696a5204b | chute-mur-berlin-1989 | La chute du mur de Berlin en 1989 | history / guerre-froide / la-fin-du-bloc-de-l-est | validated | content/nodes/histoire/chute-mur-berlin-1989.json | chute-mur-berlin-1989 / 94b2602b-0a3a-4504-8dfd-834a139f4475 | Valide | chute-mur-berlin-1989 | A |
| 5c7fa5cb-215c-46ab-b10e-b25d86ad5a5d | invention-imprimerie-gutenberg | Gutenberg et l'imprimerie à caractères mobiles | history / histoire-du-livre / la-revolution-de-l-imprimerie | validated | content/nodes/histoire/invention-imprimerie-gutenberg.json | invention-imprimerie-gutenberg / ebb95905-d5be-4e01-82dd-317b0d8b152b | Valide | invention-imprimerie-gutenberg | A |
| 60356d34-61e8-47cf-b006-ac1f020f906c | prise-bastille-14-juillet-1789 | La prise de la Bastille | history / revolution-francaise / 1789-et-la-chute-de-l-ancien-regime | validated | content/nodes/histoire/prise-bastille.json | prise-bastille-14-juillet-1789 / a0b3ceed-2857-4666-8321-3da5b7fe0f59 | Valide | prise-bastille-14-juillet-1789 | A |
| b1000000-0000-4000-8000-000000000002 | austerlitz-1805 | La bataille d'Austerlitz a lieu en 1805 | history / histoire-de-france / guerres-de-religion | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| 33333333-3333-4333-8333-333333333333 | edit-de-nantes-henri-iv-1598 | L'édit de Nantes est promulgué par Henri IV en 1598 | history / histoire-de-france / guerres-de-religion | validated | Non | edit-de-nantes / 77777777-7777-4777-8777-777777777777 | Non : Mission technique, slug différent, hors Git approved | Aucun fiable | D |
| b1000000-0000-4000-8000-000000000001 | prise-bastille-14-juillet-1789-legacy-seed | La prise de la Bastille a lieu le 14 juillet 1789 | history / histoire-de-france / guerres-de-religion | draft | Non | Aucune | Non : hors Git approved, aucune Mission canonique | prise-bastille-14-juillet-1789 | C |
| d244188b-6f6c-4683-8cb0-e216f961752d | equateur-hemispheres-terre | L'équateur et les deux hémisphères | geography / reperes-terrestres / latitude-et-longitude | validated | content/nodes/geographie/equateur-hemispheres-terre.json | equateur-hemispheres-terre / 223e9715-ef6f-48e0-a45b-40c565a006ec | Valide | equateur-hemispheres-terre | A |
| f0fcfa3f-ec1c-414f-bbd2-c978231d20bb | meridien-greenwich-longitude-zero | Le méridien de Greenwich | geography / reperes-terrestres / longitude | validated | content/nodes/geographie/meridien-greenwich-longitude-zero.json | meridien-greenwich-longitude-zero / fb20d832-3a8f-4a3c-8c90-8a1f9bb6c8e2 | Valide | meridien-greenwich-longitude-zero | A |
| b1000000-0000-4000-8000-000000000003 | canberra-capitale-australie | Canberra est la capitale de l'Australie | geography / reperes-geographiques / monde-et-territoires | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| b1000000-0000-4000-8000-000000000004 | danube-traverse-budapest | Le Danube traverse Budapest | geography / reperes-geographiques / monde-et-territoires | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| b1000000-0000-4000-8000-000000000005 | detroit-bering-asie-amerique | Le détroit de Béring sépare l'Asie et l'Amérique du Nord | geography / reperes-geographiques / monde-et-territoires | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| 54090b4a-dc52-4cab-a15a-119f79183d8a | photosynthese-energie-lumineuse | Le principe de la photosynthèse | science / biologie-vegetale / metabolisme-des-vegetaux | validated | content/nodes/sciences/photosynthese-energie-lumineuse.json | photosynthese-energie-lumineuse / 11e88309-1f25-4182-96e5-8a5f48ee700b | Valide | photosynthese-energie-lumineuse | A |
| 5d82f8a5-6d8b-4856-8965-4539047a9b91 | revolution-terre-autour-soleil | La révolution de la Terre autour du Soleil | science / astronomie / les-mouvements-de-la-terre | validated | content/nodes/sciences/revolution-terre-autour-soleil.json | revolution-terre-autour-soleil / c0f74072-786c-4d3c-89c7-90c4b2d663a2 | Valide | revolution-terre-autour-soleil | A |
| b1000000-0000-4000-8000-000000000006 | mercure-planete-proche-soleil | Mercure est la planète la plus proche du Soleil | science / sciences-fondamentales / sciences-generales | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| b1000000-0000-4000-8000-000000000008 | mitochondrie-production-atp | Les mitochondries participent à la production d'ATP | science / sciences-fondamentales / sciences-generales | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| b1000000-0000-4000-8000-000000000007 | ohm-unite-resistance-electrique | L'ohm est l'unité de résistance électrique | science / sciences-fondamentales / sciences-generales | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| c378cd59-36c7-486d-ac27-2bdf26f8f794 | odyssee-homere | L'Odyssée attribuée à Homère | arts-culture / litterature-antique / les-grandes-epopees | validated | content/nodes/arts-culture/odyssee-homere.json | odyssee-homere / ba328414-7ce2-4baa-925d-9aa6272802e2 | Valide | odyssee-homere | A |
| b18f5820-0ea6-46b6-a7f5-43aff5854545 | premieres-projections-lumiere-1895 | Les frères Lumière et les débuts du cinéma | arts-culture / cinema / naissance-du-cinema | validated | content/nodes/arts-culture/premieres-projections-lumiere-1895.json | premieres-projections-lumiere-1895 / 9e08025e-655f-4cb4-bec9-3d5d806202a6 | Valide | premieres-projections-lumiere-1895 | A |
| b1000000-0000-4000-8000-000000000010 | cent-ans-solitude-garcia-marquez | Gabriel García Márquez écrit Cent ans de solitude | arts-culture / grands-reperes-culturels / arts-litterature-musique | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| b1000000-0000-4000-8000-000000000011 | sacre-printemps-stravinsky | Le Sacre du printemps est une œuvre de Stravinsky | arts-culture / grands-reperes-culturels / arts-litterature-musique | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| 62395039-a973-4527-a2c3-1e55a83d42ef | pib-mesure-production | Ce que mesure le PIB | economics / macroeconomie / mesure-de-l-activite-economique | validated | content/nodes/economie/pib-mesure-production.json | pib-mesure-production / 48c84c9b-e949-4318-b918-e20f9f12ba8e | Valide | pib-mesure-production | A |
| b1000000-0000-4000-8000-000000000014 | cout-opportunite | Le coût d'opportunité mesure la meilleure alternative abandonnée | economics / principes-economiques / comprendre-economie | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| b1000000-0000-4000-8000-000000000013 | hausse-taux-directeurs-credit | Une hausse des taux directeurs tend à renchérir le crédit | economics / principes-economiques / comprendre-economie | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| d71896db-ca1c-48b5-884b-abeb40db9ce4 | gouvernement-politique-nation-article-20 | Le rôle du Gouvernement dans la Ve République | politics-institutions / le-gouvernement / role-constitutionnel-du-gouvernement | validated | content/nodes/politique-institutions/gouvernement-politique-nation-article-20.json | gouvernement-politique-nation-article-20 / b81c0b1b-91df-4c61-a998-4e998afed8ab | Valide | gouvernement-politique-nation-article-20 | A |
| b1000000-0000-4000-8000-000000000017 | article-49-alinea-3 | Le mécanisme dit 49.3 vient de l'article 49, alinéa 3 | politics-institutions / institutions-francaises / ve-republique | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| b1000000-0000-4000-8000-000000000016 | assemblee-nationale-motion-censure | L'Assemblée nationale peut voter une motion de censure | politics-institutions / institutions-francaises / ve-republique | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| b95ff202-1af0-40cd-abaf-b589289f032e | maillot-jaune-tour-france | Le maillot jaune du Tour de France | sport / cyclisme / le-tour-de-france | validated | content/nodes/sport/maillot-jaune-tour-france.json | maillot-jaune-tour-france / 1e769f5a-d58e-4bf4-87c6-cba1f1eef69d | Valide | maillot-jaune-tour-france | A |
| f45f55fe-e23a-4b91-8f24-14ac5bf20d49 | marathon-distance-42195 | La distance du marathon | sport / athletisme / courses-sur-route | validated | content/nodes/sport/marathon-distance-42195.json | marathon-distance-42195 / 9debb422-8660-4865-b980-9fee41d3155b | Valide | marathon-distance-42195 | A |
| 2db22e23-c0e6-44f2-a401-2768c1fe2d8e | premiers-jeux-olympiques-modernes-athenes-1896 | Les premiers Jeux olympiques modernes | sport / olympisme / naissance-des-jeux-modernes | validated | content/nodes/sport/premiers-jeux-olympiques-modernes-athenes-1896.json | premiers-jeux-olympiques-modernes-athenes-1896 / 8b114316-0aa5-406c-a72c-8dfcf9cb7706 | Valide | premiers-jeux-olympiques-modernes-athenes-1896 | A |
| b3497130-1918-444c-bd0d-4571db4d0ccf | regle-hors-jeu-football | Le principe du hors-jeu au football | sport / football / regles-du-jeu | validated | content/nodes/sport/regle-hors-jeu-football.json | regle-hors-jeu-football / aceca0b8-58fc-4fa3-bc08-5dfcdd41e25a | Valide | regle-hors-jeu-football | A |
| e638e9cb-05f0-4383-8904-52779e4a98cd | tie-break-tennis | Le fonctionnement du tie-break au tennis | sport / tennis / decompte-des-points | validated | content/nodes/sport/tie-break-tennis.json | tie-break-tennis / 85e473e4-d7b7-476f-9bb4-6208f9304d49 | Valide | tie-break-tennis | A |
| b1000000-0000-4000-8000-000000000020 | decathlon-dix-epreuves | Le décathlon comporte dix épreuves | sport / reperes-sportifs / culture-sportive | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| b1000000-0000-4000-8000-000000000018 | football-onze-joueurs | Une équipe de football aligne onze joueurs | sport / reperes-sportifs / culture-sportive | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |
| b1000000-0000-4000-8000-000000000019 | tennis-quatre-grand-chelem | Le tennis compte quatre tournois du Grand Chelem | sport / reperes-sportifs / culture-sportive | validated | Non | Aucune | Non : hors Git approved, aucune Mission canonique | Aucun fiable | D |

## 35e état observé

| ID interne | Slug | Titre | Domaine / thème / chapitre | Validation DB | Approved Git | Mission présente (slug / ID) | Factory | Équivalent canonique | Classe |
|---|---|---|---|---|---|---|---|---|---|
| bbb0b43f-da0a-40ab-8eaa-991dbbf68997 | offre-demande-prix | Le mécanisme de l'offre et de la demande | economics / marches / formation-des-prix | validated | content/nodes/economie/offre-demande-prix.json | offre-demande-prix / c3752432-b227-44f7-8d16-dc398ec2d2e1 | Valide | offre-demande-prix | A |

## Cause exacte des 18 connaissances non entraînables

La RPC 21D partait de tous les `user_knowledge_states` et conservait les lignes sans résultat du `LEFT JOIN LATERAL` vers une Mission canonique. `available` ne vérifiait que la validation du Node et l’activité du domaine. Le Brain prenait les agrégats historiques de 21A, tandis que ses thèmes utilisaient 21D.

- **16 anciens Nodes diagnostic sans Mission** : `austerlitz-1805`, `canberra-capitale-australie`, `danube-traverse-budapest`, `detroit-bering-asie-amerique`, `mercure-planete-proche-soleil`, `mitochondrie-production-atp`, `ohm-unite-resistance-electrique`, `cent-ans-solitude-garcia-marquez`, `sacre-printemps-stravinsky`, `cout-opportunite`, `hausse-taux-directeurs-credit`, `article-49-alinea-3`, `assemblee-nationale-motion-censure`, `decathlon-dix-epreuves`, `football-onze-joueurs`, `tennis-quatre-grand-chelem`. Provenance : `20260928220500_seed_diagnostic_content_v0.sql`. Aucun mapping déterministe établi. Les ressemblances avec des titres approved ne sont pas utilisées.
- **Édit de Nantes technique** : Node `edit-de-nantes-henri-iv-1598`, Mission `edit-de-nantes`. Mission technique à quatre étapes, mais slug différent et Node absent du catalogue Git approved. Provenance : `20260928133416_seed_first_learning_content.sql` et `20260928171801_mission_foundation.sql`. Aucun éditorial approved correspondant prouvé.
- **Bastille legacy** : Node diagnostic renommé `prise-bastille-14-juillet-1789-legacy-seed`, passé en draft par la migration `20260929111822_deduplicate_bastille_knowledge_node.sql`. Doublon explicitement identifié du canonique `60356d34-61e8-47cf-b006-ac1f020f906c`. Aucune Mission propre. Alias documenté, aucune fusion.

## Stratégie et catalogue

`content/nodes/**/*.json` avec `editorial_review.status === "approved"` reste la source de vérité. Le petit catalogue `content/trainable-knowledge-catalog-v1.json` est une projection déterministe de ces fichiers : slug, découverte, trois slugs d’interaction dans leur ordre éditorial. L’audit refuse toute dérive. Il se régénère explicitement avec `npm run audit:trainable-knowledge -- --write-catalog` ; cette commande écrit uniquement le JSON local.
La RPC reçoit ce catalogue via le serveur authentifié, sous service_role. Aucun slug codé en dur dans le SQL, aucune nouvelle table. Son `INNER JOIN` impose un Node approved, validated, dans un domaine actif, avec une Mission Factory strictement valide. Le modèle TypeScript refuse en plus un transport indisponible/non canonique/inactif/sans Mission.
Le Brain (domaines, thèmes, intensités et tous les compteurs) et les compteurs de l’accueil utilisent la même connaissance produit. La présentation de l’accueil crée une copie ; elle ne modifie pas le modèle 21A. Le fallback UI existant reste défensif, sans changer DA, filtres ni navigation.

**KR = preuves pédagogiques globales existantes. Ma connaissance / Mon cerveau = catalogue produit canonique exposable.**
Bastille utilise uniquement son état canonique déjà existant. Si ce dernier n’existe pas, le legacy ne fabrique ni carte ni état canonique. Son historique continue à participer aux moteurs existants de KR ; aucune règle pédagogique de fusion ajoutée. `legacy-knowledge-aliases-v1.json` documente la preuve ; il n’est pas une instruction de migration d’état.

## Couverture complète et projection finale

La relecture finale vérifie **50/50 approved**, tous présents et validés en DB avec **150 interactions éditoriales validées** et **50 Missions canoniques / 200 étapes**. Exceptions de couverture : **0**.
La fixture locale contient uniquement du contenu et sa structure DB, aucun état joueur, attempt, rating, historique ou secret. Elle est datée ; le mode local ne prétend pas contrôler les mutations futures de Supabase. `npm run audit:trainable-knowledge -- --remote` effectue exclusivement des SELECT paginés sur le catalogue distant.

| Mesure | Avant, RPC distante actuelle | Après, projection SQL locale de la relecture distante |
|---|---:|---:|
| Connaissances historiques vues | 35 | 35 (conservées) |
| Cartes exposées | 35 | 17 |
| Cartes entraînables | 17 | 17 |
| Cartes non entraînables | 18 | 0 |
| Learning / fragile / mastered produit | 33 / 2 / 0 (anciens compteurs) | 16 / 1 / 0 |

Le **SQL exact** de la nouvelle RPC a été exécuté sous service_role sur un miroir PostgreSQL local minimal de la seconde lecture, à `as_of` constant. L’ancienne RPC y renvoie 35 lignes, la nouvelle 17, toutes entraînables. Les sessions du miroir réel ne sont pas reproduites ; leurs droits et reprises sont vérifiés par les scénarios SQL à deux joueurs. Ce résultat est une projection, pas une migration distante appliquée.
Les 53 états historiques de la base (deux joueurs) et les 71 Nodes sont strictement identiques entre les deux lectures. Aucun ancien Node n’a été supprimé, dévalidé ou réécrit par ce lot.

## Fichiers modifiés et créés

Modifiés (15) :

- `app/protected/brain/[domainSlug]/page.tsx`
- `app/protected/brain/page.tsx`
- `app/protected/page.tsx`
- `docs/player-progression-v1.md`
- `lib/progression/brain-presentation-v1.ts`
- `lib/progression/player-knowledge-model-v1.ts`
- `lib/progression/player-knowledge-v1.ts`
- `package.json`
- `scripts/sync-missions.mjs`
- `scripts/test-brain-v1.mts`
- `scripts/test-home-v1.mts`
- `scripts/test-knowledge-v1.mts`
- `scripts/test-player-knowledge-v1.sql`
- `scripts/test-player-progression-all-v1.mjs`
- `scripts/test-progression-hardening-v1.mts`

Créés (9) :

- `content/legacy-knowledge-aliases-v1.json`
- `content/trainable-knowledge-catalog-v1.json`
- `lib/progression/product-knowledge-presentation-v1.ts`
- `reports/trainable-knowledge-v1-audit.md`
- `scripts/audit-trainable-knowledge-v1.mjs`
- `scripts/content/mission-factory-v1.mjs`
- `scripts/fixtures/trainable-knowledge-db-v1.json`
- `scripts/test-trainable-knowledge-v1.mjs`
- `supabase/migrations/20261001140000_trainable_player_knowledge_v1.sql`

## Migration et déploiement manuel

Nouvelle migration : `20261001140000_trainable_player_knowledge_v1.sql`. Elle remplace l’ancienne signature par `(uuid, jsonb, timestamptz)` et supprime l’ancien overload pour empêcher une lecture accidentelle sans catalogue. `STABLE`, `SECURITY INVOKER`, search_path vide, EXECUTE seulement service_role. Aucune écriture de données. La migration déjà appliquée `20261001130000` reste intacte.
Action manuelle Supabase : appliquer uniquement la nouvelle migration lors du déploiement coordonné du serveur, qui transmet désormais `p_catalog`. L’ancien serveur et la nouvelle signature sont incompatibles : prévoir cette coordination. Aucun import, sync Missions, backfill, modification d’attempt/state/rating, recalcul ou réparation de contenu nécessaire. Refaire ensuite `npm run audit:trainable-knowledge -- --remote` et un smoke test authentifié Brain / Ma connaissance.

## Validations

- `npm run audit:trainable-knowledge` : 50/50.
- `npm run test:player-progression-v1` : 7 suites, dont couverture canonique, CLI en échec sur fixture mixte, UI nominale sans indisponibilité, fallback exceptionnel, ownership, guards et compteurs.
- `npm run test:session-engine` : 10 suites, aucun gap.
- `scripts/test-player-knowledge-v1.sql` sous PostgreSQL 17 jetable : vraie RPC, legacy-only, propre état canonique, draft, inactif, Mission manquante/incomplète/mixte/répétée, droits, isolation états/sessions, égalité avant/après des attempts, états avec Mastery/Confidence, ratings et historique, 21A conservé.
- SQL de la nouvelle RPC exécuté localement sur la seconde lecture réelle : 17 exposées / 17 entraînables / 0 non entraînable.
- `npm run build` : compilation et TypeScript réussis.
- Lint ciblé : réussi. `git diff --check` : réussi.

Impact KR/Mastery/Confidence : **aucun**. Impact Step 20 : **aucun**. Aucun nouveau contenu pédagogique généré.
**Verdict : NOT READY pour un gel de l’environnement Supabase actuel tant que la migration et le serveur ne sont pas déployés ensemble. Correction locale validée ; aucune exception de contenu restante.**
