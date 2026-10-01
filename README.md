# Culture Point G

Culture Point G est une application de culture générale gamifiée construite avec Next.js et Supabase.

## Stack

- Next.js / React / TypeScript
- Supabase Auth + PostgreSQL
- Tailwind CSS + shadcn/ui
- Tests Node/TypeScript
- PostgreSQL Docker pour les tests d'invariants critiques

## Développement local

1. Copier `.env.example` vers `.env.local`.
2. Renseigner les variables Supabase nécessaires.
3. Installer les dépendances :

```bash
npm ci
```

4. Lancer l'application :

```bash
npm run dev
```

## Validation

Avant merge d'un chantier technique :

```bash
npm run lint
npm run build
npm run test:session-engine
npm run test:player-progression-v1
npm run test:weekly-leagues-v1
npm run test:auth-public-identity-v1
```

## Supabase

Les migrations sont versionnées dans `supabase/migrations/`.

Une migration déjà appliquée ne doit pas être modifiée. Toute évolution du schéma doit passer par une nouvelle migration.

## Documentation technique

- `docs/session-engine-v1.md`
- `docs/player-progression-v1.md`
- `docs/weekly-leagues-v1.md`
- `docs/auth-public-identity-v1.md`
- `docs/content/CONTENT_MODEL_V1.md`

## État du produit

Les fondations suivantes sont actuellement versionnées et protégées par leurs suites de tests dédiées :

- Session Engine V1
- Player Progression V1
- Weekly Leagues V1
- Auth & Public Identity V1

Google OAuth est implémenté mais reste masqué par défaut tant que le provider n'est pas configuré.
