# Eurésia

**Eurésia** est un jeu web de culture générale : découvrir, comprendre, réactiver et relever des défis autour de sept domaines de connaissance.

**Site public :** https://euresia.vercel.app  
**Hébergement applicatif :** Vercel  
**Base et authentification :** Supabase (PostgreSQL / Auth ; base principale `eu-west-1`, Irlande)

## Fonctionnalités

- Présentation publique et création / connexion de compte avec pseudonyme.
- Parcours d'accueil et diagnostic initial simplifié.
- Catalogue de **300 connaissances canoniques** (JSON approuvés sous `content/nodes/`) et missions d'apprentissage.
- Missions avec découverte, compréhension, réactivation et challenge ; séances express et révisions.
- Profil, progression, cerveau par domaine, badges, XP et séries d'activité.
- Amis, duels, ligues et défi quotidien avec classements.
- Mentions légales et confidentialité accessibles sans compte (`/mentions-legales`, `/confidentialite`). **Certains engagements juridiques/techniques restent en préparation : voir la checklist de publication**.

## Stack et architecture

- Next.js (App Router), React, TypeScript, Tailwind CSS.
- Supabase Auth, RLS et PostgreSQL ; migrations historiques versionnées sous `supabase/migrations/`.
- Vercel pour les déploiements Git.
- Node.js pour les validations et les suites de tests ; Docker / PostgreSQL 17 pour les tests d'intégration.

### Routes à connaître

- `/` : vitrine publique, avec reconnaissance du compte connecté.
- `/jeu` et `/jeu/...` : URLs joueur canoniques ; les pages internes restent physiquement sous `app/protected/` avec redirections/réécritures Next.js. **Ne pas retirer `app/protected/` en pensant qu'il est devenu inutile.**
- `/auth/...` : connexion, inscription et retours d'authentification.
- `/mentions-legales`, `/confidentialite` : pages publiques.

## Développement local

Pré-requis : Node.js compatible avec le projet, npm, accès à un projet Supabase de développement. Docker est nécessaire seulement pour certains tests PostgreSQL.

```bash
cp .env.example .env.local
# Compléter .env.local localement : URL Supabase, clé publique et clé serveur uniquement si nécessaire.
npm ci
npm run dev
```

Ne jamais versionner `.env.local` ni divulguer de clé serveur. En cas d'opération sur des comptes ou données, privilégier un projet Supabase de test.

## Contrôles avant PR et fusion

```bash
npm ci
npm run lint
npx tsc --noEmit
npm run build
npm run test:auth-public-identity-v1
npm run test:player-progression-v1
npm run test:friends-v1
npm run test:duels-v1
npm run test:daily-challenge-v1
```

Les suites agrégées `test:friends-v1`, `test:duels-v1` et `test:auth-public-identity-v1` peuvent dépendre de Docker / PostgreSQL. Exécuter aussi les suites ciblées des fonctions modifiées, notamment `test:daily-challenge-postgres-v1` et `test:diagnostic-postgres-v1-6` pour les changements SQL.

Les workflows dans `.github/workflows/` assurent des validations ciblées, mais ne remplacent pas une recette sur la prévisualisation Vercel.

## Contenu et données — règles de sécurité

- `content/nodes/` et `content/trainable-knowledge-catalog-v1.json` : données éditoriales canoniques ; ne pas supprimer de fiches sans revue.
- `supabase/migrations/` : **ne jamais modifier ni supprimer une migration déjà appliquée**.
- Les 20 anciennes fiches conservées en base pour les historiques joueurs ne doivent pas être purgées lors d'un rangement du dépôt.
- Les scripts de synchronisation `scripts/import-*.mjs` et `scripts/sync-missions.mjs` ont des modes susceptibles d'écrire dans Supabase. Ne pas lancer `--sync` ni d'import sur production sans plan distinct.
- Préserver l'identité des joueurs, la progression, les duels, les classements et les URLs historiques.

## Documentation

- `docs/release/` : préparation de publication et chantiers juridiques à finaliser.
- `docs/content/` : modèle et revue des connaissances, dont les décisions éditoriales.
- `docs/maintenance/` : audits et plans de nettoyage du dépôt.
- `docs/archive/` : instantanés anciens déplacés hors des dossiers actifs **sans perte des objets Git**.
- `docs/design/` : éléments de design et guides associés.

Le dépôt utilise des branches thématiques et des PR avant fusion dans `main`. La production suit `main`. Ne pas supprimer des branches portant encore du travail non intégré ni forcer l'historique Git.
