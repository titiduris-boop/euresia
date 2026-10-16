# Eurésia V4.9.4 — Constat Supabase du 16 octobre 2026

**Mode :** requêtes SQL exclusivement en lecture seule, résultats agrégés sans identités.

| Observation | Résultat vérifié |
|---|---:|
| Missions terminées | 48 |
| Missions en cours | 13 |
| Missions terminées ayant des enregistrements liés dans `user_rating_history` | 48 |
| Lignes `user_rating_history` liées aux missions | 384 |
| Lignes liées aux diagnostics | 192 |
| Total des lignes historiques V0.1 | 576 |
| Enregistrements par mission terminée | 8 (1 global + 7 domaines) |
| Sources multi-versions | 0 |
| Sources à global absent ou dupliqué | 0 |
| Lignes avant la clôture de la mission | 0 |
| Doublons par mission + scope + domaine | 0 |

**Interprétation :** les enregistrements post-clôture existent, mais les paires
`before/after` n'ont PAS été enregistrées pour V4. Une ligne d'une mission
antérieure, même pour le même joueur, ne prouve pas qu'elle correspond exactement
à l'état immédiatement avant la mission suivante.

**Point d'architecture important :** la route `app/api/attempts/route.ts`
recalcule et écrit `user_knowledge_states` au fur et à mesure des réponses.
La route `app/api/mission-runs/complete/route.ts` marque la mission terminée,
puis relance le KR V0.1, et les échecs partiels se réparent au réessai.
La future capture des frontières devra tenir compte de cet ordre et des retries.

Les audits ne prouvent pas l'atomicité de l'enregistrement, ni l'absence
d'autres activités concurrentes du joueur pendant la mission.
Ne pas utiliser l'état courant `user_knowledge_states` pour recalculer un
hypothétique état passé. Ne pas interpréter les indices de confiance comme des
probabilités statistiques calibrées.
