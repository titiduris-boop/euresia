# Correction des réponses libres V1.6

Le point d'entrée existant `validateAnswer` reste commun aux Missions,
diagnostics, Duels et Défi du jour. Il délègue à `gradeShortAnswer`, sans dépendance
réseau. Les appelants authentifiés chargent la solution privée côté serveur.
Les QCM et Vrai/Faux conservent leur comparaison exacte.

## Normalisation et limites

La comparaison textuelle ignore casse, diacritiques, espaces répétés,
apostrophes typographiques, guillemets et ponctuation de phrase. Les ligatures
et lettres latines pleine largeur sont normalisées. Les séparateurs numériques,
signes, symboles de formule, exposants et casse des symboles d'unité sont conservés.
Une normalisation NFKC générale n'est pas utilisée : elle confondrait `x²` et `x2`.

Toutes les variantes de `accepted_answers` sont examinées avant le rapprochement
approximatif. Aucun synonyme n'est inféré. Les réponses vides sont incorrectes.

## Autorisation éditoriale de la tolérance

Les anciennes solutions ne précisent pas toujours si la réponse est un nom,
un sigle ou un terme courant. Deviner cette classification serait dangereux.
La normalisation s'applique immédiatement, mais la tolérance aux fautes exige
une liste privée explicitement revue, limitée aux termes courants :

```json
{
  "accepted_answers": ["mitochondrie"],
  "answer_kind": "term",
  "typo_tolerant_answers": ["mitochondrie"]
}
```

Chaque entrée autorisée doit déjà figurer mot pour mot dans `accepted_answers`.
Le validateur et l'import préservent ces champs optionnels. Aucun JSON existant
ni aucune solution en base n'est modifié par ce chantier. Le catalogue doit faire
l'objet d'une revue éditoriale distincte avant d'activer la tolérance sur ses termes.

Les valeurs optionnelles de `answer_kind` sont `term`, `name`, `acronym`,
`identifier`, `formula`, `unit`, `number` et `date`. Les cinq dernières utilisent
une comparaison NFC avec nettoyage des espaces seulement ; noms et sigles
autorisent la normalisation textuelle, mais jamais le rapprochement approximatif.
Le validateur refuse la tolérance associée à une catégorie autre que `term`.

Le moteur utilise une distance de Levenshtein : au maximum une édition,
ou deux à partir de 16 lettres, avec un écart relatif maximal de 12 %.
Chaque mot modifié doit avoir au moins huit lettres dans les deux réponses.
L'ordre et le nombre de mots restent identiques. Chiffres, formules, sigles
majuscules et unités usuelles sont protégés même en cas d'autorisation erronée.
Deux candidats différents à distance minimale égale provoquent un refus.
La recherche approximative est limitée à 256 caractères ; l'entrée totale à 4096.

## Confidentialité, historique et traçabilité

Le résultat détaillé fournit version du moteur, mode de correspondance,
distance et forme canonique. Il doit rester serveur avant validation.
Les parcours existants continuent d'utiliser le booléen, sans ajout de données
privées aux questions ou aux réponses publiques. Leurs corrections pédagogiques
existantes restent disponibles après validation ou achèvement selon le parcours.
L'affichage d'un message spécifique « faute de frappe acceptée » n'est pas ajouté.

Les réponses brutes et verdicts enregistrés restent les faits de référence.
La première réponse persistée gagne lors d'une répétition ; aucun score passé
n'est recalculé. Aucun changement de SQL, RLS, récompense, difficulté, maîtrise
ou formule de progression. La version détaillée n'est pas ajoutée aux anciennes
lignes ni persistée dans un nouveau champ : un stockage de provenance plus fin
nécessiterait un chantier explicite.

Tests : `npm run test:short-answer-grading-v1-6`, puis les suites existantes de
contenu, Duels, diagnostic, reprise historique et Défi du jour.
