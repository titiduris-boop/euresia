Un nouveau visiteur peut choisir un pseudo et commencer l’onboarding avec une session Supabase anonyme. Une session existante est réutilisée, avec le même UUID et la même progression ; les joueurs ayant terminé les étapes arrivent directement dans le jeu.

La sécurisation facultative utilise uniquement un e-mail vérifié, `updateUser` et un OTP, puis une reconnexion sans mot de passe avec `shouldCreateUser: false`. Aucun second compte n’est créé lors de la conversion. Google linking est reporté ; les connexions Google classiques restent présentes si activées.

Les connexions à un compte existant et la déconnexion avertissent avant de quitter une session anonyme. Annuler conserve le profil ; confirmer ne transfère aucun score, XP, ami ou historique. Les conflits de pseudo et d’e-mail n’authentifient ni ne fusionnent un autre utilisateur. Les callbacks de connexion sont également protégés contre un remplacement implicite.

Validation locale : nouveau test Auth, 32 suites de non-régression, lint, TypeScript et build réussis. Les 50 fiches historiques et la correction versionnée Culture G V2 sont préservées. L’audit RLS est effectué en lecture seule ; aucune migration ou donnée réelle n’est modifiée. Le workflow dédié rejoue Auth/PostgreSQL et le jeu complet sur des comptes permanent/anonymes, puis compare les UUID et leurs historiques, vérifie un e-mail réellement délivré et une connexion dans un second navigateur.

Livraison **preview uniquement**, feature flag désactivé par défaut. Une preview partageant le projet actif présente l’interface sans permettre création/conversion anonyme. La recette complète utilise un Supabase et une boîte mail éphémères GitHub Actions. Configuration SMTP/OTP, protections anti-abus et formulations de confidentialité sont à valider avant une publication distincte. Aucune fusion ou publication automatique demandée.

Rapport/configuration : `docs/auth/ANONYMOUS_PSEUDO_V1.md`. Audit : `ANONYMOUS_PSEUDO_RLS_AUDIT_V1.json`. Tests locaux : `ANONYMOUS_PSEUDO_REGRESSION_V1.json`.
