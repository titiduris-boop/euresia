# EURÉSIA — Clôture technique V4.9 (laboratoire, 16/10/2026)

## Statut exact

**V4.9 laboratoire : code et scénarios prêts. Pas de décision d'activation du scoring.**

- V4.9 — Candidate 4 Elo contextualisé : moteur expérimental distinct, sans mutation des scores joueurs.
- V4.9.1 — amortissement des répétitions, plafonds et premier audit sur agrégats.
- V4.9.2 — comparaison graphique de V0.1, Candidate 3, Candidate 4 et V4.9.1.
- V4.9.3 — couverture des sept domaines, diversité des connaissances et interprétation des indices.
- V4.9.4 — lecture seule des historiques V0.1 après événement, avec refus des deltas non démontrables.
- V4.9.5 — contrat de capture, 11 scénarios fictifs, garde administrateur.
- V4.9.6 — schéma transactionnel **pour base PostgreSQL locale isolée uniquement**, ledger de preuve sans scores, tests de protocole et critères de sortie.

V4.9.6 **n'intègre pas** les fonctions dans `/api/attempts` ou `/api/mission-runs/complete`. Les scores KR V0.1, la récompense XP, les tables de joueurs et les journaux existants restent totalement inchangés. Le commit local V4.9.4 confirmé est `7cf3f08`; V4.9.5 attend l'enregistrement local.

## Pourquoi la V4.9.6 ne produit aucun delta attesté

Une trace de captures cohérentes en JSON n'est pas une attestation d'atomicité ou d'origine. La maîtrise est actuellement recalculée à chaque réponse, dans plusieurs opérations API non atomiques avec la clôture. En particulier :

1. La photographie avant doit précéder la **première réponse canonique** et non la clôture.
2. Tout diagnostic, révision ou autre mission concurrente doit participer au même verrouillage de révision par joueur. Les anciens endpoints ne participent pas au modèle V4.9.6.
3. Chaque interaction doit porter un identifiant, un contexte de présentation/version de contenu et une configuration de calcul figés, vérifiés côté serveur.
4. Les chaînes d'événements et snapshots doivent être figées dans la même transaction que l'événement autoritaire, et l'ensemble du flux de mutation doit être couvert.
5. Le service de calcul de score doit reconstruire les preuves V4 depuis une source complète et versionnée, et non depuis le cache de KR actuel observé trop tard.
6. Une couverture globale différente au début et à la fin rend certains deltas de « score global observé » non directement comparables.

Le bac SQL V4.9.6 résout **uniquement l'enveloppe de sérialisation et de traçabilité dans un domaine de données synthétique**. Il enregistre volontairement `score=NULL`; `historicallyAttested=false` et `historicalDelta=null`. Il ne peut donc pas être utilisé comme RPC joueur prêt à déployer.

## Données réelles utilisées uniquement en lecture

Audit du 16 octobre 2026 : 48 missions terminées avec huit états historiques V0.1 après chaque mission (un global + sept domaines), sans état avant attesté ; quatre couples de missions aux durées potentiellement chevauchantes concernant deux joueurs ; parmi 147 tentatives de mission, 44 n'ont pas de release de contenu et 147 n'ont pas de `presentation_id` stocké. Ces données ne prouvent pas des réponses simultanées ni une corruption. Les chiffres peuvent évoluer.

## Sécurité — V4.9.6

- Schéma `euresia_v496_lab`, séparé et NON exposé au Data API.
- Pas de `SECURITY DEFINER`. Fonctions `SECURITY INVOKER` avec `search_path` limité.
- Droits `PUBLIC`, `anon`, `authenticated` révoqués. RLS activée sans politiques côté clients.
- Aucun usage de `user_metadata`, clé de service exposée ou accès client direct.
- Schéma synthétique sans référence ni écriture aux tables réelles (`attempts`, `mission_runs`, `user_knowledge_states`, `xp_events`).
- Verrou de révision par joueur `SELECT ... FOR UPDATE` et ordre de verrous stable.
- Clés uniques sur les événements/révisions/étapes ; refus des duplications contradictoires ; retries identiques sans nouvelle révision.
- Ledger et snapshots non modifiables (`UPDATE`/`DELETE` refusés par trigger).
- Avant le premier événement et après le dernier, chaînes SHA-256 et empreintes de release/configuration.
- Diagnostic intercalé : le run peut s'achever dans le LAB, mais le résultat de la comparaison est **bloqué**.
- Hashes non signés : ils prouvent la cohérence du bac, pas une attestation cryptographique d'un acteur de confiance.
- Aucun score ni delta historique calculé ou stocké dans ce bac.

## Tests et niveaux de preuve

| Test | Statut |
|---|---|
| 27 cas du validateur TypeScript V4.9.6 | PASS dans l'environnement de préparation |
| Vérification TypeScript du nouveau module | PASS |
| Contrôles statiques du SQL et du périmètre | PASS |
| 11 cas V4.9.5 sur les captures fictives | PASS précédemment |
| `npm run check:local` / `npm run build` après installation V4.9.6 sur Windows | **À exécuter localement** |
| SQL V4.9.6 exécuté sur un vrai PostgreSQL isolé | **NON TESTÉ** (aucune base de test disponible) |
| Concurrence réelle PostgreSQL multi-connexions | **NON TESTÉ** |
| Authentification et RLS avec compte non admin / owner en navigateur | **NON CONFIRMÉ** |
| Intégration complète des endpoints existants | **NON DÉVELOPPÉE** (hors activation laboratoire) |
| Calibration des coefficients V4 sur jeu de données indépendant | **NON VALIDÉE** |

## Procédure isolée pour démontrer les transactions

Une base PostgreSQL **locale jetable** portant le préfixe `euresia_v496_` est nécessaire. Avec `psql` dans le PATH et une URL de loopback :

```powershell
$env:EURESIA_V496_LOCAL_URL = 'postgresql://postgres:CHANGE_ME@127.0.0.1:5432/euresia_v496_sandbox'
$env:EURESIA_V496_CONFIRM = 'LOCAL_DISPOSABLE_DB_ONLY'
node scripts/run-v496-postgres.mjs --execute
```

Le script bloque toute cible autre que localhost/127.0.0.1/::1, rejette explicitement le project ref Supabase de production, et exige une confirmation indépendante. Le SQL de test effectue ses opérations fictives dans un `BEGIN` / `ROLLBACK`, après installation du schéma dans la base jetable. Ne jamais exécuter ces fichiers sur Supabase production.

La recette SQL teste notamment les conflits de propriétaire, révisions, ordre canonique, changement de configuration, idempotence, diagnostique intercalé, immutabilité et **une panne volontaire après tentative d'insertion du snapshot avant**. Le script ne constitue pas une recette de concurrence entre deux connexions réellement parallèles : celle-ci est une condition obligatoire avant toute intégration.

## Sortie du chantier V4.9 et prochaine étape

La **branche locale de développement peut être clôturée au niveau laboratoire** après passage des commandes de `scripts/finish-v49.ps1` et les deux commits V4.9.5/V4.9.6. Le moteur courant reste V0.1.

Une activation réelle, y compris « shadow » sur le chemin joueur, demanderait un chantier indépendant : intégration de tous les flux d'apprentissage sous verrou transactionnel partagé, migration revue pour environnement non exposé, tests PostgreSQL en concurrence, version/presentation stable, contrôle RLS et d'accès ordinaire, monitoring et rollback, validation statistique. La décision de production est donc explicitement **NON GO** à la clôture du laboratoire V4.9.
