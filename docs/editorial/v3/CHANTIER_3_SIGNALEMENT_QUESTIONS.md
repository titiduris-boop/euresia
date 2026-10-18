# Chantier 3 — Signalement des questions (V1)

## Parcours joueur
Depuis une question de **mission**, de **diagnostic**, de **duel** ou du **défi du jour**, le joueur utilise « Signaler cette question », choisit le motif (formulation ambiguë, réponse incorrecte, difficulté mal adaptée, autre), peut préciser le problème (600 caractères maximum), puis envoie sans altérer son score ou sa réponse.

Le signalement est enregistré dans `public.question_reports_v1`, table **privée et sans policy de lecture publique**. L'API serveur authentifie le joueur, contrôle qu'il a bien accès à la présentation/la mission/le diagnostic/le duel/le défi concerné, puis conserve `release_id` et `interaction_id` pour que les corrections soient faites sur la **version exacte**, même après une prochaine release. Limite : 20 signalements par heure et par compte ; doublon du même motif sur la même question dédupliqué.

## Modération (Supabase SQL Editor, personnel habilité seulement)
Requête de consultation des sujets ouverts, sans exposer les solutions privées :
```sql
select r.id,r.created_at,r.status,r.category,r.comment,
       r.source,r.source_id,r.release_id,r.interaction_id,
       v.prompt
from public.question_reports_v1 r
left join public.interaction_versions_v2 v
  on (v.release_id,v.interaction_id)=(r.release_id,r.interaction_id)
where r.status in ('open','reviewing')
order by r.created_at asc
limit 100;
```

À chaque revue, consigner la décision éditoriale et sa source en dehors de la table, puis mettre à jour l'état : 
```sql
update public.question_reports_v1
set status='reviewing',updated_at=now()
where id='<identifiant du signalement>' and status='open';
```
Les états permis sont `open`, `reviewing`, `resolved`, `dismissed`. Les solutions ne sont jamais envoyées dans le formulaire ni disponibles aux rôles `anon` et `authenticated`.

## Règles de publication et limites
Ne jamais corriger le contenu d'une version de question déjà activée : créer une release éditoriale versionnée, en conservant les corrections des parties précédentes. La console d'administration n'est pas encore un écran dédié : la revue V1 s'effectue dans le SQL Editor réservé aux mainteneurs.

L'API refuse les identifiants non valides, les accès à la partie d'autrui, les retours trop longs et les requêtes sans authentification. Aucun signalement n'écrit sur `attempts`, `user_domain_ratings`, `xp_events` ou le classement.

Avant production : CI complète, migration contrôlée, requête de permissions anonymes/authentifiées, déploiement Vercel READY et vérification que la release active n'a pas changé.
