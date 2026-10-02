# Mission V1 — STEP 26C

## Inspection et contrats
Base : 0a4986a. Branche feat/product-visual-rollout-v1-26cde, propre avant édition ; origin/main identique après fetch.
Mission expose titre, description, durée estimée, quatre étapes, contenu Discovery V1/V2, interactions QCM/TRUE_FALSE/SHORT_ANSWER. Aucun slug domaine dans ce payload : violet uniquement, sans requête supplémentaire.
Les réponses transmettent les mêmes données aux trois endpoints existants. Completion fournit réponses correctes, XP attribués, niveau, progression XP et streak. Seul le libellé de connaissance est public ; mastery/confidence restent internes.

## Présentation
Shell compact, compteur de quatre étapes et barre fine. Carte de lecture limitée à 800 px. Les trois panneaux mobiles restent À retenir, Comprendre, puis Contexte/importance/mémo. Points clés et misconception V2 restent intégralement visibles dans leurs panneaux. Aucun accordéon ni texte tronqué. Titres Learning frozen conservés dans le DOM, taille visuelle compacte par section opt-in de globals.css.
Réponses neutres, sélection avec bord violet, Circle et aria-pressed. Feedback avec Check/X, libellé et explication serveur. Completion sans emoji technique, XP/niveau/streak et état textuel. Le résumé de connaissance n'est plus répété.

## Responsive, accessibilité et motion
Lecture mobile 390 px, marges 16 px, cartes 16 px, corps 14–15 px ; largeur fluide dès 320 px. Focus visible, cible 44 px, labels, feedback live et progressbar étiquetée. Barres 220/600 ms et reduced-motion. Couleur accompagnée de texte et d'icônes.

## Limites et éléments différés
Aucune modification moteur, scoring, durées ou persistance. Actions start/submit/complete/goNext vérifiées byte-identiques à HEAD. Auto-next correct de 900 ms conservé ; la review doit vérifier la lisibilité du feedback dans cette contrainte frozen. La completion d'une mission en Session Express redirige toujours immédiatement vers la continuation existante. Domaine Mission différé faute de donnée. Review navigateur humaine à effectuer après les gates.
