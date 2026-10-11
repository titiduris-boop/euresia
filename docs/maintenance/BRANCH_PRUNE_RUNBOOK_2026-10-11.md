# Lot 1 — Purge contrôlée des branches Git fusionnées

**Périmètre :** `titiduris-boop/euresia`. Liste verrouillée dans `docs/maintenance/branch-prune-2026-10-11.tsv` (59 refs / PR / SHA) issue de l'audit du 11/10/2026.

**État :** l'API GitHub connectée dans cette conversation permet de lire et modifier les fichiers, mais ne fournit **pas de suppression de référence Git**. Les branches ne sont donc **pas encore supprimées**. La procédure ci-dessous doit être lancée avec un compte GitHub disposant des droits d'écriture, via Git Bash, WSL ou macOS/Linux.

### Préparation

1. Installer GitHub CLI (`gh`) sur l'ordinateur utilisé, puis vérifier `gh auth status` (ne communiquer aucun jeton dans ChatGPT ni dans le dépôt).
2. Utiliser une copie locale récente du dépôt où figure la liste TSV, ou ouvrir la branche `chore/repository-cleanup-v1` depuis la PR #60.
3. Exécuter le script **sans** variable d'activation : il vérifie l'état des branches en direct et affiche seulement les suppressions possibles.
4. Si le rapport de prévisualisation est cohérent, exécuter avec `EURESIA_PRUNE_APPLY=YES` pour appliquer les suppressions.

### Script Bash à exécuter depuis la racine du dépôt

```bash
#!/usr/bin/env bash
set -euo pipefail
repo='titiduris-boop/euresia'
manifest='docs/maintenance/branch-prune-2026-10-11.tsv'
apply="${EURESIA_PRUNE_APPLY:-NO}"

command -v gh >/dev/null || { echo 'GitHub CLI (gh) est requis.' >&2; exit 1; }
test -f "$manifest" || { echo 'Manifest introuvable.' >&2; exit 1; }
gh auth status >/dev/null || { echo 'Connexion GitHub CLI requise.' >&2; exit 1; }

while IFS=$'\t' read -r branch pr_number expected_sha; do
  expected_sha="${expected_sha%$'\r'}"  # Windows: strip CR if TSV has CRLF
  [[ "$branch" == 'branch' || "$branch" == 'main' || "$branch" == 'chore/repository-cleanup-v1' || -z "$branch" || "$branch" == \#* ]] && continue
  [[ "$pr_number" =~ ^[0-9]+$ && "$expected_sha" =~ ^[a-f0-9]{40}$ ]] || { echo "Format suspect : $branch" >&2; exit 1; }

  current_sha="$(gh api "repos/$repo/git/ref/heads/$branch" --jq '.object.sha')"
  pr_data="$(gh api "repos/$repo/pulls/$pr_number" --jq '[.merged_at, .head.ref, .head.sha] | @tsv')"
  IFS=$'\t' read -r merged_at pr_branch pr_sha <<< "$pr_data"
  if [[ "$current_sha" != "$expected_sha" || "$pr_sha" != "$expected_sha" || "$pr_branch" != "$branch" || -z "$merged_at" || "$merged_at" == 'null' ]]; then
    echo "BLOQUÉ : $branch (SHA/PR/merge différent)" >&2
    exit 1
  fi

  if [[ "$apply" == 'YES' ]]; then
    gh api --method DELETE "repos/$repo/git/refs/heads/$branch" >/dev/null
    echo "SUPPRIMÉ : $branch (PR #$pr_number)"
  else
    echo "DRY-RUN : supprimer $branch (PR #$pr_number)"
  fi
done < "$manifest"
```

**Sécurité :** le script refuse les SHA modifiés, les PR non fusionnées et les deux branches explicitement protégées. Une interruption arrête la procédure ; relancer le script reprendra au premier élément du manifest et échouera sur une ref déjà supprimée : en cas d'exécution partielle, mettre le manifest à jour après audit avant de reprendre.

La branche `fix/knowledge-show-all-trainable-v1` n'est pas dans la liste : elle a zéro commit en avance mais doit être confirmée séparément. Les cinq branches contenant des travaux non intégrés restent également exclues.

### Éviter que cela se reproduise

Depuis GitHub, dans **Settings → General → Pull Requests**, activer **Automatically delete head branches** si le réglage est disponible. Cette modification de paramétrage n'a pas été faite par ce rapport.
