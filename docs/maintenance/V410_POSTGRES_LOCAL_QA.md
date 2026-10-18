# Eurésia V4.10 — Recette PostgreSQL locale gratuite

Objectif : tester le laboratoire transactionnel V4.9.6 dans un PostgreSQL 17 jetable, sans branche Supabase payante et sans modifier le moteur V0.1 ou les XP.

Prérequis : Docker Desktop (moteur Linux et Compose v2, contexte local), Node.js. Aucun secret Supabase nécessaire.

Depuis la racine du dépôt et la branche feat/v410-scoring-readiness :

~~~powershell
node scripts/test-v410-postgres-static.mjs
powershell -ExecutionPolicy Bypass -File scripts/qa-v410-local-postgres.ps1
~~~

Ce lanceur crée la base fictive euresia_v496_sandbox, exécute le SQL V4.9.6 et sa QA, puis deux vraies requêtes PostgreSQL concurrentes. Une seule écriture doit subsister. L'autre doit être traitée comme un rejeu identique. Une reprise contradictoire est rejetée et aucune variation historique n'est certifiée.

Sécurité : aucun port publié ; réseau Docker interne ; données sur tmpfs ; mot de passe éphémère ; refus de Docker distant ; aucun conteneur préexistant repris ; suppression automatique à la fin même en cas d'échec.

Limites : ces scripts sont testés statiquement, mais PostgreSQL n'est pas disponible dans l'environnement de développement distant. Seul le résultat de la commande sur ton PC pourra confirmer le passage des tests en base. Le prototype est déconnecté du flux réel /api/attempts et ne suffit pas à approuver la calibration du scoring V4.

Sans Docker, ne pas utiliser Supabase comme substitut. Le runner existant scripts/run-v496-postgres.mjs fonctionne aussi sur une installation PostgreSQL native et locale préalablement configurée.
