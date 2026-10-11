# Eurésia — Publication publique et mentions légales

Statut : PRÉPARATION / DRAFT. Ne pas fusionner avant validation factuelle et juridique.

## Confirmé par les coéditeurs (11/10/2026)
- [x] Titouan Petit et Mathis Cordero éditent Eurésia à titre personnel.
- [x] Email fourni pour les contacts et demandes RGPD : euresia_projet@gmail.com.
- [x] Politique confirmée : 12 mois après la dernière activité du joueur, pas après la création du compte.
- [x] Base du projet Supabase en eu-west-1 (Irlande) ; application hébergée par Vercel.
- [x] Pages /confidentialite et /mentions-legales ajoutées.
- [x] Routes publiques exactes sorties de la redirection vers /auth/login, avec tests de non-régression.
- [x] Aucune migration, altération RLS, modification des comptes ou purge Supabase.

## Points bloquants de conformité AVANT fusion/publication
- [ ] Statut non professionnel de l'édition et obligations relatives à l'adresse et au téléphone : confirmer l'application de l'article 1-1 de la LCEN (https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000049568614/2026-03-24).
- [ ] Désigner le directeur ou codirecteur de publication selon le régime réel.
- [ ] Vérifier que la boîte email de contact est fonctionnelle et consultée.
- [ ] Vérifier numéro de contact de l'hébergeur Vercel et autres coordonnées obligatoires.
- [ ] Formaliser la répartition de la responsabilité des traitements entre les deux personnes (article 26 du RGPD si coresponsabilité effective).
- [x] Point de départ : dernière connexion ou action volontaire dans le jeu avec un compte authentifié, sans compter les renouvellements automatiques de session.
- [ ] Mesurer de façon fiable l'activité dans Supabase (aucun champ last_activity_at disponible actuellement).
- [ ] Implémenter et tester la purge à 12 mois sans altérer les duels et classements des autres joueurs.
- [ ] Concevoir et tester la purge effective des données et du compte Supabase Auth, avec gestion sécurisée des clés étrangères, snapshots historiques, sauvegardes, journaux et procédure de reprise.
- [ ] Définir le traitement des demandes d'accès, de rectification et d'effacement (aucune interface de suppression automatique vérifiée).
- [ ] Fixer les conditions d'âge et de consentement parental si applicable.
- [ ] Vérifier les cookies, fournisseurs, transferts et protections hors EEE.
- [ ] Vérifier le mode gratuit/non professionnel et les conditions d'utilisation du plan Vercel.

## Recette technique
- [ ] Page / en navigation privée : accès sans compte, lisibilité, liens inscription/connexion.
- [ ] /mentions-legales et /confidentialite : accessibles sans session Supabase.
- [ ] Après authentification : /protected, missions, défi quotidien et duels inchangés.
- [ ] Tous les sous-chemins /protected et /api restent protégés par le proxy.
- [ ] CI lint, TypeScript, tests de routage et Vercel Preview verts.
- [ ] Tests manuels mobile, tablette, bureau, navigation clavier, thèmes, contrastes.
- [ ] Ne retirer la mention « Brouillon » qu'après approbation des informations.

## Sources
- https://www.cnil.fr/fr/passer-laction/les-durees-de-conservation-des-donnees
- https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000049568614/2026-03-24
- https://vercel.com/legal/privacy-notice

Ce document reste une checklist technique et éditoriale, non un avis juridique.
