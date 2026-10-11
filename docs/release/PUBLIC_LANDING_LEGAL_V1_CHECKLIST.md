# Eurésia — Publication publique et mentions légales

Statut au 11 octobre 2026 : **PR #59 fusionnée, vitrine et pages déployées en production**, mais plusieurs formalités juridiques et traitements techniques restent à finaliser. Les pages publiées affichent donc encore leur caractère préparatoire. Cette checklist continue de servir de suivi, sans constituer une validation juridique.

## Informations confirmées par le porteur du projet

- [x] Titouan Petit et Mathis Cordero coéditent Eurésia en nom propre, sans structure juridique dédiée.
- [x] L'activité est actuellement non commerciale ; une monétisation pourra éventuellement être étudiée plus tard.
- [x] L'adresse de contact et de demandes de données est **euresia.projet@gmail.com** ; son fonctionnement et son suivi ont été confirmés par le porteur du projet.
- [x] Les éditeurs souhaitent protéger leurs adresses et numéros de téléphone privés.
- [x] Mathis Cordero est désigné directeur de la publication par les coéditeurs ; Titouan Petit et Mathis Cordero restent tous deux coéditeurs.
- [x] Les deux personnes déterminent conjointement les finalités et moyens des traitements. Un accord écrit au sens de l'article 26 du RGPD reste à finaliser.
- [x] Eurésia est destiné à tous les âges, y compris aux mineurs. Le mécanisme technique d'inscription et de consentement parental n'est pas encore validé.
- [x] Objectif de conservation : 12 mois après dernière connexion ou action volontaire dans le jeu, sans compter le rafraîchissement automatique de session.
- [x] Supabase est configuré pour la base principale en Irlande (eu-west-1) ; Vercel héberge l'application.
- [x] Les deux pages légales existent et le code prévoit leur accès sans session joueur.
- [x] Aucune migration, modification des comptes Supabase ou purge ne fait partie de ce lot.

## Points bloquants pour une publication définitive

- [ ] **Protection des coordonnées :** confirmer l'application de l'article 1-1 II de la LCEN à cette édition non professionnelle. Fournir directement à l'hébergeur les éléments d'identification requis pour les deux personnes, sans jamais les inscrire dans le dépôt GitHub, et vérifier leur prise en compte.
- [ ] **Hébergement :** vérifier le numéro officiel de Vercel à mentionner et les éventuelles coordonnées requises pour le stockage chez Supabase ; ne pas utiliser de numéro trouvé sans confirmation.
- [ ] **RGPD conjoint :** formaliser par écrit le partage des responsabilités (information, réponses aux droits, sécurité, incidents) et mettre ses grandes lignes à disposition des joueurs.
- [ ] **Exercice des droits :** définir un processus pour recevoir, authentifier lorsque nécessaire, traiter et suivre les demandes de données, y compris l'effacement, sans casser les duels et classements des autres joueurs.
- [ ] **Tous âges :** vérifier les modalités d'inscription, la capacité des mineurs, la protection des fonctions sociales et les bases légales. Pour les traitements de moins de 15 ans fondés sur leur consentement en France, prévoir l'accord conjoint enfant/titulaire de l'autorité parentale quand nécessaire. Aucun mécanisme d'âge/consentement n'a été démontré.
- [ ] **Prestataires et traceurs :** contrôler cookies effectivement présents, sous-traitants, garanties des transferts hors EEE et exactitude des bases légales de traitement.
- [ ] **Plan Vercel :** confirmer que le plan Hobby respecte l'usage personnel, non commercial actuel. Réévaluer le plan et les mentions avant toute monétisation.
- [ ] **Conservation :** l'objectif 12 mois n'est pas encore appliqué automatiquement. Définir le suivi fiable de l'activité, les durées des sauvegardes/logs et une procédure d'effacement sûre avant de promettre son application effective ; ne pas activer de purge sans autorisation distincte.
- [ ] **Approbation :** faire valider la rédaction finale et retirer les marqueurs « Version de préparation » uniquement une fois les informations et dispositifs vérifiés.

## Recette technique

- [ ] Ouvrir `/`, `/mentions-legales` et `/confidentialite` sans compte joueur et vérifier leurs liens.
- [ ] Vérifier que le footer et les pages utilisent `euresia.projet@gmail.com` (jamais l'ancienne adresse).
- [ ] Vérifier, connecté, le pseudo dans le header de la vitrine, le clic sur le logo vers `/` et le retour vers `/jeu`.
- [ ] Tester les anciennes routes `/protected/...`, leurs redirections vers `/jeu/...`, les parcours authentifiés et le blocage des API privées.
- [ ] Recetter la page d'accueil sur mobile et desktop, les missions, les duels, le classement, le défi quotidien et le badge « Disponible ».
- [ ] Vérifier lint, TypeScript, tests GitHub et le dernier build de prévisualisation Vercel sur le même commit.
- [x] Publication de la PR #59 autorisée et déployée sur `main` le 11 octobre 2026 (commit `2908db8b`) ; aucune purge ou modification des comptes Supabase dans ce lot.

## Références utilisées pour la rédaction

- LCEN, article 1-1 : https://www.legifrance.gouv.fr/codes/id/LEGISCTA000006089778
- Loi du 29 juillet 1982, article 93-2 : https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000033971722/
- CNIL, responsables conjoints / article 26 : https://www.cnil.fr/fr/rgpd-comment-bien-identifier-son-role
- CNIL, consentement des moins de 15 ans : https://www.cnil.fr/fr/recommandation-4-rechercher-le-consentement-dun-parent-pour-les-mineurs-de-moins-de-15-ans
- Vercel, conditions du plan Hobby : https://vercel.com/legal/terms
- Vercel, coordonnées légales : https://vercel.com/legal/privacy-notice

Document de travail ; ne constitue pas un avis juridique.
