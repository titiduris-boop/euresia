# Eurésia V4.12 — Reprise et pilote shadow (17 octobre 2026)

## Décision et état

- **Officiel : KR V0.1, XP/levels/streak/badges/classements inchangés.**
- **V4 candidat :** Candidate 4 + politique V4.9.1 de stabilité, lecture seule.
- Dépôt : `titiduris-boop/euresia`; branche de travail : `feat/v411-atomic-capture-shadow`.
- La migration `v411_atomic_presentation_shadow` a été APPLIQUÉE sur le projet Supabase existant `ishxjyxupdjooiundlfq` (gratuit, sans branche payante), via l'outil de migration, version de suivi `20261017201952`, fichier GitHub `supabase/migrations/20261017201952_v411_atomic_presentation_shadow.sql`. L'ancien nom de fichier non enregistré a été retiré pour éviter une double migration lors d'un futur `db push`.
- Vérification immédiatement après migration : **485 tentatives / 23 joueurs, 0 présentations V4.11, 0 événements V4.11**, nouvelle colonne présente. Aucune réécriture d'historique.
- Les nouvelles tables `public.v411_mission_presentations` et `public.v411_shadow_attempt_events` ont RLS actif, aucun SELECT pour `anon`/`authenticated`, INSERT réservé au rôle serveur.
- **Compatibilité prévisualisation / production** : la version V4.12 autorise un client de production V0.1 à terminer une mission initialement pourvue de reçus dans la prévisualisation, sans créer de preuves V4 fictives. L'audit C4 détecte la réponse sans preuve et suspend son score expérimental jusqu'à la prochaine mission entièrement attestée.
- La migration de compatibilité `20261017210357_v412_shadow_legacy_compatibility.sql` est appliquée dans Supabase (version enregistrée `20261017210357`). L'intégration SQL de cette compatibilité est additive et testée en transaction `ROLLBACK` avant application ; le gardien PostgreSQL conserve l'ordre de verrouillage `FOR UPDATE` pour éviter les reçus créés après réponse. Une réponse munie d'un reçu invalide continue d'être rejetée par le trigger atomique.

- Vercel PRODUCTION `euresia.vercel.app` est resté sur le SHA `457eff1`, moteur V0.1.
- Deux variables sont définies sur **preview, branche V4.11 uniquement** : `V411_CAPTURE_ENABLED=1` et `V411_CAPTURE_SCOPE=admin`. Elles ne sont pas définies pour la production.
- `V411_CAPTURE_SCOPE` est fail-closed : `admin` = pilote propriétaire/admin uniquement, `all` = future décision explicite, autre valeur = collecte inactive.

## Périmètre technique

1. L'API de chargement des questions conserve la version immutable épinglée à la mission. Elle peut émettre des reçus V4.11 (ordre, options, difficulté, digest canonique UTF-8 SHA256) pour un nouvel essai admissible.
2. Une mission V0.1 déjà partiellement répondue demeure une mission ancienne : **pas de preuve créée rétroactivement**.
3. La base refuse des reçus dupliqués, les différences de contenu, les liens de propriétaire/mission/étape incohérents. La soumission d'une réponse et son événement shadow partagent la transaction PostgreSQL de l'INSERT de la tentative officielle.
4. Le recalcul V0.1/XP ne passe PAS par Candidate4, et n'a pas été modifié. Le score V4 n'est jamais écrit dans les tables de ratings officielles.
5. `lib/learning/v412-shadow-projection.ts` vérifie propriétaire, mission, version, présentation, SHA de contenu, SHA événement, relation aux domaines, format/difficulté et contexte, puis calcule C4 + amortissement de stabilité.
6. `GET /api/admin/v411-shadow` expose uniquement la projection **du propriétaire/admin connecté**, pas celle des autres joueurs. Les tests imposent une limite explicite de 150 événements afin de refuser les lectures partielles non signalées.
7. `/admin/v4-lab/shadow` présente le score candidat, l'indice de fiabilité et le KR V0.1 en deux indicateurs distincts, sans comparaison numérique directe.

**Limite fondamentale :** un reçu prouve que le serveur a émis une question précise, pas que le navigateur ou un humain l'a réellement affichée/lue. Le pilote ne démontre pas encore une preuve d'affichage client et le modèle n'est pas statistiquement calibré.

## Tests observés

- Tests statiques V4.11 des frontières (dont V0) exécutés dans le prebuild Vercel : PASS.
- **12 tests déterministes V4.12** : cas légitime, déterminisme, absence d'historique inventé, tampering, identité, version, preuve, chronologie et doublons : PASS sur la prévisualisation du SHA `183208e`.
- SQL fonctionnel V4.11 exécuté **en une transaction explicitement annulée** : reçus, replay idempotent, digest corrompu refusé, duplication refusée, tentative sans reçu refusée, insertion atomique attempt + événement, duplication refusée. PASS sans écriture conservée.
- Simulation de désinstallation V4.11 (DDL + script `sql/v411_rollback_shadow.sql`, toujours sous ROLLBACK) : PASS, aucun objet V4.11 résiduel.
- Après application effective du schéma, les compteurs historiques sont demeurés identiques.
- La CI Docker indépendante GitHub Actions V4.10 était en défaut ; **aucune prétention de test indépendant de concurrence multi-processus**.
- L'absence de tests utilisateurs connectés et d'éléments de calibration reste un blocage explicite.

## Vérification d'un pilote admin

1. Ouvrir la dernière prévisualisation Vercel correspondant au HEAD de `feat/v411-atomic-capture-shadow`, se connecter avec un compte propriétaire/admin.
2. IMPORTANT : cette prévisualisation partage la **base de production** ; jouer une mission ajoute une tentative et les XP V0.1 au compte connecté comme une partie normale. Utiliser un compte pilote prévu à cet effet.
3. Démarrer une **nouvelle mission** (pas une mission partiellement entamée avant l'activation). Une fois ses réponses envoyées, consulter `/admin/v4-lab/shadow` sur **cette prévisualisation**.
4. Vérifier l'augmentation de `v411_mission_presentations` et `v411_shadow_attempt_events`, le calcul C4 marqué **provisoire**, et l'absence de passage des ratings officiels à V4. Les XP/ratings V0.1 du compte pilote peuvent évoluer normalement pendant le jeu.
5. Tester double clic/rechargement, question différente, propriétaire étranger, réponse sans reçu et refus sans perte de mission.
6. En cas de régression : supprimer d'abord la variable de capture ou remettre `V411_CAPTURE_ENABLED=0` en preview. `sql/v411_rollback_shadow.sql` est un rollback destructif des preuves V4.11 elles-mêmes ; ne l'exécuter qu'après export/diagnostic.

## Avant toute activation du score visible V4

- Collecter des réponses futures avec une attestation explicite du rendu côté navigateur ; ne pas inventer celles du passé.
- Qualifier les vrais mécanismes de répétition et de difficulté sur les formats QCM / vrai-faux / réponse libre.
- Réunir une cohorte indépendante couvrant les 7 domaines et difficultés 1–5 ; valider prédictivité et stabilité hors échantillon, contre des seuils publiés à l'avance.
- Tester des concurrents réels sur la migration appliquée, revoir la RLS et les alertes runtime.
- Réaliser une sauvegarde logique gratuite RESTAURABLE de Supabase (la formule Free n'a pas les backups quotidiens Pro/Team) ; entraîner le retour arrière **sans suppression d'historique**.
- Définir la stratégie d'affichage des anciens joueurs dont les données antérieures n'ont pas de preuves V4, la compatibilité des classements et des niveaux.
- Vérifier et consigner l'approbation propriétaire d'un rollout par cohorte puis complet. **Ne pas basculer les booléens du release gate à true par convenance.**

## V4.13 — capacité du laboratoire et lecture sans perte

- La première recette a confirmé les liaisons et les empreintes SHA-256 entre reçus émis et tentatives officielles ; aucune bascule du KR officiel.
- La version expérimentale C4 indique « établi » seulement si un domaine couvre au moins **8 connaissances distinctes** avec un indice expérimental >= **60 %**. Cela ne représente pas une validation psychométrique.
- Avec 7 domaines et 3 questions par mission, 8 connaissances distinctes par domaine demandent déjà 168 tentatives : l'ancienne limite de 150 événements rendait ce parcours impossible.
- Le lecteur V4.13 monte à 600 événements de tentative par compte pilote et garde une limite stricte de 900 réponses canoniques reliées. Les requêtes PostgreSQL sont découpées en lots de 40 identifiants, avec vérification d'exhaustivité pour les réponses et les reçus.
- Le lecteur refuse les lignes absentes/dupliquées, les dépassements et les données de mission non attestées. Il ne renvoie jamais un score partiel silencieusement tronqué.
- Le tableau de bord précise que le « score V4 des domaines observés » n'est qu'une moyenne des seuls domaines déjà testés, pas un score global sur les 7. L'indice de fiabilité n'est pas une probabilité de bonne réponse.
- Tests dans la porte `prebuild` : `scripts/test-v413-bounded-shadow-read.mts` et contrôle explicite d'une 601e observation dans `scripts/test-v412-shadow-projection.mts`.
- Aucun changement dans les fonctions d'attribution officielles, les XP ou les tables de ratings V0.1 par cette extension de lecture. Le pilote reste administrateur uniquement sur la branche de prévisualisation.

