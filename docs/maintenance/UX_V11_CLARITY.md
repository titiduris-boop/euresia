# Eurésia — UX V1.1 Clarté (18 octobre 2026)

Branche `feat/ux-v11-clarity-home-brain-knowledge` construite sur V4.15 `2cb4cf9`. Aucun changement des règles de scoring, de mission, de révision ni des données Supabase.

- Accueil : « Une nouvelle découverte t'attend », KPI score/niveau/série rééquilibrés (score pleine largeur sur mobile), regroupement de l'accès au Cerveau avec les sept domaines, suppression du doublon visuel, bloc « Reprends ton apprentissage », CTA « Voir mes savoirs » et « Réviser maintenant ».
- Défi du jour : détails HTML natifs accessibles depuis la médaille obtenue et avant de jouer. Seuils issus de `summarizeExpressGameplayV2` : 7 réponses exactes Or ; 6 Argent ; 4–5 Bronze ; 0–3 aucune. Les points et ex aequo existants ne changent pas. Un départage au temps nécessite une spécification de mesure/équité séparée.
- Cerveau : titre et description condensés, illustration réduite, chaque domaine devient un vrai lien vers sa page détaillée en un seul clic ; retrait des boutons sans effet perceptible et de la modale de détails redondante. CTA « Explorer mes savoirs » visible en bas.
- Savoirs : filtres par état et par domaine cumulables par paramètres d'URL, domaines déduits des connaissances effectivement découvertes, état et date de rappel explicitement distingués. Aucun moteur de maîtrise modifié.
- Tests statiques `scripts/test-ux-v11-clarity.mts` intégrés au prebuild. Les tests de référence Accueil, Cerveau et Savoirs ont été adaptés aux nouvelles interactions et exécutés dans le prebuild Vercel, en conservant la vérification des règles métier.
- Production en cours initialement `457eff1` (V0.1). Aucun déploiement en production n'est autorisé par ce simple chantier UX. Prévisualisation via Vercel après build READY.

## Ajustement V1.1.1 : disposition du cerveau (retour joueur)

- Sur écran large, le cerveau coloré est à nouveau **au centre**, avec 3 cartes domaines à gauche, 3 à droite et Sport sous le cerveau, comme dans la version antérieure.
- Sur mobile/tablette, le cerveau reste compact au-dessus des cartes afin d'éviter les colonnes trop étroites.
- Les 7 cartes demeurent des liens directs : pas de modale, de clic inactif ou de changement des scores et données.
- Tests SSR et CSS renforcés pour figer la grille centrale et la navigation au clavier.

## V1.1.2 — Interaction lumineuse restaurée

- Régression reconnue : le passage des boutons/modal aux liens directs avait perdu `preview`/hover, alors que `BrainVisualV2` prenait déjà un `activeSlug`.
- Restauration sur les sept cartes : survol souris ou stylet = illumination temporaire de la couche du domaine et atténuation des six autres. Sortie = affichage global ; focus clavier = même aperçu, blur/Echap = reset ; toucher = navigation directe, pas de sélection collante.
- L'effet visuel a un minimum de lisibilité pendant le survol, y compris pour un domaine sans score. L'intensité calculée hors focus demeure inchangée, et le score V4 officiel n'est jamais recalculé par cet effet.
- Tests de non-régression des sept interactions, des liens, des sept calques, des positions desktop/mobile et des raccourcis clavier dans `scripts/test-brain-hover-v11.mts`, `test-brain-intensity-v3.mts`, `test-brain-design-v1.mts`.
