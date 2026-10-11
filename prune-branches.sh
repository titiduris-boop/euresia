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
