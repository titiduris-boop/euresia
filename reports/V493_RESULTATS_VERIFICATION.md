# V4.9.3 — contrôles effectués avant remise du pack

**Environnement de préparation (distinct du PC utilisateur)**

- Syntaxe TypeScript/TSX des nouveaux modules, du composant modifié et des scripts : **PASS**.
- Vérification sémantique isolée des interfaces TypeScript (contrat V4.9.2) : **PASS**.
- Test de l'installateur `--check`, puis `--apply`, puis répétition `--apply` : **PASS**. Les anciens fichiers ne sont pas remplacés en bloc. Aucun écrit Supabase ni Git.
- Test du modèle interprétatif sur fixtures (zéro preuve, 1/40 répétée, spécialiste 1/7, généraliste 7/7, domaine non exploré, valeurs invalides, modèle incohérent, immutabilité) : **PASS**.
- Test de l'intégration V4.9.2 sur les 12 profils et chaque étape : **PASS dans un environnement isolé avec les vrais moteurs C4/C4.9.1 et des stubs pour V0.1/C3**. Il ne constitue **pas** une validation des modules V0.1/C3 du PC utilisateur.
- Régression V4.9.2 après correction du test `cacheComponents` : **PASS dans ce même environnement isolé**.

**Non vérifiés ici :** `npm run check:local` avec toutes les dépendances du dépôt local, build Next.js 16 complet, accès authentifié en navigateur et rendu 390/768/1440 px. Ces contrôles doivent être effectués sur le PC de développement avant commit.

**Bilan sécurité :** aucune requête, mutation, migration ou modification des formules de scoring n'est introduite par V4.9.3. Les données des 12 profils restent strictement synthétiques. La route conserve sa vérification d'autorisation serveur.
