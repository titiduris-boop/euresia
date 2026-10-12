# Revue Arts & Culture Culture G V2

Revue assistée par IA du 12 octobre 2026. **44 fiches, 132 interactions couvertes** par les lots antérieurs. Ce rapport complète leur documentation ; il ne leur attribue pas une validation humaine nouvelle.

## Contrôles et corrections de l’audit

- Les trois énoncés conservés sont pertinents pour leur cible : auteur de *Crime et Châtiment*, année de *La Nuit étoilée* et séjour à Saint-Rémy. Ils ne sont pas comptés comme trois nouvelles formulations.
- Le QCM Impressionnisme demandait « pourquoi » alors que sa réponse décrivait une manière de peindre. La question demande désormais quelle manière de peindre caractérise le mouvement, avec une correction commençant par la bonne réponse. Le manifeste historique a été ajusté avant la fiche, sans modifier son `before`, la réponse correcte ou les sondes de mutation.
- Des variantes réellement équivalentes de l’UNESCO ont été ajoutées, notamment `unesco` et le nom développé avec ponctuation. Son `answer_kind: date`, hérité d’une ancienne question sur 1972, est conservé conformément à la contrainte de notation. Cela impose une sensibilité à la casse : les variantes explicites sont nécessaires, contrairement à ce que laisse penser l’avertissement générique de dédoublonnage.
- `test-arts-editorial-v2.mts` couvre les 44 fiches et **308 cas acceptés/refusés**. Il vérifie la stabilité des identités et solutions canoniques depuis la passation. SXSW conserve deux QCM et un vrai/faux.

## Sources revérifiées et limites d’accès

| Sujet | Source de confirmation | Vérification ciblée |
| --- | --- | --- |
| Angkor | [UNESCO](https://whc.unesco.org/en/list/668) | Patrimoine khmer, temples et ouvrages hydrauliques ; bassins, canaux et digues sont des exemples acceptables. |
| La Nuit étoilée | [MoMA : notice de l’œuvre](https://www.moma.org/collection/works/79802) | Juin 1889, Saint-Rémy ; œuvre inspirée d’observations et recomposée, pas une copie exacte du paysage nocturne. |
| Hokusai | [Metropolitan Museum : Grande Vague](https://www.metmuseum.org/art/collection/search/39799) | Estampe sur bois, auteur et série consacrée au mont Fuji. |
| Impressionnisme | [Ministère de la Culture](https://histoiredesarts.culture.gouv.fr/Mouvements-artistiques/L-impressionnisme) | Touches visibles, lumière, exposition de 1874 et origine du nom dans le tableau de Monet. |
| Neuvième Symphonie | [Beethoven-Haus](https://www.beethoven.de/en/work/view/5556714292117504/) | Création viennoise de 1824 et texte de Schiller ; création londonienne ultérieure distincte. |
| Cinéma Lumière | [Institut Lumière](https://www.institut-lumiere.org/le-cinematographe-lumiere) | Séance commerciale de décembre 1895, démonstrations antérieures, appareil de prise de vues et projection ; pas de revendication absolue d’invention solitaire du cinéma. |
| Toy Story | [Pixar : histoire du studio](https://www.pixar.com/our-story) | Long métrage entièrement animé par ordinateur sorti en 1995, studio Pixar distinct de son distributeur Disney. |
| SXSW | [Chronologie de l’organisateur](https://sxsw.com/about/history/) | Débuts musicaux, extension film/interactive en 1994 ; séparation de ces deux événements en 1995. |
| Nôgaku | [Japan Arts Council](https://www2.ntj.jac.go.jp/unesco/noh/en/introduction/), [UNESCO](https://ich.unesco.org/en/RL/nogaku-00012) | Nô et Kyôgen, différence entre chant/danse et dialogue/comédie. |
| Gamelan et wayang | [UNESCO : gamelan](https://ich.unesco.org/en/RL/gamelan-01607), [archives wayang](https://www.unesco.org/archives/multimedia/document-4177) | Traditions indonésiennes ; diversité régionale, marionnettes et rôle du conteur. Les pages ICH ont renvoyé un contrôle anti-robot : résultats institutionnels indexés et pages alternatives, sans prétendre avoir lu ces pages intégralement. |

Les autres références figurent dans chaque fiche et dans la bibliographie générée de l’audit final. Elles ne sont pas toutes déclarées réouvertes et contrôlées pendant cette session. La présence d’une URL ne prouve pas à elle seule chacun des trois énoncés.

## Réserves avant publication

La cible de nombreuses réponses courtes a été changée dans les lots Arts antérieurs : arc-boutant → vitraux, récitatif → air, terre → Mali, 1972 → UNESCO, entre autres. Ces changements précèdent cette session et ne sont pas annulés. Ils doivent être réconciliés avec les solutions actives, sans écraser une question déjà présentée à un joueur. Le test de cette revue gèle les réponses depuis `bb73a44`, pas depuis une version de production supposée identique.

Revoir humainement les périodes artistiques conventionnelles, les généralisations culturelles, les distracteurs et les variantes très courtes comme « Virginia ». L’expression « trois formats complémentaires » n’implique pas trois types imposés à toutes les fiches historiques.
