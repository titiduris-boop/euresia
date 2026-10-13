# Eurésia — Plan de publication pseudo V1, budget supplémentaire zéro

Décision utilisateur du **13 octobre 2026** : **aucune dépense supplémentaire, aucune création d'un second projet ou d'une branche Supabase payante, aucune preview interactive nécessitant un backend hébergé indépendant**. Ce document remplace le plan de recette hébergée précédent. Il n'autorise pas la fusion ou la publication en production.

## 1. État connu et périmètre

- [PR #65](https://github.com/titiduris-boop/euresia/pull/65) : `feat/anonymous-pseudo-onboarding-v1` vers `main`, actuellement **Draft**.
- Dernière base production connue : `733861cf11121c4fe1b68b7bb75d92ebe9ecf843`. Toujours contrôler les SHA avant une future mise en service.
- [Preview interface](https://euresia-qg9hkii9y-titiduris-5419.vercel.app/) : vérifiée sur mobile/desktop, **création et conversion anonyme volontairement bloquées** tant qu'elle est reliée au Supabase actif.
- Supabase actuellement actif : `ishxjyxupdjooiundlfq`. Il contient de véritables joueurs ; ne jamais l'utiliser comme backend de test de la PR.
- Vérification de l'espace Supabase : un seul projet, aucune branche de développement. **Ne pas en créer**.
- Vercel : l'accès connecteur à l'équipe `titiduris-5419` renvoie `403`. Rétablir les droits existants si une opération est requise, **sans nouvel abonnement**.

Le chantier fournit déjà le démarrage sans e-mail, la session anonyme par UUID, l'OTP pour sécuriser ultérieurement un profil par e-mail vérifié, la conservation des comptes permanents et les confirmations avant changement de compte. Google linking reste reporté.

## 2. Stratégie de vérification sans infrastructure supplémentaire

**Ne pas créer de second Supabase, ne pas configurer de branche payante, ni ajouter de service de preview ou de SMTP payant.**

Réutiliser **uniquement** les preuves existantes :

- 32 suites locales validées, TypeScript, lint et build validés selon la passation.
- [Recette isolée GitHub Actions réussie](https://github.com/titiduris-boop/euresia/actions/runs/38451175881) sur stack Supabase/PostgreSQL et e-mails temporaires : scénario ancien compte, nouveau compte anonyme, même UUID à la conversion, reconnexion sur un autre navigateur, 13 cas de compatibilité/RLS.
- La prévisualisation Vercel est **UI-only** ; ne jamais la débloquer pour pointer vers le Supabase actif.
- Avant publication, **vérifier le statut final de tous les checks sur le dernier SHA**, sans relancer inutilement des workflows. Rester dans les quotas des ressources gratuites existantes ; si un nouveau test ou une action est facturable, arrêter et signaler.

Ces preuves ne remplacent **pas** une recette interactive hébergée : il subsiste un risque d'écart de configuration entre l'environnement isolé et Supabase Auth en production. Le mentionner explicitement dans le bilan de validation.

## 3. Travaux préparatoires sans frais

1. Relire la PR #65 et les preuves de tests, examiner les écarts et confirmer l'absence de régression.
2. Vérifier, **sans les modifier**, les réglages actuels Supabase Auth : anonymous sign-in, email confirmation, OTP, template de modification d'e-mail, URL de retour, rate limits, sécurité RLS.
3. Examiner les possibilités **réellement gratuites** d'envoi SMTP et de protection anti-bot ; **aucun essai payant ou offre avec facturation automatique**. Ne pas présumer qu'un fournisseur restera gratuit ou que son quota suffira.
4. Le problème d'inscription déjà constaté : `429 over_email_send_rate_limit`. Il persistera pour les inscriptions classiques et pour la sécurisation par e-mail tant qu'un service d'envoi fiable n'est pas disponible. Le pseudo anonyme n'exige pas d'e-mail *au début*, mais il ne corrige pas le mail.
5. Si la délivrabilité des e-mails n'est pas utilisable avec les ressources gratuites retenues, **ne pas annoncer une récupération e-mail fonctionnelle**. Soit différer sa mise en service, soit reporter la publication complète jusqu'au choix d'une solution adaptée.
6. Valider les textes de confidentialité et le parcours pour les mineurs avant ouverture aux testeurs.
7. Ne pas modifier la migration `20261013080035_interaction_catalog_versions_v2.sql`, les 900 questions Culture G V2 ni les anciens UUID, scores et historiques.

## 4. Publication graduelle envisagée (avec accord distinct)

Cette décision sur le budget **n'est pas un feu vert de production**. Avant publication, obtenir la validation de l'utilisateur pour les modifications d'Auth sur le Supabase actif et la fusion de la PR #65.

1. Exiger tous les checks requis verts sur le commit de publication.
2. Préparer un rollback et vérifier une sauvegarde adéquate des données actives, sans détruire les nouveaux comptes ni restaurer brutalement toute la base.
3. Déployer le **code compatible** avec l'option `ANONYMOUS_PLAY_ENABLED=0` dans un premier temps. Les comptes permanents doivent fonctionner inchangés.
4. Sur validation des points Auth/sécurité/délivrabilité, activer l'authentification anonyme de Supabase puis `ANONYMOUS_PLAY_ENABLED=1` pour une **ouverture limitée**.
5. Faire alors un test de fumée très restreint en conditions réelles sur le **service publié**, et uniquement après accord explicite de l'utilisateur : pseudo neuf, même session après rechargement, progression, contrôles RLS et conversion e-mail si SMTP opérationnel. L'absence de backend de test indépendant signifie que cette étape implique un risque résiduel sur le service actif.
6. Observer les logs Auth (notamment `429`), erreurs UI, créations multiples, et parcours des vrais comptes. Ne jamais enregistrer d'OTP, cookie ou secret dans les preuves.
7. En cas de problème, désactiver **les nouvelles créations** avec `ANONYMOUS_PLAY_ENABLED=0` sans supprimer les profils déjà créés. Conserver du code capable de gérer les sessions anonymes préexistantes, même pendant le rollback.

**Ne pas simplement désactiver le fournisseur Supabase Anonymous Auth** une fois des comptes créés : cela risquerait de compromettre leurs parcours existants.

## 5. Points de non-publication

- SMTP/e-mail non fonctionnel alors que la sécurisation e-mail est annoncée comme disponible.
- CI critique rouge, erreur RLS, usurpation possible, UUID modifié, perte de progression, régression compte permanent.
- Rollback incapable de préserver les profils déjà créés.
- Configuration Auth inconnue ou incohérente avec les tests.
- Dépense requise sans accord (l'utilisateur a posé une règle **zéro dépense supplémentaire**).

Aucun contournement des protections ni aucune modification de production sous prétexte que l'utilisateur refuse un backend de recette payant.

## 6. Après le chantier Auth

Après validation et ouverture maîtrisée du mode pseudo : traiter le message d'inscription et le quota SMTP, la distinction « Je ne sais pas » / mauvaise réponse dans le diagnostic, l'affichage de la réponse attendue, les étapes inutiles de fin de diagnostic et la cohérence des thèmes clairs/sombres sur mobile.

**Résumé : zéro backend hébergé de recette, zéro ressource payante créée, CI isolée existante conservée, preview en lecture seule, production inchangée tant qu'une mise en service contrôlée n'est pas expressément autorisée.**
