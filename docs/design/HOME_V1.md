# Home V1 — Checkpoint 26B

« Je visualise → je comprends → je joue → je progresse. »

## Hiérarchie

Avant : une colonne de cartes standard, KR puis domaines puis attention et progression.
Après : wordmark texte discret, titre fort, session prioritaire, KR visible, sept domaines,
teaser Brain secondaire, attention compacte, progression joueur. Un seul bouton primaire :
Jouer ou Reprendre ma session. Les quatre destinations progression, Brain, connaissances
et ligue restent des liens secondaires, sans seconde navigation globale.

## Domaines et pictogrammes

`DomainIconV1` reçoit le slug réel du modèle. Tous les pictogrammes sont décoratifs ;
le nom reste en texte. Aucun emoji domaine, PNG ou SVG propriétaire.

| Domaine / slug | Lucide |
| --- | --- |
| Histoire / history | ScrollText |
| Géographie / geography | Globe2 |
| Sciences / science | FlaskConical |
| Arts & Culture / arts-culture | Palette |
| Économie / economics | ChartNoAxesColumnIncreasing |
| Politique & Institutions / politics-institutions | Landmark |
| Sport / sport | Trophy |

Tuile 32px dans Home, rayon control, pictogramme 18px (mapping Lucide inchangé). `--domain-color` référence directement
les tokens 26A : couleur pleine pour l’icône, mélange à 14% avec la surface pour la tuile.
Les HEX restent exclusivement dans la palette. Les libellés et chiffres utilisent les
couleurs de texte sémantiques pour conserver leur contraste en Light et Dark.
La surface et le petit trait reprennent `getHomeDomainAppearance` : unseen, developing,
consolidated. Le trait est décoratif, de longueur fixe ; aucun pourcentage KR inventé,
aucune jauge KR, aucune valeur Mastery ou Confidence affichée.

## Mobile et desktop

Référence 390 × 844, padding latéral 16px. Une colonne ; domaines en deux colonnes,
nom long sur deux lignes, stats attention en 2×2. Sections espacées de 20px.
Contrôles : 320, 375, 390, 400, 768 et 1440px, Light et Dark. Actions au moins 44px,
bouton session 44px, focus Foundation conservé. H1 30px mobile / 44px desktop.
À partir de 1024px : session + KR en 60/40, domaines en quatre colonnes,
teaser transversal, attention + XP en 50/50. Largeur maximale 1240px, sections
espacées de 24px, cartes à hauteur de contenu sans CTA poussé artificiellement en bas.
L'ordre DOM des sections et tous les calculs restent identiques.

Navigation : cinq destinations inchangées. Barre mobile fixe en bas, 64px + safe area,
icônes 19px, labels 10px, surface card discrète. Le layout protégé réserve 64px + safe
area après son footer. Dès 1024px, navigation en haut, contrôles 44px et labels 14px.
Le fallback Suspense utilise la même présentation. Actif violet, inactif muted.

## Trois informations distinctes

- Knowledge Rating : niveau de culture, statut et delta existants, chiffre dominant.
- XP : progression joueur, niveau et progression native selon les seuils existants.
- Streak : régularité, nombre de jours et dernière activité existants.

Attention : compteurs à revoir, fragiles, en apprentissage et maîtrisées. Les états
peuvent se recouvrir ; une connaissance maîtrisée peut aussi être à revoir.
La session conserve intégralement son action, ses erreurs et sa reprise existantes.
Aucun fetch ajouté. Zap identifie la session, Brain identifie seulement le lien existant.
Glow violet statique discret ; transitions de contrôles 26A, reduced-motion conservé.

## Différé et review

Mission 26C et Brain produit 26D restent différés jusqu’à review humaine.
Aucun changement moteur, modèle, Supabase, contenu ou migration.
Checkpoint 26B reste en review visuelle. Aucun commit ni push.

`test:home-design-v1` contrôle le rendu réel, les mappings, les deux états session,
les liens, les tokens, la densité, le périmètre et l'action métier byte-identique.
Le parcours Alpha vérifie les destinations exactes, les cinq mappings Lucide,
l'état actif des routes imbriquées et les comportements du launcher.
Les assertions Foundation 26A sont conservées ; seul le périmètre autorisé est étendu.

## Pass de densité produit — seconde review

Mesures Chromium sur les vrais composants avec profil fixture, Light et Dark :

| Élément | 390 × 844 | 1440px |
| --- | ---: | ---: |
| Header | 85px | 105px |
| Session | 208px | 191px |
| KR | 181px | 197px |
| Domaine | 120–123px | 163px |
| Brain teaser | 64px | 64px |
| Attention | 211px | 230px |
| XP / niveau / streak | 188px | 216px |
| Home, hors navigation et footer | 1642px | 1118px |

La Home précédente mesurée à 2034px sur mobile est réduite de 19,3% ; desktop,
1624px → 1118px (−31,2%). La réduction mobile reste inférieure à la cible globale
25–30%, avec les sept domaines, tous les indicateurs et les cibles tactiles conservés.
La navigation quitte le haut sur mobile. Le sous-titre redondant de session reste
accessible aux lecteurs d'écran ; le message de reprise reste affiché en 12px.

Les douze combinaisons largeur/thème passent sans débordement ni cible sous 44px.
Captures locales : `/tmp/home-density-390-light.png`, `/tmp/home-density-390-dark.png`.
Ces fixtures ne remplacent pas la review du profil connecté.
