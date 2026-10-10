# Eurésia — Revue documentaire complémentaire, géographie, lot 01

Date : 2026-10-10. Projet : `titiduris-boop/euresia`. Branche de corrections : `content/mathis-300-geographie-evidence-batch-20261010`.

## Contexte exact

La PR #55 a **déjà été fusionnée** sur `main` (merge `d627b902710d9884d655da8ee574861016a48bee`) et les 195 nouvelles fiches ont été étiquetées `approved` par une **revue assistée IA**. Les documents précédents estimaient pourtant qu’environ 160 fiches demandaient encore une revue documentaire et pédagogique. Cette approbation historique n’équivaut donc **ni à un visa humain ni à une certification documentaire exhaustive**. Le présent lot est une reprise qualité complémentaire, ciblée, sur dix fiches déjà approuvées. Ne pas interpréter la revue de ce lot comme une validation des 185 autres nouvelles fiches.

Les fichiers des 105 fiches historiques ne sont pas touchés. Aucun accès en écriture à Supabase, aucune migration, aucune modification des joueurs, des 20 legacy, de leurs missions, de leurs tentatives ni des diagnostics n’est réalisée par ce commit.

## Méthode et décisions par fiche

Chaque fiche a été lue avec ses trois interactions ; les documents ci-dessous ont été directement ouverts dans la session de revue et confrontés au fait visé. Les changements portent principalement sur des vrai/faux trop tautologiques et des questions libres répétant à l’identique le QCM. Des URLs génériques ou non accessibles ont été remplacées par des pages de référence consultées.

| Fiche | Source consultée directement | Contrôle et décision |
|---|---|---|
| `agriculture-intensive-agroecologie` | [Document](https://www.fao.org/agroecology/overview/what-is-agroecology/fr) | Page thématique FAO consultée : approche holistique, principes écologiques et sociaux. Vérification du QCM, du vrai/faux corrigé et de la réponse libre « agroécologie ». |
| `climat-meteo-difference` | [Document](https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals) | Page NOAA consultée : normales climatiques sur 30 ans. Cohérence météo/climat et précision de la réponse libre examinées. |
| `conteneurisation-commerce-mondial` | [Document](https://www.worldshipping.org/how-container-shipping-works) | Page sectorielle consultée : opérations camion–navire, scellés et ouverture normalement à destination, sauf inspection. Trois anciennes URL non confirmées remplacées par la page thématique. |
| `desertification-causes-consequences` | [Document](https://www.unccd.int/unccd-faq) | FAQ UNCCD consultée : définition officielle des zones sèches, causes climatiques et humaines, distinction avec la simple avancée des déserts. |
| `energie-renouvelable-mix-energetique` | [Document](https://www.notre-environnement.gouv.fr/actualites/breves/article/l-energie-en-france-et-dans-le-monde-deux-bouquets-bien-differents) | Article du service public consulté : bouquet énergétique global, part des fossiles et autres sources. Distinction mix énergétique et mix électrique rendue explicite. |
| `fleuves-transfrontaliers-enjeux` | [Document](https://legal.un.org/ilc/texts/instruments/english/conventions/8_3_1997.pdf) | Texte PDF de la Convention de l’ONU ouvert et page des articles 5–9 inspectée visuellement : utilisation équitable et raisonnable, prévention des dommages significatifs. QCM et vrai/faux distingués de la définition libre. |
| `forets-deforestation-fragmentation` | [Document](https://www.fao.org/4/ap163e/ap163e.pdf) | Document PDF FAO ouvert et page définissant la fragmentation inspectée visuellement : habitat forestier divisé en parcelles distinctes, par contraste avec la conversion des terres. |
| `latitude-longitude-coordonnees` | [Document](https://education.nationalgeographic.org/resource/prime-meridian/) | Article encyclopédique National Geographic consulté : méridien de Greenwich 0° longitude et équateur 0° latitude. Ancienne source Britannica non consultable remplacée. |
| `projection-mercator-distortions` | [Document](https://pro.arcgis.com/en/pro-app/3.3/help/mapping/properties/mercator.htm) | Documentation technique ArcGIS consultée : conformité locale et distorsion croissante des superficies vers les pôles. |
| `risques-naturels-vulnerabilite` | [Document](https://www.undrr.org/terminology/exposure) | Glossaire UNDRR directement consulté : distinctions aléa / exposition / vulnérabilité. La page 'vulnerability' précise les facteurs physiques, sociaux, économiques et environnementaux. |

## Validation technique et publication

- Contrôle local de préparation du commit : **10 JSON présents**, **30 interactions présentes** avec exactement un `QCM`, un `TRUE_FALSE` et un `SHORT_ANSWER` par fiche ; la bonne option de chaque QCM existe ; chaque question libre possède des réponses acceptées.
- Les statuts `approved` antérieurs sont **conservés tels quels**, sans attribuer fictivement une relecture humaine ou antidater un visa.
- **À exécuter sur la nouvelle PR** : workflow `Content Mathis 300 validation` (catalogue 300, 900 interactions, tests qualité et lint). Le présent contrôle statique ne remplace ni ce workflow ni un test de jouabilité.
- **À vérifier avant toute annonce de publication terminée** : diffusion effective de la version correcte sur Vercel, import ciblé avec compatibilité des historiques joueurs, correspondance DB/contenus et jouabilité des 195 nouvelles missions.
- **Risque en production** : les 10 slugs peuvent déjà disposer de tentatives joueurs dans Supabase ; ne pas resynchroniser aveuglément leurs questions, solutions ou missions sans mesurer ces dépendances et l’impact sur l’historique.

## Sources et portée de la vérification

La consultation d’un document permet de confirmer les affirmations centrales explicitement couvertes, pas de certifier toutes les phrases ni toutes les réponses possibles. Revue et modifications effectuées par assistant IA ; **aucune signature de relecteur humain** et **aucune approbation de masse**. Les autres fiches restent candidates à une vérification de fond malgré leur état technique `approved` existant.
