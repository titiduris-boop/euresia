# Brain V1 — STEP 26D

Brain Presentation V1 reste byte-identique : domaines actifs, KR présenté, compteurs de connaissances canoniques, intensity et intensityLabel. Domaine → thèmes rencontrés reste la seule profondeur existante. Aucun KR global ajouté au payload ; les sept KR domaine sont disponibles. Aucun potentiel ni pourcentage inventé.

BrainVisualV1 dessine sept zones organiques abstraites en SVG local, sans prétention anatomique. Slugs sémantiques → géométries ; colorToken → tokens frozen. Les états unseen/developing/consolidated existants commandent seulement l'opacité. Le cerveau montre ; les cartes expliquent et naviguent.

Visuel 280 px sur mobile, 300 px maximum ensuite. Grille compacte, cartes 16 px, une colonne à 390 px, deux dès sm ; composition latérale sur desktop, conteneur 1200 px. Libellés complets, KR et compteurs toujours disponibles. Aucun chiffre dans les zones.

SVG décoratif aria-hidden et focusable=false, légende textuelle et liens 44 px avec focus visible. Brain Lucide en picto d'interface. Motion de changement d'opacité 220 ms ; reduced-motion global préservé.

Le test Brain historique interdisait tout SVG pour le placeholder précédent. Seules ces assertions visuelles sont adaptées, remplacées par contrôle SVG décoratif et sept zones. Toutes les assertions de données, thèmes, KR, routes, ownership et guards restent actives. Test design supplémentaire : contrat/routes byte-identiques, géométrie locale, couleurs tokenisées, états et immutabilité.

Différés : asset Mathis, navigation supplémentaire, couverture ou potentiel non calculés. Review humaine après tous les gates.

## Reprise du gate D — conflit de scope frozen
Le premier échec Home provenait de l'import ajouté au layout, puis l'inspection a démontré que la liste Home-only rejetait aussi tous les fichiers Mission/Brain, indépendamment du rendu. Le layout est revenu exactement à HEAD par retrait du seul import. Les règles sont déplacées dans le point global existant globals.css, section STEP 26C-D, sans seconde architecture ni duplication de tokens.
La reprise finale sépare les responsabilités : les tests Foundation/Home conservent leurs invariants, sans scanner le diff global. Le scope actuel est contrôlé par test-product-design-v1. Il exige désormais en plus les fichiers Home/navigation/layout byte-identiques à HEAD, le CSS frozen comme préfixe exact et aucune surcharge globale non scopée des sélecteurs Home/Foundation. L'ancienne assertion de livraison exclusivement 26B était devenue fausse pour ce rollout global. Aucun invariant Home supprimé.
