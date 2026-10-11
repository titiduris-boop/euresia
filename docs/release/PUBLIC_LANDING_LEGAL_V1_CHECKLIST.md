# Eurésia — Page d'accueil publique et pages juridiques

Statut : BROUILLON. Ne pas fusionner sans validation des mentions légales.

## Périmètre
- Accueil public présentant le jeu, ses 300 connaissances, 900 questions et 7 domaines.
- Pages /mentions-legales et /confidentialite accessibles sans authentification.
- Liens depuis l'inscription, les pages de connexion et le menu utilisateur.
- Aucun changement Supabase, aucune migration et aucun changement du fonctionnement des comptes.

## Informations obligatoires à compléter
- [ ] Identité et statut de l'éditeur ; confirmer si l'anonymat public d'un éditeur non professionnel est applicable et si les obligations envers l'hébergeur sont remplies.
- [ ] Directeur de la publication et informations de contact.
- [ ] Email public opérationnel et email d'exercice des droits RGPD.
- [ ] Responsable du traitement des données.
- [ ] Informations légales de l'hébergeur, notamment son téléphone, à confirmer.
- [ ] Politique de durée de conservation : compte, progression, journaux, sauvegardes et inactivité.
- [ ] Processus effectif d'accès, de rectification et d'effacement des données.
- [ ] Conditions d'utilisation du jeu par les mineurs et, si nécessaire, procédure parentale.
- [ ] Audit des cookies et scripts réellement chargés en production.
- [ ] Validation des bases légales, sous-traitants et transferts hors EEE.
- [ ] Retirer les avertissements de brouillon après revue juridique et validation factuelle.

## Tests à réaliser
- [ ] Route / visible sans session Vercel ou Supabase (navigation privée).
- [ ] Liens de création de compte et connexion fonctionnels.
- [ ] Pages juridiques accessibles sans authentification.
- [ ] Liens accessibles depuis login, signup et menu utilisateur.
- [ ] Parcours de jeu existant inchangé.
- [ ] Responsive mobile, contraste, clavier et thèmes.
- [ ] Lint et build Vercel en succès.

## Références
- https://www.cnil.fr/fr/conformite-rgpd-information-des-personnes-et-transparence
- https://www.cnil.fr/fr/passer-laction/les-durees-de-conservation-des-donnees
- https://www.cnil.fr/fr/cookies-et-autres-traceurs/que-dit-la-loi
- https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000801164/
- https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq
- https://vercel.com/legal/privacy-notice

Ce document ne vaut pas avis juridique ni autorisation de mise en production.
