# EURÉSIA V4.9.2 - Laboratoire de scoring compare (local / experimental)

## Etat / objectifs

Le projet utilise actuellement le KR V0.1 pour les utilisateurs. Les candidats V4 (C3, C4 protegee, C4.9.1) ne sont pas actifs pour les joueurs. V4.8 offre un laboratoire d'observation de missions reelles en lecture seule. V4.9.2 est **une nouvelle route de laboratoire privee, reservee aux administrateurs**.

Objectifs :

- Comparer V0.1, C3, C4 protegee et C4.9.1 sur des sequences de reponses **strictement synthetiques et identiques**.
- Visualiser les trajectoires globales et par domaine, ainsi que la fiabilite distincte.
- Simuler des instantanes **avant/apres une mission fictive de 1 a 3 questions**, sans pretendre connaitre un etat passe reel.
- Expliquer les repetitions, les caps et les suggestions pedagogiques a des fins de demonstration.
- Preserver les contrats du labo V4.7 premium, du chargeur V4.8 et du scoring historique.

## Parcours et fichiers

- `/admin/v4-lab/scoring` = route **supplementaire**, aucune modification de `/admin/v4-lab` ou `/admin/v4-lab/mission`.
- `page.tsx` appelle `await requireAdminV1()` **avant** `buildScoringLabV492()`, force la generation dynamique et interdit l'indexation.
- Le calcul est cote serveur, sur des fixtures statiques ; le composant client recoit uniquement des agregats synthetiques.
- Aucune dependance au service-role, a Supabase ou a une API d'ecriture dans les fichiers ajoutes.
- Les 12 profils reproduisent les regles du script `compare-v4-candidate-4.mts` deja valide : ordre, difficultes, formats, contextes, repetitions et dates deterministes.
- Chaque etape inclut un sous-ensemble de 3 tentatives maximum (derniere etape potentiellement incomplete).

## Calcul

V0.1 et C3 : les tentatives artificielles sont reconstruites en etat de connaissance via `rebuildKnowledgeStateV0` puis passees a leur calculateur original. Le C4 protege et le profil V4.9.1 recalculent leur theta directement sur ces memes tentatives.

Les instantanes sont calcules a chaque prefixe de parcours, sans persistance. Le graphique represente l'evolution du score, pas une preuve de validite scientifique. La fiabilite est indiquee independamment du score ; un score peu fiable est visible uniquement dans ce laboratoire admin et signale comme exploratoire.

### Reserves statistiques

- V0.1 part d'un prior conservateur autour de **300** ; le C4 de **500**. Les scores absolus ne sont pas des classements comparables sans calibration.
- Les tentatives, niveaux de difficulte et resultats sont fictifs et deterministes. On ne deduit aucun niveau de joueur reel.
- Les profils ne prouvent pas la calibration des difficultes, du hasard QCM ni de l'IRT.
- Les recommandations pedagogiques sont derivees des reponses synthetiques ; elles ne declenchent aucune revision.
- La route ne fabrique jamais de delta historique V4.8 a partir de l'etat KR courant.

## Recette requise avant commit local

1. `node scripts/test-admin-scoring-v4-9-2.mts` -> `PASS V4.9.2`.
2. `npm run check:local` -> validation verte.
3. `npm run build` -> code sortie `0`.
4. Controle authentifie owner/admin ; joueur ordinaire et visiteur non authentifie refuses.
5. Visuel a 390, 768, 1440px et absence de debordement.
6. Compatibilite `/admin/v4-lab/mission` : V4.7 fictive et V4.8 reelle non affectees.
7. Verifier le rendu des quatre cartes, de la chronologie, des reprises et de la liste des formats.

**Portee des tests fournis** : les tests du pack valident les fonctions pures et la presence de la verification admin dans le code, **pas** l'expiration de session dans un vrai navigateur ni une preuve instrumentee de non-ecriture.

## Etape suivante V4.9.3

Si V4.9.2 est approuvee, definir un contrat de snapshots historises et immuables (cle d'idempotence, user / run / release / params version, horodatage, sources, donnees historiques et anonymisation). Cette evolution exige une conception RLS et un plan de migration distinct, sans reecriture retroactive de donnees inconnues. Aucun schema n'est ajoute par V4.9.2.

## Statut livraison

Nouveaux fichiers testes dans un environnement isole sur des stubs compatibles pour V0.1/C3 et les **vrais modules C4 et C4.9.1 du pack precedent**. L'integration exacte contre les fichiers V0.1/C3 du depot local et le build Next.js n'ont pas pu etre executes ici ; ils sont les gates Windows ci-dessus. Aucune installation chez l'utilisateur, aucun push, aucune modification Supabase.
