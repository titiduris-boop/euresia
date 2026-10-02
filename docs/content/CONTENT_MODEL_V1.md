> Le modèle V2 est documenté dans [CONTENT_MODEL_V2.md](CONTENT_MODEL_V2.md). V1 reste compatible.

# Culture Point G — Content Model V1

## 1. Principe

Culture Point G n'est pas une banque de quiz.

Le produit doit permettre au joueur de :

1. découvrir une connaissance ;
2. la comprendre ;
3. la remettre dans son contexte ;
4. la réactiver ;
5. l'utiliser ;
6. la consolider dans le temps.

La question est un outil pédagogique.

La Knowledge Node est l'unité fondamentale du produit.

---

# 2. Knowledge Node

Une Knowledge Node représente UNE connaissance suffisamment précise pour être :

- enseignée ;
- comprise ;
- testée sous plusieurs formes ;
- reliée à d'autres connaissances ;
- révisée dans le temps ;
- associée à un niveau de maîtrise.

Exemple :

✅ Bonne Knowledge Node

> La prise de la Bastille a lieu le 14 juillet 1789 et devient un symbole du début de la Révolution française.

❌ Trop large

> La Révolution française

❌ Simple question

> En quelle année a eu lieu la prise de la Bastille ?

La question n'est qu'une interaction possible autour de la Knowledge Node.

---

# 3. Structure obligatoire d'une Knowledge Node

Chaque Knowledge Node doit contenir les éléments suivants.

## Identité

### slug

Identifiant stable et lisible.

Exemple :

`prise-bastille-14-juillet-1789`

### title

Titre court.

Exemple :

`La prise de la Bastille`

### domain

Un des 7 domaines :

- Histoire
- Géographie
- Sciences
- Arts & Culture
- Économie
- Politique & Institutions
- Sport

### theme

Exemple :

`Révolution française`

### chapter

Exemple :

`1789 et la chute de l'Ancien Régime`

---

# 4. Contenu pédagogique

## core_idea

La connaissance essentielle que le joueur doit retenir.

Elle doit pouvoir être exprimée en une ou deux phrases.

Exemple :

> Le 14 juillet 1789, des Parisiens prennent la Bastille, une forteresse-prison devenue symbole de l'autorité royale.

---

## explanation

Explication pédagogique de la connaissance.

Elle doit répondre à :

- Qu'est-ce qui s'est passé ?
- Que faut-il comprendre ?
- Quels éléments permettent de donner du sens à l'information ?

Exemple :

> En juillet 1789, Paris est marqué par de fortes tensions politiques et sociales. Le 14 juillet, des Parisiens cherchent notamment des armes et de la poudre. Ils prennent la Bastille, forteresse utilisée comme prison royale. L'événement acquiert rapidement une forte portée symbolique contre l'arbitraire royal.

---

## context

Ce qui permet de replacer la connaissance dans un ensemble plus large.

Exemple :

> Quelques semaines auparavant, les États généraux ont été réunis et les députés du tiers état se sont proclamés Assemblée nationale. La monarchie française traverse alors une crise politique et financière majeure.

---

## why_it_matters

Pourquoi cette connaissance mérite de faire partie de la culture générale.

Exemple :

> La prise de la Bastille est devenue l'un des symboles majeurs de la Révolution française. Le 14 juillet est aujourd'hui la fête nationale française.

---

## memory_hook

Élément court pouvant aider à mémoriser.

Il ne doit pas être artificiel si aucun moyen mnémotechnique pertinent n'existe.

Exemple :

> Bastille → 14 juillet → symbole révolutionnaire.

---

# 5. Métadonnées pédagogiques

## difficulty

Échelle de 1 à 5.

### Difficulté 1

Connaissance très fondamentale.

Exemple :

> Paris est la capitale de la France.

### Difficulté 2

Culture générale courante.

### Difficulté 3

Connaissance intermédiaire attendue chez une personne cultivée.

### Difficulté 4

Connaissance avancée.

### Difficulté 5

Connaissance spécialisée mais pertinente dans une culture générale approfondie.

La difficulté représente la difficulté de la CONNAISSANCE.

Elle ne doit pas être confondue avec la difficulté d'une question.

---

## importance

Échelle de 1 à 5.

Elle mesure la valeur de la connaissance dans une culture générale structurée.

5 = connaissance fondamentale.

1 = connaissance intéressante mais périphérique.

---

# 6. Sources

Une Knowledge Node validée doit avoir au minimum une source identifiable.

Les sources doivent servir à valider le contenu canonique.

Exemples :

- institution publique ;
- ouvrage de référence ;
- université ;
- musée ;
- encyclopédie reconnue ;
- publication scientifique ;
- organisme international ;
- source officielle.

Une IA générative ne constitue jamais une source.

Structure cible :

- title
- publisher
- url
- accessed_at

Pour les sujets complexes ou contestés, plusieurs sources peuvent être nécessaires.

---

# 7. Interactions

Une Knowledge Node peut avoir plusieurs interactions.

Exemples :

- QCM ;
- vrai / faux ;
- réponse courte ;
- association ;
- classement ;
- chronologie ;
- identification ;
- comparaison ;
- contextualisation.

V0 supporte principalement :

- QCM ;
- vrai / faux ;
- réponse courte.

Les autres formats pourront arriver plus tard.

---

# 8. Règle fondamentale sur les interactions

Une interaction ne définit jamais la connaissance.

Plusieurs interactions peuvent vérifier la même Knowledge Node.

Exemple :

Knowledge Node :

> La Bastille est prise le 14 juillet 1789.

Interaction A :

> En quelle année la Bastille est-elle prise ?

Interaction B :

> Vrai ou faux : la Bastille est prise avant la réunion des États généraux.

Interaction C :

> Quel événement majeur se déroule à Paris le 14 juillet 1789 ?

Ce sont trois manières différentes de travailler la même connaissance.

Elles ne doivent pas créer trois Knowledge Nodes.

---

# 9. Correction pédagogique

Chaque interaction doit avoir une correction qui ENSEIGNE.

Mauvais :

> ❌ Mauvaise réponse. Réponse : 1789.

Bon :

> ❌ La Bastille est prise le 14 juillet 1789. L'événement intervient quelques semaines après la formation de l'Assemblée nationale et devient l'un des grands symboles de la Révolution française.

La correction doit permettre au joueur qui ne connaissait pas la réponse d'avoir appris quelque chose.

---

# 10. Mission

Une Mission n'est pas une suite de questions.

C'est une petite expérience d'apprentissage.

Structure cible V0 :

## 1 — Découverte

Le joueur rencontre une idée ou un contexte.

Durée cible :

10 à 20 secondes.

## 2 — Compréhension

Une interaction permet de vérifier qu'il a compris l'idée.

## 3 — Réactivation

La même connaissance ou une connaissance liée revient sous une autre forme.

## 4 — Challenge

Le joueur doit produire ou reconnaître la connaissance avec moins d'aide.

## 5 — Récompense

Le produit montre :

- ce qui vient d'être appris ;
- la progression Mastery ;
- XP ;
- éventuellement Knowledge Rating ;
- ce qui pourra revenir plus tard.

---

# 11. Exemple de Mission

## Sujet

La prise de la Bastille

### Découverte

> Paris, juillet 1789. La tension monte entre la population et le pouvoir royal. Des Parisiens cherchent des armes et de la poudre. Une forteresse devient leur cible : la Bastille.

### Compréhension

> Pourquoi la Bastille est-elle prise le 14 juillet 1789 ?

### Correction

> Les insurgés cherchent notamment des armes et de la poudre. La Bastille représente également l'autorité royale.

### Réactivation

> Vrai ou faux : la prise de la Bastille intervient en juillet 1789.

### Challenge

> Quel bâtiment parisien devient un symbole de la Révolution après sa prise le 14 juillet 1789 ?

### Récompense

> Tu viens de consolider :
>
> **La prise de la Bastille — 14 juillet 1789**
>
> Cette connaissance pourra revenir plus tard sous une autre forme.

---

# 12. Critères de validation

Une Knowledge Node ne peut être publiée que si :

- elle enseigne une connaissance identifiable ;
- elle n'est pas simplement une question ;
- son `core_idea` est clair ;
- son explication apporte réellement quelque chose ;
- son contexte est suffisant ;
- sa difficulté est renseignée ;
- son importance est renseignée ;
- elle appartient à un domaine / thème / chapitre ;
- ses affirmations factuelles importantes sont sourcées ;
- ses interactions correspondent réellement à la connaissance ;
- les corrections sont pédagogiques ;
- son contenu ne dépend pas d'une réponse générée en temps réel par une IA.

---

# 13. Pipeline cible

Le pipeline Culture Point G doit être :

Idée de connaissance
↓
Knowledge Node brouillon
↓
Contenu pédagogique
↓
Sources
↓
Interactions
↓
Contrôles automatiques
↓
Validation
↓
Publication
↓
Mission / Session Engine
↓
Tentatives joueur
↓
Mastery / Confidence
↓
Réactivation future

L'IA peut intervenir pour accélérer :

- la génération de brouillons ;
- les variantes ;
- les explications ;
- les propositions d'interactions ;
- la classification.

Mais elle n'est jamais l'autorité finale sur la véracité d'une connaissance.

---

# 14. Règle produit

Avant de publier une connaissance, on doit pouvoir répondre OUI à cette question :

> Un joueur qui ne savait rien avant cette séquence peut-il raisonnablement dire qu'il a appris quelque chose après ?

Si la réponse est non, le contenu n'est pas suffisant.

---

# 15. Phrase de référence

> Culture Point G n'est pas un jeu où tu prouves ce que tu sais.
>
> C'est un jeu où tu construis ce que tu sais.