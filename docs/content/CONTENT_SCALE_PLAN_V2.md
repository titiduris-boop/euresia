# Step 24E — Plan de montée du catalogue

> **Archive de planification — état au 2 octobre 2026.** Ce document décrit une étape intermédiaire (60 fiches) et ne doit pas servir de source de vérité sur le catalogue actuel de 300.

Checkpoint du 2 octobre 2026 : **60 fiches = 50 approved + 10 pending**. Cible : **350**, soit 50 par domaine. Il reste **290 fiches à créer**, ou **300 à approuver** pour atteindre 350 fiches publiables. Les 10 pending ne sont pas trainables.

Ce plan ne crée aucune fiche supplémentaire. Les thèmes à couvrir sont des orientations éditoriales ; aucun slug futur n’est utilisé comme connexion.

| Domaine | Actuel | Approved | Pending | Cible | Gap de création |
| --- | ---: | ---: | ---: | ---: | ---: |
| Histoire | 9 | 8 | 1 | 50 | 41 |
| Géographie | 9 | 8 | 1 | 50 | 41 |
| Sciences | 10 | 8 | 2 | 50 | 40 |
| Arts & Culture | 9 | 8 | 1 | 50 | 41 |
| Économie | 8 | 6 | 2 | 50 | 42 |
| Politique & Institutions | 8 | 6 | 2 | 50 | 42 |
| Sport | 7 | 6 | 1 | 50 | 43 |

## Difficulté et importance

Distributions actuelles (niveau: nombre). Les niveaux absents valent zéro.

| Domaine | Difficulté | Importance |
| --- | --- | --- |
| Histoire | 2: 4, 3: 3, 4: 1, 5: 1 | 3: 1, 4: 2, 5: 6 |
| Géographie | 1: 2, 2: 3, 3: 2, 4: 2 | 4: 6, 5: 3 |
| Sciences | 1: 1, 2: 3, 3: 3, 4: 1, 5: 2 | 4: 4, 5: 6 |
| Arts & Culture | 1: 2, 2: 3, 3: 2, 4: 2 | 3: 1, 4: 3, 5: 5 |
| Économie | 1: 1, 2: 2, 3: 3, 4: 2 | 4: 4, 5: 4 |
| Politique & Institutions | 1: 1, 2: 2, 3: 2, 4: 2, 5: 1 | 4: 1, 5: 7 |
| Sport | 1: 2, 2: 3, 3: 2 | 3: 1, 4: 4, 5: 2 |

Cible indicative par domaine : difficultés 1/2/3/4/5 = 10/15/15/7/3 ; importances 3/4/5 = 5/20/25. Chaque distribution totalise 50. Une notion structurante passe avant un détail anecdotique ; les niveaux doivent refléter le contenu et ne sont jamais changés pour satisfaire un quota.

## Thèmes et sous-représentations

### Histoire

Thèmes principaux : Antiquité et civilisations; Moyen Âge; Époque moderne; Révolutions et industrialisation; Histoire contemporaine et décolonisations.

Sous-représentations observées : Histoire de l’Afrique, de l’Asie et des Amériques; Histoire sociale, économique et des sciences; Repères structurants antérieurs au XIXe siècle.

### Géographie

Thèmes principaux : Repères et cartes; Reliefs et tectonique; Climats et milieux; Populations et urbanisation; Régions du monde.

Sous-représentations observées : Océans et hydrologie hors du Nil; Géographie humaine et villes; Amériques, Asie et Océanie hors des seuls risques naturels.

### Sciences

Thèmes principaux : Physique et unités; Astronomie; Chimie; Biologie et évolution; Écologie et méthode scientifique.

Sous-représentations observées : Chimie au-delà du pH; Écologie et cycles naturels; Méthode scientifique et mesure; Fonctions du vivant hors génétique et photosynthèse.

### Arts & Culture

Thèmes principaux : Arts visuels et architecture; Littératures; Musique; Cinéma; Histoire des idées et patrimoine.

Sous-représentations observées : Cultures et œuvres hors Europe occidentale; Architecture; Théâtre et arts de la scène; Littératures hors des seuls Homère et courant de conscience.

### Économie

Thèmes principaux : Marchés et prix; Monnaie et finance; Production et croissance; Travail et revenus; Échanges et politiques économiques.

Sous-représentations observées : Emploi et chômage; Entreprises et productivité; Finances publiques et fiscalité; Externalités et biens publics.

### Politique & Institutions

Thèmes principaux : Principes constitutionnels; Institutions françaises; Droit et justice; Citoyenneté et élections; Institutions européennes et internationales.

Sous-représentations observées : Élections et participation civique; Institutions locales; Union européenne et organisations internationales; Droits fondamentaux hors contrôle constitutionnel.

### Sport

Thèmes principaux : Olympisme et histoire; Sports collectifs; Athlétisme; Sports de raquette; Sports aquatiques et gymnastique.

Sous-représentations observées : Sports aquatiques; Gymnastique; Sports collectifs hors football et basketball; Sport féminin, paralympisme et règles transversales.

## Cadence et gates

29 batches de 10 restent à créer si tous les sujets passent la vérification. Le prochain choix de sujets doit favoriser Sport, puis Économie et Politique & Institutions, avec une diversité de domaines. Aucun batch suivant n’est généré ici.

- Au plus 10 nouveaux sujets par batch ; aucun remplacement silencieux en cas de source non vérifiée.
- Source ouverte et soutien du fait central vérifié avant création.
- Toute nouvelle fiche reste pending, reviewed_by et reviewed_at à null.
- Review éditoriale humaine obligatoire avant approval ; sourcing Codex ne vaut pas approval.
- Validation et audit sans hard error avant passage au batch suivant.
- Aucune génération des 290 fiches restantes à ce checkpoint.

Après chaque batch : `node scripts/validate-all-content.mjs`, audit qualité V2 et tests modèle/cartes/gates V2. Stop et correction sur hard error. Recalculer les comptes après chaque batch ; consigner tout `SOURCE VERIFICATION FAILED`. Approval uniquement après review humaine. Le dry-run Mission Factory est une simulation ; aucune écriture distante.

Les comptes, distributions exactes des thèmes et orientations sont également disponibles dans [`docs/archive/2026-10/plans/catalog-scale-plan-step24E-60-fiches.json`](../archive/2026-10/plans/catalog-scale-plan-step24E-60-fiches.json).
