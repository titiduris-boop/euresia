# Revue Géographie Culture G V2

Revue assistée par IA du 12 octobre 2026. **42/42 fiches, 126 questions couvertes** ; aucune nouvelle approbation humaine revendiquée. Les 32 fiches déjà reprises au commit `bb73a44` sont préservées par le test dédié. Les dix dernières ont reçu trente nouveaux énoncés et corrections, sans changement des solutions privées, des types, niveaux ou identifiants.

## Sources vérifiées pour le dernier lot

- [USGS : formation de l’Himalaya](https://pubs.usgs.gov/gip/dynamic/himalaya.html) et [séismes aux limites des plaques](https://www.usgs.gov/faqs/where-do-earthquakes-occur) : collision Inde–Eurasie et ceinture circum-pacifique ; pas de date unique imposée à une formation progressive.
- [Royal Museums Greenwich : méridien origine](https://www.rmg.co.uk/royal-observatory/attractions/stand-on-prime-meridian-line) : référence historique ; distinction avec le repère géodésique moderne conservée dans la correction.
- [NOAA : mousson](https://www.nesdis.noaa.gov/about/k-12-education/severe-weather/what-monsoon) : circulation saisonnière des vents, contrastes terre–océan et pluies, sans assimiler toute pluie intense à une mousson.
- [NASA : Égypte et Nil](https://visibleearth.nasa.gov/images/64868/egypt/64870l) : écoulement global vers le nord, delta égyptien et Méditerranée.
- [FAO : domaines soudanien et sahélien](https://www.fao.org/4/w4442f/w4442f05.htm) : région de transition bioclimatique, et non État à frontières fixes.
- [INED : transition démographique](https://www.ined.fr/fr/lexique/transition-demographique) : modèle classique et diversité des trajectoires ; faibles niveaux finaux ne signifient pas croissance forcément nulle.
- [ArcGIS : Mercator](https://pro.arcgis.com/en/pro-app/3.3/help/mapping/properties/mercator.htm) : angles conservés localement, superficies déformées, pôles non représentables. Les apports Mathis dans les champs pédagogiques et sources sont conservés intégralement.
- [UNDRR : exposition](https://www.undrr.org/terminology/exposure), [vulnérabilité](https://www.undrr.org/terminology/vulnerability) et [aléa](https://www.undrr.org/terminology/hazard) : notions distinctes, prévention et préparation. Champs Mathis conservés.

## Protections et contrôles

Le manifeste `CULTURE_G_V2_HISTORICAL_GEOGRAPHY_ALLOWLIST.json` a été écrit avant les huit modifications protégées. Il contient leurs interactions complètes avant/après et leur commit initial exact. Les comparaisons strictes et sondes de mutations du catalogue restent actives.

Le test Géographie vérifie les dix dernières reprises, gèle les 32 précédentes et teste des réponses équivalentes et des confusions refusées, dont nombres sans unité. Les deux lots ont passé validation JSON, modèle, qualité, audit et `git diff --check` : zéro erreur ; les avertissements ne constituent pas une validation humaine.

## Réserves pour la revue finale

Les réponses initiales sont conservées, même lorsque cela limite la diversité des trois formats (équateur, Sahel). Ne pas remplacer discrètement une cible de notation pour diversifier. La réponse « Greenwich » est volontairement le quartier, pas simplement Londres. La question sur Quito distingue monument et position géodésique exacte. Relire humainement les niveaux et les 32 fiches antérieures, et les recouvrements entre circulation thermohaline/courants marins, urbanisation/étalement et coordonnées/Greenwich.
