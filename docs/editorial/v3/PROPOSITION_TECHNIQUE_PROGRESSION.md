# Culture G V3 — Proposition technique distincte du moteur actif

État du 14 octobre 2026 : **conception et simulation isolée ; aucune intégration applicative**.

La lecture des six fichiers demandés confirme les ancres KR 300/450/600/750/900. `trustedDomainRatingV1` exige le statut `established`, une confiance d’au moins 0,65 et huit preuves ; `session-candidates-v1.ts` utilise ce contrôle. Le planner peut toutefois revenir au KR global quand la note du domaine est absente. Ce fallback peut exposer un expert Histoire à un sujet Sciences trop difficile.

Les candidats Express portent actuellement la difficulté de la **connaissance**, alors que le diagnostic examine la difficulté de chaque interaction. Le diagnostic initial avec `onboardingSeed` filtre déjà les niveaux 1–2 sans repli silencieux sur l’avancé. Le service KR reconstruit et persiste les estimations : cette campagne documentaire ne l’appelle jamais. KR et XP restent distincts.

La proposition JSON définit des cycles de consolidation/progression/découverte selon le domaine fiable. Sans estimation fiable dans ce domaine, revenir à 1–2 même avec un KR global élevé. Limiter la montée à un niveau à la fois ; après deux erreurs dans les trois dernières réponses, abaisser temporairement le niveau proposé, sans écrire ni diminuer le KR acquis. Les cycles sont des hypothèses à tester, pas des pourcentages ou seuils déjà appliqués.

`test-culture-g-v3-progression-proposal.mts` appelle les fonctions pures existantes et simule cette politique hors de l’application. Il vérifie les frontières de confiance, le cas expert dans un domaine/novice dans un autre, une montée sans saut 1→5, le défi expert disponible, la diminution temporaire et l’immuabilité de l’estimation. Il ne prouve pas qu’une nouvelle distribution fonctionne dans les missions réelles.

Avant une future implémentation, résoudre la difficulté de mission avec trois interactions de niveaux différents, les pénuries de candidats, les exclusions et les sessions reprises. Définir un plan commun de duel, identique pour les deux joueurs, en conservant les 20 secondes. Mesurer la charge de lecture en bêta ; ne pas choisir indépendamment une question pour chaque adversaire.

La fonction de staging V2 protège actuellement les types et niveaux : des propositions V3 converties ou reclassées ne peuvent pas être importées avec ce protocole sans conception supplémentaire. Prévoir des champs versionnés, tester V1/V2 en parallèle, puis une release immuable V3. Une catégorie D remplaçant un sujet exige une décision sur sa nouvelle identité de connaissance : **aucun transfert automatique du KR, de la maîtrise ou de l’historique vers un sujet différent**.

Régressions à tester dans une base isolée : ancienne session V1/V2 après nouvelle release, retry/idempotence, abandon/reprise, diagnostic 10 puis 30 sans doublon, duel simultané, défi commun, notation de chaque version et compteurs joueurs inchangés. Ni le JSON de politique ni sa simulation ne sont importés par `app`, `components` ou `lib`.
