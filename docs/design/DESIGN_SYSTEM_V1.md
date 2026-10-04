# Design System V1 — Checkpoint 26A

## Territoire et naming

PLAYFUL CULTURE : nostalgie scolaire × culture contemporaine × jeu moderne.
Ludique, curieux, moderne, coloré, intelligent, chaleureux, légèrement nostalgique,
premium dans l’exécution et accessible. Ni enfantin, cartoon, scolaire cliché,
geek/tryhard, élitiste, corporate, froid, ni casino mobile.

« Ce n'est pas un quiz où tu prouves ce que tu sais.
C'est un jeu où tu construis ce que tu sais. »

« Je visualise → je comprends → je joue → je progresse. »

Eurésia est le nom du produit. Les fondations sont indépendantes du naming.

- Logo : absent / différé.
- Naming final : Eurésia (identifiants ASCII : Euresia).
- Exploria : ancien candidat, non retenu.
- Handwritten font : différée.
- Interactive Brain asset : différé.

## Architecture couleur

TEINTE = DOMAINE. INTENSITÉ / LUMINOSITÉ = MAÎTRISE. VIOLET = MARQUE / ACTION.
Le violet n’est jamais un domaine. Les HEX sont centralisés dans `app/globals.css`.
Les alias HSL restent compatibles avec les classes Tailwind existantes et leurs opacités.

| Token | Avant | V0 |
| --- | --- | --- |
| `--brand-primary` | #7C3AED | #7C3AED |
| `--brand-hover` | absent | #8B5CF6 |
| `--domain-history` | #E76F68 | #F25F6D |
| `--domain-geography` | #4A8EDB | #3B82F6 |
| `--domain-science` | #4C9C70 | #34D399 |
| `--domain-arts-culture` | #D779A3 | #F472B6 |
| `--domain-economics` | #D99249 | #FB923C |
| `--domain-politics-institutions` | #D4B64A | #FACC15 |
| `--domain-sport` | #45AFAE | #22D3EE |

`--brand-action-hover` mélange 35 % du violet hover avec le violet principal afin
de préserver le contraste du texte blanc des boutons. Le violet hover pur reste
le token d’accent de référence. `--brand-link` utilise le violet principal en Light
et #A78BFA en Dark pour un lien lisible à petite taille. Les couleurs domaines sont décoratives : leurs
libellés utilisent le texte sémantique, pas une couleur de domaine sur fond clair.

## Modes et surfaces

Dark est le mode signature V0 et le mode initial de la preview. Le réglage produit
existant reste inchangé. Light évoque un carnet moderne, sans kraft ni beige lourd.
Les deux modes utilisent les mêmes composants.

| Fondation (`--foundation-*`) | Dark | Light |
| --- | --- | --- |
| background | #070B17 | #F7F5F0 |
| background-secondary | #0B1020 | #F0EDF7 |
| surface | #121827 | #FFFFFF |
| surface-elevated | #182033 | #F0EDF7 |
| border-color | #293247 | #E3DFEA |
| text-primary | #F8FAFC | #111827 |
| text-secondary | #AAB0BE | #667085 |
| text-weak | #727C91 | #667085 |

Les tokens existants `--background`, `--card`, `--foreground`, `--muted-foreground`,
`--border`, etc. sont les alias HSL correspondants. Les nouvelles classes
`bg-background-secondary`, `bg-elevated` et `text-text-weak` exposent les fondations.
Sur les surfaces Light secondaires/élevées, `--surface-muted-foreground` ajuste
le texte secondaire à #626B7F pour atteindre AA ; la référence #667085 reste
le token secondaire général. Les classes de surface appliquent cet ajustement.
Le texte faible est réservé aux métadonnées non essentielles : son contraste Dark
ne suffit pas pour du texte courant sur une surface élevée.

Dark : background → surface → surface élevée → bordure → lumière/couleur.
`--shadow-card` et `--shadow-elevated` donnent seulement un très léger relief en
Dark ; Light utilise des ombres diffuses à 4 % et 8 %.
`--glow-brand` (12 %) et `--glow-domain` (12 %) restent subtils et opt-in.
Les cards utilisent `--foundation-card-border-color`, mélange à 65 % de la bordure
avec du transparent, pour privilégier la hiérarchie des surfaces. Inputs, boutons
Outline et séparateurs conservent la bordure de référence.
Aucun glassmorphism ni néon agressif.

## Typographie

Plus Jakarta Sans conserve son intégration `next/font` dans `app/layout.tsx`.
Les classes typographiques `foundation-*` sont réutilisables et utilisées dans la preview.

| Rôle | Taille | Poids |
| --- | --- | --- |
| Display | 36px mobile, 48px puis 56px desktop | 800, tracking serré |
| H1 | 30px mobile, 36px desktop | 700 |
| H2 | 24px | 700 |
| H3 | 20px | 600 |
| Body | 16px, interligne 1.6 | 400 |
| Small | 14px, interligne 1.6 | 400 |
| Micro | 12px, interligne 1.5 | 400, méta uniquement |

## Formes et spacing

- `--radius-control` : 12px (Button, Input).
- `--radius-card` : 18px (Card).
- `--radius-hero` : 22px.
- `--radius-pill` : 9999px.

Le token historique `--radius` reste à 8px pour les composants hors périmètre.
Pas de nouvelle échelle spacing : Tailwind `px-5`, `p-5`/`p-6`, `gap-6`/`gap-8`.
Preview : padding mobile 20px, cartes 20–24px, sections 32px, contenu max-width 1024px.
Référence mobile : **390px**. Cibles de review : 320, 375, 390, 400 et 1440px.
Grilles adaptatives, texte repliable et boutons répartis sur plusieurs lignes.

## Primitives

Button conserve default, secondary, outline, ghost, destructive et link ainsi que
`asChild`. Tous les formats ont au moins 44px de hauteur ; icon fait 44×44px.
Le primaire est violet, le focus visible utilise ring et offset, le disabled est explicite.
Input : 44px minimum, texte 16px, surface card, placeholder secondaire,
focus violet et labels fournis par l’appelant. Card : radius 18px, bordure douce,
shadow-card, padding historique de 24px conservé.
Ces primitives et tokens partagés peuvent modifier l’apparence des écrans existants,
sans changement de leur composition ni de leur logique.

## Motion et intensité de maîtrise

`--motion-fast` = 140ms, `--motion-normal` = 220ms, `--motion-reward` = 600ms.
`--ease-standard` = cubic-bezier(0.2, 0, 0, 1).
Le contrôle utilise fast. Les autres durées sont posées pour les étapes suivantes.
`prefers-reduced-motion: reduce` neutralise transitions, animations et scroll animé.
Aucune animation reward n’est créée.

Convention opt-in : `.domain-intensity` avec `--domain-color: var(--domain-science)`
et `data-intensity="low|developing|consolidated|mastered"`.
L’enfant `.domain-intensity-mark` garde la couleur d’origine et reçoit une opacity
de 0.25 / 0.5 / 0.75 / 1 ; mastered ajoute un glow discret.
Le libellé ne change pas d’opacité. Pas de filtre ni de rotation de teinte.
Aucun calcul ou score métier ; aucune modification des états Mastery existants.
Les sélecteurs Home `data-strength` sont conservés.

## Accessibilité et preview locale

Focus clavier visible, contrôles natifs, labels reliés aux inputs, boutons de mode
avec `aria-pressed`, cible minimale 44px et libellés indépendants de la couleur.
Pas d’information importante à 11px. Le contraste des textes courants vise WCAG AA.

URL : **http://localhost:3000/dev/design-system** (`npm run dev`).
Le sélecteur Dark / Light / System n’agit que sur le conteneur de preview,
écoute les changements du système et ne persiste rien.
Une classe Light explicite permet aussi la review quand le thème global est Dark.
Le proxy laisse passer uniquement cette route exacte sans accès Supabase.
En production le composant serveur appelle `notFound()` avant de rendre la preview.

## Périmètre différé

Home, Mission, Brain, navigation, diagnostic et auth ne sont pas recomposés.
Answer, Feedback, KnowledgeRating, DomainCard complexe, Badge, avatar et illustrations
seront traités aux checkpoints suivants. Aucune API, migration, contenu éditorial,
XP, KR, Mastery ou League n’est modifié. Review humaine visuelle avant 26B.

## Vérifications

`npm run test:design-foundations-v1` vérifie les déclarations CSS via PostCSS,
les composants et la garde production via AST TypeScript, les cibles minimales,
les palettes exactes, les alias HSL, les contrastes de base et le périmètre Git.
Les tests Alpha et Learning Cards, lint, build et `git diff --check` complètent la validation.
