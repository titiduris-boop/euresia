# Chantiers 3 — mise en production du signalement des questions

Date : 15 octobre 2026.

## Réalisé
- Bouton « Signaler cette question » dans les **missions, le diagnostic, les duels et le défi du jour**.
- Motifs : formulation peu claire, réponse/correction incorrecte, difficulté inadaptée, autre ; commentaire optionnel de 600 caractères.
- API authentifiée `POST /api/question-reports` : contrôles d'appartenance à la partie, source versionnée, dédoublonnage et limite de 20 signalements par heure.
- Table Supabase `public.question_reports_v1`, migration `question_reports_v1_private_20261015` appliquée avec succès sur `ishxjyxupdjooiundlfq`. Permissions contrôlées : RLS actif, `anon` sans SELECT, `authenticated` sans INSERT direct.
- Résultat CI V3 (incluant `scripts/test-question-reports-v1.mts`, PostgreSQL, lint et TypeScript) : **SUCCESS** sur run `38701579243`. Tests stabilité, diagnostic, versions V2, Daily Challenge et contenu Mathis également verts au dernier contrôle.
- Preview `dpl_9CWatV6iQ8Roo68C71yxP5hxsddm` : **READY**.
- Déploiement Vercel production `dpl_7Q2mhzt9RyAHRiuUxoQC8V6hE46d` commit `5669129efda34ff846d6c70ee5a8586cde9e604b` : **READY**, alias `euresia.vercel.app`, aucun problème d'alias.
- Post-production : release `culture-g-v3-1a211cb333447f7f`, 900 questions, 20 profils. 0 signalement enregistré au contrôle initial (normal avant usage).

## Limites de validation
Le pipeline du navigateur V2 et le pipeline d'acceptation anonyme étaient toujours en cours au dernier contrôle. L'accès direct HTTP depuis l'outil de vérification externe n'était pas disponible ; aucune recette manuelle d'envoi de signalement authentifié en production n'est revendiquée. Les tests d'API en mémoire vérifient les cinq sources (y compris la présentation), les autorisations, les doublons, les erreurs et le rate limit.

## Modération
Procédure de consultation et de résolution dans `docs/editorial/v3/CHANTIER_3_SIGNALEMENT_QUESTIONS.md`. Ne jamais mettre les corrections privées ni les commentaires des joueurs en accès public. Les correctifs éditoriaux futurs doivent créer une nouvelle release de contenu et conserver les anciens historiques.
