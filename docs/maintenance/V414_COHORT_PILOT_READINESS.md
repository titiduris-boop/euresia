# Eurésia V4.14 — Pilotage d'une cohorte volontaire, sans score officiel

## Pourquoi
- V4.13 a fonctionné sur une mission réelle (3 réponses liées, deux bonnes, une mauvaise, 0 anomalie de preuve), mais **1 joueur, 1 domaine, 1 connaissance** ne permet pas de calibrer Candidate 4.
- V0.1 reste **la seule** référence officielle des scores/XP/classements. Candidate 4 n'écrit pas dans les tables de rating officielles.
- Cette évolution permet de recruter des personnes volontaires, puis de suivre uniquement des statistiques agrégées sur 7 domaines et 15 strates (3 formats × 5 difficultés).
- Le site de prévisualisation partage la même base Supabase gratuite que la production. Les parties normales modifient la progression V0.1 des testeurs : prévenir chaque invité.

## Environnements et permissions
- Branche : `feat/v411-atomic-capture-shadow` ; Vercel Preview uniquement.
- Variables obligatoires **sur cette branche et en Preview uniquement** :
  - `V411_CAPTURE_ENABLED=1`
  - `V411_CAPTURE_SCOPE=admin`
  - `CONTENT_VERSIONING_V2=1`
  - `V414_PILOT_ENABLED=1`
- Le helper `v414CanCapture()` exige `VERCEL_ENV=preview`. Les admins/propriétaires existants restent autorisés au laboratoire ; tout autre joueur doit être explicitement invité ET avoir accepté. `all` n'autorise pas la nouvelle collecte.
- Aucun accès direct `anon`/`authenticated` à la nouvelle table de consentement ou à la fonction agrégée : RLS actif, fonction SQL `SECURITY INVOKER`, `EXECUTE` réservé à `service_role`.
- Une réponse V0.1 après retrait du consentement continue normalement sans reçu V4 : aucune preuve n'est reconstituée ; le replay C4 d'une mission incomplète est rejeté.

## Migration réelle
- Supabase projet existant `ishxjyxupdjooiundlfq` : `v414_pilot_cohort_readiness`, enregistrée comme **`20261017212015`**.
- Source versionnée : `supabase/migrations/20261017212015_v414_pilot_cohort_readiness.sql`.
- Nouvelle table : `public.v414_pilot_invites` — `invited` / `active` / `withdrawn`. Aucune invitation créée automatiquement.
- Nouvelle fonction : `public.v414_cohort_report()` — seules des valeurs agrégées sont émises (aucune réponse libre, identifiant joueur ni pseudo individuel).
- Les 7 domaines, formats et difficultés proviennent des vraies versions de catalogue et des tentatives dont l'intégrité de liaison et de SHA événement est vérifiée.
- Contrôle transactionnel annulé : transitions invitation → actif → retrait, refus de l'état actif sans consentement, absence de persistance.

## Interfaces / parcours
1. Le propriétaire accède à `/admin/v4-lab/cohort`. Il visualise la couverture des domaines, une matrice format × difficulté et les états d'invitation.
2. Il saisit le pseudo **exact** d'un profil existant. `POST /api/admin/v414-pilot-invite` crée une invitation non active.
3. Le joueur ouvre `/v4-pilot` sur **la même URL de prévisualisation**. Il se connecte, lit les informations puis choisit « J'accepte de participer ».
4. `POST /api/v414-pilot/consent` associe cet accord à son identifiant utilisateur. Seules les **nouvelles** missions éligibles émettent des reçus de preuve.
5. Après une mission, le propriétaire actualise `/admin/v4-lab/cohort`. L'agrégation n'expose pas les réponses privées.
6. Le joueur peut retirer son accord sur la même page. Les nouvelles réponses passent sans V4, mais ses parties V0.1 continuent normalement. Les preuves déjà persistées ne sont pas effacées automatiquement.

## Indicateurs et précautions
- Objectifs exploratoires d'échantillonnage, **pas** critères statistiques prouvés : 10 joueurs indépendants, 8 connaissances distinctes par domaine, observation des 15 cases format × difficulté.
- V3 a un contenu très inégal dans les questions niveau 5 (notamment réponse libre et vrai/faux), ce qui impose des réserves explicites sur les extrapolations.
- Mesurer ensuite la stabilité temporelle, les révisions espacées, les distributions de score, la performance prédictive préquentielle et la calibration *hors échantillon* ; ne pas construire un faux holdout avec les mêmes réponses.
- Une observation sur un seul domaine **ne crée pas** un score global à 7 domaines. La fiabilité actuelle est un indice expérimental de quantité/qualité de preuve et non une probabilité calibrée de bonne réponse.
- Les éléments manquants du gate `scoring-v410-release-gate.ts` restent bloquants : calibration, indépendance statistique, sécurité concurrence complète, sauvegarde restaurable gratuite, validation propriétaire de la bascule.

## Vérifications / Rollback
- `scripts/test-v414-pilot-security.mts` couvre les cas autorisés et refusés, le contrôle de consentement, les restrictions SQL et l'absence de recalcul V0.
- Réduire `V414_PILOT_ENABLED` à `0` et redéployer la prévisualisation pour fermer immédiatement la cohorte non-admin.
- `V411_CAPTURE_ENABLED=0` ferme toute nouvelle capture du laboratoire sur la prévisualisation.
- Aucune migration de suppression n'est nécessaire pour désactiver le pilote. Ne pas effacer les réponses ni les preuves sans plan de sauvegarde/rétention.
- Confirmer après chaque étape les compteurs `attempts`, `v411_shadow_attempt_events`, `user_global_ratings` et les erreurs runtime Vercel.

## Accès externe à la prévisualisation

- Projet Vercel `euresia` : `ssoProtection.enabled=true`, `deploymentType=all_except_custom_domains`. Les URL de prévisualisation standard sont protégées.
- Le propriétaire peut utiliser sa session Vercel existante ; un joueur externe n'a **pas** automatiquement accès après invitation Eurésia.
- Avant de partager avec des testeurs externes, faire approuver un accès **ciblé** (lien de partage Vercel temporaire, ou autorisation individuelle) ; ne pas désactiver globalement la protection de déploiement.
- Un lien Vercel de partage crée un accès au déploiement et n'est pas équivalent au consentement de participation : le joueur doit toujours se connecter à Eurésia, être invité nominativement et accepter explicitement le pilote.
- Les URL de partage Vercel sont temporaires (souvent de l'ordre de 23 heures pour un nouveau lien) ; un lien classique vers `/v4-pilot` sans autorisation de prévisualisation peut afficher une page Vercel de connexion.
- Aucun contournement SSO ni partage extérieur n'a été créé dans cette phase.

## Validation fonctionnelle du propriétaire — 17 octobre 2026

**Décision confirmée dans la conversation : recette fonctionnelle Candidate 4 + stabilité VALIDÉE pour le pilote sur compte `TitouanP`.**
Cette approbation concerne le fonctionnement et l'ergonomie du score expérimental sur les données observées ; elle **ne constitue pas une autorisation de basculer le moteur officiel en production** et ne prouve aucune calibration psychométrique.

Constats au moment de la validation (rapport SQL `public.v414_cohort_report()` confronté à l'écran `/admin/v4-lab/shadow`) :

| Indicateur | Observation |
|---|---|
| Tentatives officielles enregistrées au total | 503 (= 485 historiques + 18 pilotes) |
| Tentatives V4.11 vérifiées / valorisées | 18 / 18 |
| Réponses correctes | 15 / 18 |
| Missions pilotes | 6 |
| Comptes pilotes observés | 1 |
| Domaines couverts | 5 / 7 |
| Connaissances distinctes | 6 |
| Combinaisons format × difficulté effectivement vues | 5 / 15 |
| Rejets de preuves | 0 |
| Réponses ayant une présentation sans événement | 0 |
| Score V4 candidat affiché | 495,9 / 1000 (moyenne partielle des 5 domaines observés, **pas** un global 7/7) |
| Indice de preuves expérimental | 21,1 % (non calibré) |
| Score global V0.1 affiché | 304,4 (échelle et historique différents : comparaison numérique directe invalide) |

Domaines couverts : Géographie (3 réponses, 1 connaissance), Sport (6, 2), Sciences (3, 1), Histoire (3, 1), Arts & Culture (3, 1).
Domaines non observés : **Économie** et **Politique & Institutions**.

**Statuts de décision séparés :**
- Validation de la chaîne fonctionnelle par le propriétaire : **ACCEPTÉE**.
- Validation de la stabilité sur de multiples connaissances / de multiples joueurs : **NON DÉMONTRÉE**.
- Calibration indépendante et holdout prédictif : **NON RÉALISÉS**.
- Snapshot restaurable / rollback de la bascule officielle : **NON ATTESTÉS**.
- `ownerApprovedRollout` du release gate : **`false` maintenu** ; cette acceptation du pilote ne le modifie pas.
- KR V0.1, XP, classements et affichage public : **INCHANGÉS** par cette décision.

Prochain jalon proposé : pilotage multi-joueurs volontaire V4.14, collecte Économie et Politique & Institutions, diversité de niveaux de difficulté, puis mesure de calibration hors échantillon avant une éventuelle bascule maîtrisée en production.

