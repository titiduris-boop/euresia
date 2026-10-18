# Illustrations des 30 badges V1.4

Les 30 fichiers WebP individuels sont regroupés dans `EURESIA_BADGES_30_V14.zip` à la racine du dépôt. Ce ZIP est suivi dans Git et contient leur manifeste avec les identifiants, seuils et empreintes SHA-256.

`npm run badges:install` extrait les images ici et valide les 30 noms, les seuils, les empreintes ainsi que les dimensions WebP 768×768. L'extraction a lieu automatiquement avant `npm run build` et `npm run dev`. Les images extraites n'ont pas besoin d'être commitées séparément.

Dans `lib/profile/badges-v14.ts`, chaque nouvelle illustration est associée à `/brand/badges/profile-v14/<clé>.webp`. Les dix badges historiques de `profile-v1/` restent inchangés.

Ce lot est destiné à la release groupée V4.15 + UX V1.1–V1.4. Ne pas publier V1.4 isolément en production.
