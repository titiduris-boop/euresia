-- =========================================================
-- Culture Point G
-- Diagnostic content V0
-- =========================================================
--
-- Goal:
-- 3 distinct Knowledge Nodes per Domain
-- difficulty 2 / 3 / 4
--
-- History already contains:
-- difficulty 3 -> Edit de Nantes / Henri IV
--
-- This migration adds:
-- 2 History nodes
-- 3 nodes for each of the other 6 Domains
--
-- Total after migration:
-- 21 distinct diagnostic Knowledge Nodes
-- =========================================================


-- =========================================================
-- 1. Themes
-- =========================================================

with theme_seed (
  id,
  domain_name,
  slug,
  name,
  sort_order
) as (
  values

    (
      'a1000000-0000-4000-8000-000000000001'::uuid,
      'Géographie',
      'reperes-geographiques',
      'Repères géographiques',
      1
    ),

    (
      'a1000000-0000-4000-8000-000000000002'::uuid,
      'Sciences',
      'sciences-fondamentales',
      'Sciences fondamentales',
      1
    ),

    (
      'a1000000-0000-4000-8000-000000000003'::uuid,
      'Arts & Culture',
      'grands-reperes-culturels',
      'Grands repères culturels',
      1
    ),

    (
      'a1000000-0000-4000-8000-000000000004'::uuid,
      'Économie',
      'principes-economiques',
      'Principes économiques',
      1
    ),

    (
      'a1000000-0000-4000-8000-000000000005'::uuid,
      'Politique & Institutions',
      'institutions-francaises',
      'Institutions françaises',
      1
    ),

    (
      'a1000000-0000-4000-8000-000000000006'::uuid,
      'Sport',
      'reperes-sportifs',
      'Repères sportifs',
      1
    )
)

insert into public.themes (
  id,
  domain_id,
  slug,
  name,
  sort_order
)

select
  seed.id,
  domains.id,
  seed.slug,
  seed.name,
  seed.sort_order

from theme_seed seed

join public.domains domains
  on domains.name =
    seed.domain_name

on conflict (
  domain_id,
  slug
)
do nothing;


-- =========================================================
-- 2. Chapters
-- =========================================================

insert into public.chapters (
  id,
  theme_id,
  slug,
  name,
  sort_order
)

values

  (
    'a2000000-0000-4000-8000-000000000001'::uuid,
    'a1000000-0000-4000-8000-000000000001'::uuid,
    'monde-et-territoires',
    'Monde et territoires',
    1
  ),

  (
    'a2000000-0000-4000-8000-000000000002'::uuid,
    'a1000000-0000-4000-8000-000000000002'::uuid,
    'sciences-generales',
    'Sciences générales',
    1
  ),

  (
    'a2000000-0000-4000-8000-000000000003'::uuid,
    'a1000000-0000-4000-8000-000000000003'::uuid,
    'arts-litterature-musique',
    'Arts, littérature et musique',
    1
  ),

  (
    'a2000000-0000-4000-8000-000000000004'::uuid,
    'a1000000-0000-4000-8000-000000000004'::uuid,
    'comprendre-economie',
    'Comprendre l''économie',
    1
  ),

  (
    'a2000000-0000-4000-8000-000000000005'::uuid,
    'a1000000-0000-4000-8000-000000000005'::uuid,
    've-republique',
    'Institutions de la Ve République',
    1
  ),

  (
    'a2000000-0000-4000-8000-000000000006'::uuid,
    'a1000000-0000-4000-8000-000000000006'::uuid,
    'culture-sportive',
    'Culture sportive',
    1
  )

on conflict (
  theme_id,
  slug
)
do nothing;


-- =========================================================
-- 3. Knowledge Nodes
-- =========================================================

insert into public.knowledge_nodes (
  id,
  chapter_id,
  slug,
  title,
  description,
  knowledge_type,
  base_difficulty,
  importance,
  validation_status
)

values

  -- -------------------------------------------------------
  -- HISTOIRE
  -- Existing difficulty 3:
  -- Edit de Nantes / Henri IV
  -- -------------------------------------------------------

  (
    'b1000000-0000-4000-8000-000000000001'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    'prise-bastille-14-juillet-1789',
    'La prise de la Bastille a lieu le 14 juillet 1789',
    'La prise de la Bastille, le 14 juillet 1789, devient l''un des événements emblématiques du début de la Révolution française.',
    'FACT',
    2,
    5,
    'validated'
  ),

  (
    'b1000000-0000-4000-8000-000000000002'::uuid,
    '22222222-2222-4222-8222-222222222222'::uuid,
    'austerlitz-1805',
    'La bataille d''Austerlitz a lieu en 1805',
    'Napoléon remporte la bataille d''Austerlitz contre les forces austro-russes en décembre 1805.',
    'FACT',
    4,
    4,
    'validated'
  ),


  -- -------------------------------------------------------
  -- GEOGRAPHIE
  -- -------------------------------------------------------

  (
    'b1000000-0000-4000-8000-000000000003'::uuid,
    'a2000000-0000-4000-8000-000000000001'::uuid,
    'canberra-capitale-australie',
    'Canberra est la capitale de l''Australie',
    'La capitale fédérale de l''Australie est Canberra, et non Sydney ou Melbourne.',
    'FACT',
    2,
    4,
    'validated'
  ),

  (
    'b1000000-0000-4000-8000-000000000004'::uuid,
    'a2000000-0000-4000-8000-000000000001'::uuid,
    'danube-traverse-budapest',
    'Le Danube traverse Budapest',
    'Budapest est traversée par le Danube, qui sépare notamment Buda et Pest.',
    'FACT',
    3,
    4,
    'validated'
  ),

  (
    'b1000000-0000-4000-8000-000000000005'::uuid,
    'a2000000-0000-4000-8000-000000000001'::uuid,
    'detroit-bering-asie-amerique',
    'Le détroit de Béring sépare l''Asie et l''Amérique du Nord',
    'Le détroit de Béring se situe entre la Russie et l''Alaska.',
    'FACT',
    4,
    4,
    'validated'
  ),


  -- -------------------------------------------------------
  -- SCIENCES
  -- -------------------------------------------------------

  (
    'b1000000-0000-4000-8000-000000000006'::uuid,
    'a2000000-0000-4000-8000-000000000002'::uuid,
    'mercure-planete-proche-soleil',
    'Mercure est la planète la plus proche du Soleil',
    'Dans le système solaire, Mercure est la planète dont l''orbite est la plus proche du Soleil.',
    'FACT',
    2,
    4,
    'validated'
  ),

  (
    'b1000000-0000-4000-8000-000000000007'::uuid,
    'a2000000-0000-4000-8000-000000000002'::uuid,
    'ohm-unite-resistance-electrique',
    'L''ohm est l''unité de résistance électrique',
    'Dans le Système international, la résistance électrique se mesure en ohms.',
    'FACT',
    3,
    4,
    'validated'
  ),

  (
    'b1000000-0000-4000-8000-000000000008'::uuid,
    'a2000000-0000-4000-8000-000000000002'::uuid,
    'mitochondrie-production-atp',
    'Les mitochondries participent à la production d''ATP',
    'Les mitochondries jouent un rôle central dans la respiration cellulaire et la production d''ATP.',
    'CONCEPT',
    4,
    4,
    'validated'
  ),


  -- -------------------------------------------------------
  -- ARTS & CULTURE
  -- -------------------------------------------------------

  (
    'b1000000-0000-4000-8000-000000000009'::uuid,
    'a2000000-0000-4000-8000-000000000003'::uuid,
    'joconde-leonard-de-vinci',
    'La Joconde est peinte par Léonard de Vinci',
    'La Joconde, également appelée Mona Lisa, est une œuvre de Léonard de Vinci.',
    'FACT',
    2,
    4,
    'validated'
  ),

  (
    'b1000000-0000-4000-8000-000000000010'::uuid,
    'a2000000-0000-4000-8000-000000000003'::uuid,
    'cent-ans-solitude-garcia-marquez',
    'Gabriel García Márquez écrit Cent ans de solitude',
    'Cent ans de solitude est un roman de l''écrivain colombien Gabriel García Márquez.',
    'FACT',
    3,
    4,
    'validated'
  ),

  (
    'b1000000-0000-4000-8000-000000000011'::uuid,
    'a2000000-0000-4000-8000-000000000003'::uuid,
    'sacre-printemps-stravinsky',
    'Le Sacre du printemps est une œuvre de Stravinsky',
    'Le Sacre du printemps est une œuvre musicale d''Igor Stravinsky créée à Paris en 1913.',
    'FACT',
    4,
    4,
    'validated'
  ),


  -- -------------------------------------------------------
  -- ECONOMIE
  -- -------------------------------------------------------

  (
    'b1000000-0000-4000-8000-000000000012'::uuid,
    'a2000000-0000-4000-8000-000000000004'::uuid,
    'inflation-hausse-generale-prix',
    'L''inflation correspond à une hausse générale du niveau des prix',
    'L''inflation désigne une augmentation générale et durable du niveau des prix dans une économie.',
    'CONCEPT',
    2,
    5,
    'validated'
  ),

  (
    'b1000000-0000-4000-8000-000000000013'::uuid,
    'a2000000-0000-4000-8000-000000000004'::uuid,
    'hausse-taux-directeurs-credit',
    'Une hausse des taux directeurs tend à renchérir le crédit',
    'Toutes choses égales par ailleurs, une hausse des taux directeurs tend à augmenter le coût du crédit.',
    'CONCEPT',
    3,
    4,
    'validated'
  ),

  (
    'b1000000-0000-4000-8000-000000000014'::uuid,
    'a2000000-0000-4000-8000-000000000004'::uuid,
    'cout-opportunite',
    'Le coût d''opportunité mesure la meilleure alternative abandonnée',
    'Le coût d''opportunité représente la valeur de la meilleure option à laquelle on renonce lorsqu''on effectue un choix.',
    'CONCEPT',
    4,
    4,
    'validated'
  ),


  -- -------------------------------------------------------
  -- POLITIQUE & INSTITUTIONS
  -- -------------------------------------------------------

  (
    'b1000000-0000-4000-8000-000000000015'::uuid,
    'a2000000-0000-4000-8000-000000000005'::uuid,
    'president-nomme-premier-ministre',
    'Le Président de la République nomme le Premier ministre',
    'L''article 8 de la Constitution française dispose que le Président de la République nomme le Premier ministre.',
    'FACT',
    2,
    5,
    'validated'
  ),

  (
    'b1000000-0000-4000-8000-000000000016'::uuid,
    'a2000000-0000-4000-8000-000000000005'::uuid,
    'assemblee-nationale-motion-censure',
    'L''Assemblée nationale peut voter une motion de censure',
    'L''article 49 de la Constitution prévoit que l''Assemblée nationale peut mettre en cause la responsabilité du Gouvernement par une motion de censure.',
    'FACT',
    3,
    5,
    'validated'
  ),

  (
    'b1000000-0000-4000-8000-000000000017'::uuid,
    'a2000000-0000-4000-8000-000000000005'::uuid,
    'article-49-alinea-3',
    'Le mécanisme dit 49.3 vient de l''article 49, alinéa 3',
    'Le mécanisme couramment appelé 49.3 correspond au troisième alinéa de l''article 49 de la Constitution.',
    'FACT',
    4,
    5,
    'validated'
  ),


  -- -------------------------------------------------------
  -- SPORT
  -- -------------------------------------------------------

  (
    'b1000000-0000-4000-8000-000000000018'::uuid,
    'a2000000-0000-4000-8000-000000000006'::uuid,
    'football-onze-joueurs',
    'Une équipe de football aligne onze joueurs',
    'Au football, une équipe compte onze joueurs sur le terrain au début d''un match.',
    'FACT',
    2,
    4,
    'validated'
  ),

  (
    'b1000000-0000-4000-8000-000000000019'::uuid,
    'a2000000-0000-4000-8000-000000000006'::uuid,
    'tennis-quatre-grand-chelem',
    'Le tennis compte quatre tournois du Grand Chelem',
    'Les quatre tournois du Grand Chelem sont l''Open d''Australie, Roland-Garros, Wimbledon et l''US Open.',
    'FACT',
    3,
    4,
    'validated'
  ),

  (
    'b1000000-0000-4000-8000-000000000020'::uuid,
    'a2000000-0000-4000-8000-000000000006'::uuid,
    'decathlon-dix-epreuves',
    'Le décathlon comporte dix épreuves',
    'Le décathlon est une compétition d''athlétisme composée de dix épreuves.',
    'FACT',
    4,
    4,
    'validated'
  )

on conflict (
  chapter_id,
  slug
)
do nothing;


-- =========================================================
-- 4. QCM Interactions
-- =========================================================

insert into public.interactions (
  id,
  knowledge_node_id,
  interaction_type,
  prompt,
  public_payload,
  base_difficulty,
  validation_status
)

values

  -- HISTOIRE difficulty 2

  (
    'c1000000-0000-4000-8000-000000000001'::uuid,
    'b1000000-0000-4000-8000-000000000001'::uuid,
    'qcm',
    'Quel événement a lieu le 14 juillet 1789 ?',
    '{
      "options": [
        {"id": "a", "label": "Le sacre de Napoléon"},
        {"id": "b", "label": "La prise de la Bastille"},
        {"id": "c", "label": "L''exécution de Louis XVI"},
        {"id": "d", "label": "Le coup d''État du 18 Brumaire"}
      ]
    }'::jsonb,
    2,
    'validated'
  ),

  -- HISTOIRE difficulty 4

  (
    'c1000000-0000-4000-8000-000000000002'::uuid,
    'b1000000-0000-4000-8000-000000000002'::uuid,
    'qcm',
    'En quelle année a lieu la bataille d''Austerlitz ?',
    '{
      "options": [
        {"id": "a", "label": "1799"},
        {"id": "b", "label": "1805"},
        {"id": "c", "label": "1812"},
        {"id": "d", "label": "1815"}
      ]
    }'::jsonb,
    4,
    'validated'
  ),


  -- GEOGRAPHIE difficulty 2

  (
    'c1000000-0000-4000-8000-000000000003'::uuid,
    'b1000000-0000-4000-8000-000000000003'::uuid,
    'qcm',
    'Quelle est la capitale de l''Australie ?',
    '{
      "options": [
        {"id": "a", "label": "Sydney"},
        {"id": "b", "label": "Melbourne"},
        {"id": "c", "label": "Canberra"},
        {"id": "d", "label": "Perth"}
      ]
    }'::jsonb,
    2,
    'validated'
  ),

  -- GEOGRAPHIE difficulty 3

  (
    'c1000000-0000-4000-8000-000000000004'::uuid,
    'b1000000-0000-4000-8000-000000000004'::uuid,
    'qcm',
    'Quel fleuve traverse Budapest ?',
    '{
      "options": [
        {"id": "a", "label": "Le Rhin"},
        {"id": "b", "label": "Le Danube"},
        {"id": "c", "label": "La Vistule"},
        {"id": "d", "label": "Le Dniepr"}
      ]
    }'::jsonb,
    3,
    'validated'
  ),

  -- GEOGRAPHIE difficulty 4

  (
    'c1000000-0000-4000-8000-000000000005'::uuid,
    'b1000000-0000-4000-8000-000000000005'::uuid,
    'qcm',
    'Quel détroit sépare l''Asie de l''Amérique du Nord ?',
    '{
      "options": [
        {"id": "a", "label": "Le détroit de Gibraltar"},
        {"id": "b", "label": "Le détroit de Malacca"},
        {"id": "c", "label": "Le détroit d''Ormuz"},
        {"id": "d", "label": "Le détroit de Béring"}
      ]
    }'::jsonb,
    4,
    'validated'
  ),


  -- SCIENCES difficulty 2

  (
    'c1000000-0000-4000-8000-000000000006'::uuid,
    'b1000000-0000-4000-8000-000000000006'::uuid,
    'qcm',
    'Quelle planète est la plus proche du Soleil ?',
    '{
      "options": [
        {"id": "a", "label": "Vénus"},
        {"id": "b", "label": "Mercure"},
        {"id": "c", "label": "Mars"},
        {"id": "d", "label": "La Terre"}
      ]
    }'::jsonb,
    2,
    'validated'
  ),

  -- SCIENCES difficulty 3

  (
    'c1000000-0000-4000-8000-000000000007'::uuid,
    'b1000000-0000-4000-8000-000000000007'::uuid,
    'qcm',
    'Quelle est l''unité de résistance électrique dans le Système international ?',
    '{
      "options": [
        {"id": "a", "label": "Le volt"},
        {"id": "b", "label": "L''ampère"},
        {"id": "c", "label": "L''ohm"},
        {"id": "d", "label": "Le watt"}
      ]
    }'::jsonb,
    3,
    'validated'
  ),

  -- SCIENCES difficulty 4

  (
    'c1000000-0000-4000-8000-000000000008'::uuid,
    'b1000000-0000-4000-8000-000000000008'::uuid,
    'qcm',
    'Quel organite cellulaire joue un rôle central dans la production d''ATP ?',
    '{
      "options": [
        {"id": "a", "label": "Le lysosome"},
        {"id": "b", "label": "La mitochondrie"},
        {"id": "c", "label": "Le centrosome"},
        {"id": "d", "label": "L''appareil de Golgi"}
      ]
    }'::jsonb,
    4,
    'validated'
  ),


  -- ARTS & CULTURE difficulty 2

  (
    'c1000000-0000-4000-8000-000000000009'::uuid,
    'b1000000-0000-4000-8000-000000000009'::uuid,
    'qcm',
    'Qui a peint La Joconde ?',
    '{
      "options": [
        {"id": "a", "label": "Michel-Ange"},
        {"id": "b", "label": "Raphaël"},
        {"id": "c", "label": "Léonard de Vinci"},
        {"id": "d", "label": "Botticelli"}
      ]
    }'::jsonb,
    2,
    'validated'
  ),

  -- ARTS & CULTURE difficulty 3

  (
    'c1000000-0000-4000-8000-000000000010'::uuid,
    'b1000000-0000-4000-8000-000000000010'::uuid,
    'qcm',
    'Qui a écrit Cent ans de solitude ?',
    '{
      "options": [
        {"id": "a", "label": "Jorge Luis Borges"},
        {"id": "b", "label": "Gabriel García Márquez"},
        {"id": "c", "label": "Pablo Neruda"},
        {"id": "d", "label": "Mario Vargas Llosa"}
      ]
    }'::jsonb,
    3,
    'validated'
  ),

  -- ARTS & CULTURE difficulty 4

  (
    'c1000000-0000-4000-8000-000000000011'::uuid,
    'b1000000-0000-4000-8000-000000000011'::uuid,
    'qcm',
    'Quel compositeur a créé Le Sacre du printemps ?',
    '{
      "options": [
        {"id": "a", "label": "Claude Debussy"},
        {"id": "b", "label": "Maurice Ravel"},
        {"id": "c", "label": "Igor Stravinsky"},
        {"id": "d", "label": "Sergueï Prokofiev"}
      ]
    }'::jsonb,
    4,
    'validated'
  ),


  -- ECONOMIE difficulty 2

  (
    'c1000000-0000-4000-8000-000000000012'::uuid,
    'b1000000-0000-4000-8000-000000000012'::uuid,
    'qcm',
    'Que désigne l''inflation en économie ?',
    '{
      "options": [
        {"id": "a", "label": "Une hausse générale et durable du niveau des prix"},
        {"id": "b", "label": "Une baisse générale des salaires"},
        {"id": "c", "label": "Une hausse automatique de la production"},
        {"id": "d", "label": "Une baisse du nombre d''entreprises"}
      ]
    }'::jsonb,
    2,
    'validated'
  ),

  -- ECONOMIE difficulty 3

  (
    'c1000000-0000-4000-8000-000000000013'::uuid,
    'b1000000-0000-4000-8000-000000000013'::uuid,
    'qcm',
    'Toutes choses égales par ailleurs, une hausse des taux directeurs d''une banque centrale tend à :',
    '{
      "options": [
        {"id": "a", "label": "Rendre le crédit moins cher"},
        {"id": "b", "label": "Rendre le crédit plus cher"},
        {"id": "c", "label": "Supprimer l''inflation instantanément"},
        {"id": "d", "label": "Augmenter automatiquement les salaires"}
      ]
    }'::jsonb,
    3,
    'validated'
  ),

  -- ECONOMIE difficulty 4

  (
    'c1000000-0000-4000-8000-000000000014'::uuid,
    'b1000000-0000-4000-8000-000000000014'::uuid,
    'qcm',
    'En économie, qu''est-ce que le coût d''opportunité ?',
    '{
      "options": [
        {"id": "a", "label": "Le prix affiché d''un produit"},
        {"id": "b", "label": "Le coût comptable total d''une entreprise"},
        {"id": "c", "label": "La valeur de la meilleure alternative abandonnée"},
        {"id": "d", "label": "Le montant des impôts sur une transaction"}
      ]
    }'::jsonb,
    4,
    'validated'
  ),


  -- POLITIQUE & INSTITUTIONS difficulty 2

  (
    'c1000000-0000-4000-8000-000000000015'::uuid,
    'b1000000-0000-4000-8000-000000000015'::uuid,
    'qcm',
    'Selon la Constitution française, qui nomme le Premier ministre ?',
    '{
      "options": [
        {"id": "a", "label": "Le Sénat"},
        {"id": "b", "label": "Le Président de la République"},
        {"id": "c", "label": "L''Assemblée nationale"},
        {"id": "d", "label": "Le Conseil constitutionnel"}
      ]
    }'::jsonb,
    2,
    'validated'
  ),

  -- POLITIQUE & INSTITUTIONS difficulty 3

  (
    'c1000000-0000-4000-8000-000000000016'::uuid,
    'b1000000-0000-4000-8000-000000000016'::uuid,
    'qcm',
    'Quelle assemblée peut mettre en cause la responsabilité du Gouvernement par une motion de censure ?',
    '{
      "options": [
        {"id": "a", "label": "Le Conseil économique, social et environnemental"},
        {"id": "b", "label": "Le Sénat"},
        {"id": "c", "label": "L''Assemblée nationale"},
        {"id": "d", "label": "Le Congrès"}
      ]
    }'::jsonb,
    3,
    'validated'
  ),

  -- POLITIQUE & INSTITUTIONS difficulty 4

  (
    'c1000000-0000-4000-8000-000000000017'::uuid,
    'b1000000-0000-4000-8000-000000000017'::uuid,
    'qcm',
    'Quel article de la Constitution contient le mécanisme couramment appelé « 49.3 » ?',
    '{
      "options": [
        {"id": "a", "label": "Article 16"},
        {"id": "b", "label": "Article 38"},
        {"id": "c", "label": "Article 49, alinéa 3"},
        {"id": "d", "label": "Article 89"}
      ]
    }'::jsonb,
    4,
    'validated'
  ),


  -- SPORT difficulty 2

  (
    'c1000000-0000-4000-8000-000000000018'::uuid,
    'b1000000-0000-4000-8000-000000000018'::uuid,
    'qcm',
    'Combien de joueurs une équipe de football aligne-t-elle normalement sur le terrain au début d''un match ?',
    '{
      "options": [
        {"id": "a", "label": "9"},
        {"id": "b", "label": "10"},
        {"id": "c", "label": "11"},
        {"id": "d", "label": "12"}
      ]
    }'::jsonb,
    2,
    'validated'
  ),

  -- SPORT difficulty 3

  (
    'c1000000-0000-4000-8000-000000000019'::uuid,
    'b1000000-0000-4000-8000-000000000019'::uuid,
    'qcm',
    'Combien de tournois composent le Grand Chelem en tennis ?',
    '{
      "options": [
        {"id": "a", "label": "3"},
        {"id": "b", "label": "4"},
        {"id": "c", "label": "5"},
        {"id": "d", "label": "6"}
      ]
    }'::jsonb,
    3,
    'validated'
  ),

  -- SPORT difficulty 4

  (
    'c1000000-0000-4000-8000-000000000020'::uuid,
    'b1000000-0000-4000-8000-000000000020'::uuid,
    'qcm',
    'Combien d''épreuves composent un décathlon ?',
    '{
      "options": [
        {"id": "a", "label": "8"},
        {"id": "b", "label": "9"},
        {"id": "c", "label": "10"},
        {"id": "d", "label": "12"}
      ]
    }'::jsonb,
    4,
    'validated'
  )

on conflict (id)
do nothing;


-- =========================================================
-- 5. Private solutions
-- =========================================================

insert into public.interaction_solutions (
  interaction_id,
  solution_payload,
  explanation
)

values

  (
    'c1000000-0000-4000-8000-000000000001'::uuid,
    '{"correct_option_id":"b"}'::jsonb,
    'La prise de la Bastille a lieu le 14 juillet 1789 et devient un symbole majeur de la Révolution française.'
  ),

  (
    'c1000000-0000-4000-8000-000000000002'::uuid,
    '{"correct_option_id":"b"}'::jsonb,
    'La bataille d''Austerlitz est remportée par Napoléon en 1805.'
  ),

  (
    'c1000000-0000-4000-8000-000000000003'::uuid,
    '{"correct_option_id":"c"}'::jsonb,
    'Canberra est la capitale fédérale de l''Australie.'
  ),

  (
    'c1000000-0000-4000-8000-000000000004'::uuid,
    '{"correct_option_id":"b"}'::jsonb,
    'Budapest est traversée par le Danube.'
  ),

  (
    'c1000000-0000-4000-8000-000000000005'::uuid,
    '{"correct_option_id":"d"}'::jsonb,
    'Le détroit de Béring sépare la Russie, en Asie, de l''Alaska, en Amérique du Nord.'
  ),

  (
    'c1000000-0000-4000-8000-000000000006'::uuid,
    '{"correct_option_id":"b"}'::jsonb,
    'Mercure est la planète dont l''orbite est la plus proche du Soleil.'
  ),

  (
    'c1000000-0000-4000-8000-000000000007'::uuid,
    '{"correct_option_id":"c"}'::jsonb,
    'La résistance électrique se mesure en ohms, symbole Ω.'
  ),

  (
    'c1000000-0000-4000-8000-000000000008'::uuid,
    '{"correct_option_id":"b"}'::jsonb,
    'Les mitochondries jouent un rôle central dans la respiration cellulaire et la production d''ATP.'
  ),

  (
    'c1000000-0000-4000-8000-000000000009'::uuid,
    '{"correct_option_id":"c"}'::jsonb,
    'La Joconde est une œuvre de Léonard de Vinci.'
  ),

  (
    'c1000000-0000-4000-8000-000000000010'::uuid,
    '{"correct_option_id":"b"}'::jsonb,
    'Cent ans de solitude est un roman de Gabriel García Márquez.'
  ),

  (
    'c1000000-0000-4000-8000-000000000011'::uuid,
    '{"correct_option_id":"c"}'::jsonb,
    'Le Sacre du printemps est une œuvre d''Igor Stravinsky créée en 1913.'
  ),

  (
    'c1000000-0000-4000-8000-000000000012'::uuid,
    '{"correct_option_id":"a"}'::jsonb,
    'L''inflation correspond à une augmentation générale et durable du niveau des prix.'
  ),

  (
    'c1000000-0000-4000-8000-000000000013'::uuid,
    '{"correct_option_id":"b"}'::jsonb,
    'Une hausse des taux directeurs tend à augmenter le coût auquel le crédit est accordé dans l''économie.'
  ),

  (
    'c1000000-0000-4000-8000-000000000014'::uuid,
    '{"correct_option_id":"c"}'::jsonb,
    'Le coût d''opportunité correspond à la valeur de la meilleure alternative abandonnée lorsqu''un choix est effectué.'
  ),

  (
    'c1000000-0000-4000-8000-000000000015'::uuid,
    '{"correct_option_id":"b"}'::jsonb,
    'L''article 8 de la Constitution prévoit que le Président de la République nomme le Premier ministre.'
  ),

  (
    'c1000000-0000-4000-8000-000000000016'::uuid,
    '{"correct_option_id":"c"}'::jsonb,
    'L''article 49 prévoit que l''Assemblée nationale peut mettre en cause la responsabilité du Gouvernement par une motion de censure.'
  ),

  (
    'c1000000-0000-4000-8000-000000000017'::uuid,
    '{"correct_option_id":"c"}'::jsonb,
    'Le mécanisme appelé 49.3 correspond au troisième alinéa de l''article 49 de la Constitution.'
  ),

  (
    'c1000000-0000-4000-8000-000000000018'::uuid,
    '{"correct_option_id":"c"}'::jsonb,
    'Une équipe de football aligne normalement onze joueurs sur le terrain.'
  ),

  (
    'c1000000-0000-4000-8000-000000000019'::uuid,
    '{"correct_option_id":"b"}'::jsonb,
    'Le Grand Chelem comporte quatre tournois : Open d''Australie, Roland-Garros, Wimbledon et US Open.'
  ),

  (
    'c1000000-0000-4000-8000-000000000020'::uuid,
    '{"correct_option_id":"c"}'::jsonb,
    'Le décathlon comporte dix épreuves d''athlétisme.'
  )

on conflict (
  interaction_id
)
do nothing;