# Eurésia — Passation du sprint « Jouer avec un pseudo »

État du **13 octobre 2026**, livraison en preview uniquement. Reprendre sur `feat/anonymous-pseudo-onboarding-v1` après vérification de Git ; le code de production `main` n’a pas été modifié par ce sprint.

## Livraison

- [PR #65](https://github.com/titiduris-boop/euresia/pull/65), ouverte en Draft, aucune fusion.
- [Preview finale](https://euresia-qg9hkii9y-titiduris-5419.vercel.app), READY et protégée par Vercel.
- Source du code validé : `966a3154d75f25c4e173667018a6962fbcbf8c74` ; les commits de preuves suivants conservent cet arbre applicatif.
- Base de la fonctionnalité et code utilisé pour créer le compte ancien témoin : `733861cf11121c4fe1b68b7bb75d92ebe9ecf843`.
- [Rapport technique/configuration](ANONYMOUS_PSEUDO_V1.md), [preuves CI](ANONYMOUS_PSEUDO_ACCEPTANCE_V1.json), [audit RLS](ANONYMOUS_PSEUDO_RLS_AUDIT_V1.json).

La preview permet de vérifier l’interface mais bloque création et conversion anonyme lorsqu’elle partage le projet Supabase actif. Les opérations complètes ont réussi dans Supabase/SMTP éphémères GitHub Actions. Une preview interactive demande un backend de test indépendant ; aucune branche Supabase facturée n’est créée.

## Décisions conservées

Google linking est reporté. Le Google OAuth classique reste présent et conditionné à son réglage existant ; le fournisseur actif était désactivé lors du contrôle public. La conversion utilise un e-mail vérifié et conserve le même UUID : `updateUser`, vrai OTP `email_change`, vérification isolée de l’identité puis installation de la session officielle. La reconnexion utilise le lien e-mail avec `shouldCreateUser: false`. Aucun `signUp` pour convertir, aucune fusion ou copie de progression entre joueurs.

Les sessions existantes sont réutilisées. Un pseudo pris n’authentifie jamais son propriétaire. Les comptes ayant terminé l’onboarding et le diagnostic vont directement au jeu. Les connexions e-mail/mot de passe continuent avec le mode anonyme désactivé. Une session anonyme reçoit une confirmation avant connexion à un autre compte ou déconnexion ; annuler conserve le profil. Les callbacks protègent aussi les liens ouverts dans un navigateur anonyme.

## Validation réellement exécutée

- Nouveau test Auth, 32 suites locales de non-régression, lint, TypeScript et build réussis.
- Code de production original servi dans la recette pour créer un compte permanent, puis nouveau code servi sur le même backend isolé : données conservées.
- Jeu complet permanent et anonyme : diagnostic, mission trois formats, progression/XP, défis, amis, duels, badges, mobile.
- 13 scénarios complémentaires réussis : UUID, navigateur rouvert, collisions et double clic, RLS entre deux anonymes, annulation/confirmation du changement de compte, conflit e-mail, code réel et interruption, reconnexion sur un second navigateur, mode désactivé, profil sécurisé.
- Auth/pseudos PostgreSQL et diagnostics PostgreSQL passent en CI. Docker est indisponible sur le poste local ; les tests Docker locaux ne sont pas déclarés exécutés.
- Les fingerprints gardent tous les champs de scores, compteurs et événements ; seul `player_reward_state_v1.updated_at`, actualisé par la lecture existante des récompenses, est exclu explicitement.
- Six pages de la preview vérifiées sur mobile et ordinateur, aucune erreur JavaScript, protection Vercel conservée. Aucun test joueur sur le projet actif.

## Fichiers et invariants

Les ajouts sont sous `lib/auth/anonymous-*`, `lib/supabase/transient-auth-v1.ts`, les composants de démarrage/sécurisation/confirmation, `/start`, `/auth/secure-profile`, `/auth/email-login` et `/auth/confirm-switch`. Les formulaires classiques, callbacks, menu de déconnexion, CTA et profil sont adaptés. La confidentialité est actualisée comme document préparatoire. Les tests et `anonymous-auth-v1.yml` utilisent un stack local éphémère et un template SMTP dédié.

Aucune migration SQL nouvelle n’est nécessaire. `20261013080035_interaction_catalog_versions_v2.sql`, les 900 questions, les bonnes réponses, le correcteur et les historiques Culture G V2 restent inchangés. Aucune opération Supabase de production, modification de score réel, suppression de profil, publication Vercel production ou nettoyage automatique n’est réalisée.

## Suite avant une publication distincte

1. Examiner la PR et les formulaires avec les responsables du projet ; approuver les formulations de confidentialité et les points légaux existants.
2. Pour une recette interactive hébergée, configurer un projet de test indépendant avec ses propres clés, Anonymous Auth, manual linking, confirmation e-mail, template à six chiffres et URL de retour autorisées.
3. Vérifier SMTP, délivrabilité, protections et limites anti-abus. Le client accepte un `captchaToken`, mais aucun widget CAPTCHA externe complet n’est livré ou revendiqué ; son intégration est requise avant d’activer un CAPTCHA global sans casser les connexions classiques.
4. Demander l’accord de publication puis suivre une procédure contrôlée. Ne pas modifier les réglages Auth ou la production sous prétexte que la preview est READY.

Ne pas rejouer la migration ou la publication Culture G V2 ; ne pas désactiver `requires_versioned_writes`. La production actuelle utilise déjà cette protection. Vérifier l’état réel des branches et conserver tout travail ajouté après cette photographie.
