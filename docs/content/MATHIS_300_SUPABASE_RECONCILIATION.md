# Plan de réconciliation Git / Supabase sans perte des joueurs (10 octobre 2026)

## État de production vérifié en lecture seule

Projet Supabase production : `ishxjyxupdjooiundlfq`. Résultats SQL du 10 octobre 2026 :

- `public.knowledge_nodes` : **125 `validated`**.
- `public.interactions` : **338 `validated`**.
- `public.missions` : **106** ; `public.mission_steps` : **424**.
- Les **105 slugs canoniques** du catalogue Git `main` sont déjà présents dans la base. Le fichier Git `prise-bastille.json` possède le slug canonique interne `prise-bastille-14-juillet-1789` : comparer les champs `slug`, **pas** les noms de fichiers.
- Il subsiste **20 autres connaissances legacy validées** hors des 105 JSON historiques. Elles ne se trouvent pas dans le lot des 195 nouvelles fiches, donc **aucune collision de slug connue** avec l'import envisagé.

## Historique joueur : ne pas détruire

- Plusieurs legacy possèdent des tentatives ou des éléments de diagnostic.
- `edit-de-nantes-henri-iv-1598` comporte **3 interactions liées à 3 étapes de mission**, **59 tentatives** et **6 éléments de diagnostic**.
- `tennis-quatre-grand-chelem` comporte **4 tentatives** ; de nombreux autres legacy ont au moins une tentative/élément de diagnostic.
- Aucune suppression, réaffectation massive, désactivation aveugle, ou mise à jour des lignes legacy ne doit être faite sans analyse de leurs dépendances.

## Prévision de comptage

- Catalogue Git éditorial candidat : **300 slugs** (105 actuels + 195 nouveaux).
- Après import des 195 nouveaux en tant que contenus distincts, la base peut avoir **320 connaissances physiques** : les 300 Git suivis + 20 legacy préservés.
- **320 lignes DB n'implique pas 320 fiches nouvelles jouables.** La disponibilité dépend du statut de validation, de la présence d'interactions et de missions complètes, ainsi que des filtres de l'application.
- Ne pas déclarer « exactement 300 lignes en Supabase » tant qu'une stratégie non destructrice n'a pas été définie pour les 20 legacy.

## Checklist prépublication

1. Approbations éditoriales tracées sur chaque nouvelle fiche réellement validée.
2. CI verte sur le SHA final (validation JSON, qualité, test correcteur V1.6, plan d'import hors ligne).
3. Prévisualisation de la correspondance des slugs Git vs DB ; aucune collision des nouveaux IDs.
4. Import **uniquement** des 195 nouveaux slugs avec `--publish`, jamais publication globale des 105 historiques, ni réexécution de migrations anciennes.
5. Création/synchronisation ciblée des missions et vérification des 4 étapes, des solutions et des sources.
6. Vérifier l'ensemble des contrats V1.6 diagnostic, historiques joueurs et visibilité `draft`/`validated`.
7. Ne considérer la publication complète terminée qu'après contrôle effectif des 195 nouvelles fiches jouables et déployées.

Cette note reflète uniquement des requêtes de lecture effectuées. **Aucune écriture Supabase n'a été effectuée.**
