#!/usr/bin/env bash
set -euo pipefail
repo='titiduris-boop/euresia'
manifest='docs/maintenance/branch-prune-2026-10-11.tsv'
apply="${EURESIA_PRUNE_APPLY:-NO}"
expected_count=59

command -v gh >/dev/null || { echo 'GitHub CLI (gh) est requis.' >&2; exit 1; }
test -f "$manifest" || { echo 'Manifest introuvable.' >&2; exit 1; }
gh auth status >/dev/null || { echo 'Connexion GitHub CLI requise.' >&2; exit 1; }
[[ "$apply" == 'NO' || "$apply" == 'YES' ]] || { echo 'EURESIA_PRUNE_APPLY doit etre NO ou YES.' >&2; exit 1; }

declare -a branches=() prs=() shas=()
declare -A seen=()
while IFS=$'\t' read -r branch pr_number expected_sha || [[ -n "$branch$pr_number$expected_sha" ]]; do
  branch="${branch%$'\r'}"
  pr_number="${pr_number%$'\r'}"
  expected_sha="${expected_sha%$'\r'}"
  [[ -z "${branch//[[:space:]]/}" || "$branch" == 'branch' || "$branch" == \#* ]] && continue
  [[ "$branch" != 'main' && "$branch" != 'chore/repository-cleanup-v1' ]] || { echo "Branche protegee dans le manifest : $branch" >&2; exit 1; }
  [[ "$branch" =~ ^[A-Za-z0-9._/-]+$ && "$pr_number" =~ ^[0-9]+$ && "$expected_sha" =~ ^[a-f0-9]{40}$ ]] || { echo "Format suspect : $branch" >&2; exit 1; }
  [[ -z "${seen[$branch]+x}" ]] || { echo "Branche repetee : $branch" >&2; exit 1; }
  seen["$branch"]=1
  branches+=("$branch")
  prs+=("$pr_number")
  shas+=("$expected_sha")
done < "$manifest"

[[ ${#branches[@]} -eq $expected_count ]] || { echo "Nombre de branches inattendu : ${#branches[@]} (attendu : $expected_count)" >&2; exit 1; }
echo "Verification des $expected_count branches avant toute suppression..."
for ((i=0; i<expected_count; i++)); do
  branch="${branches[i]}"
  pr_number="${prs[i]}"
  expected_sha="${shas[i]}"
  current_sha="$(gh api "repos/$repo/git/ref/heads/$branch" --jq '.object.sha')"
  pr_data="$(gh api "repos/$repo/pulls/$pr_number" --jq '[.merged_at, .head.ref, .head.sha] | @tsv')"
  IFS=$'\t' read -r merged_at pr_branch pr_sha <<< "$pr_data"
  [[ "$current_sha" == "$expected_sha" && "$pr_sha" == "$expected_sha" && "$pr_branch" == "$branch" && -n "$merged_at" && "$merged_at" != 'null' ]] || { echo "BLOQUE : $branch (SHA/PR/merge different)" >&2; exit 1; }
  printf 'VERIFIE %02d/%02d : %s\n' "$((i + 1))" "$expected_count" "$branch"
done

if [[ "$apply" == 'YES' ]]; then
  echo "Toutes les branches ont ete verifiees. Suppression demandee."
  for ((i=0; i<expected_count; i++)); do
    branch="${branches[i]}"
    current_sha="$(gh api "repos/$repo/git/ref/heads/$branch" --jq '.object.sha')"
    [[ "$current_sha" == "${shas[i]}" ]] || { echo "BLOQUE : $branch a change depuis la verification" >&2; exit 1; }
    gh api --method DELETE "repos/$repo/git/refs/heads/$branch" >/dev/null
    echo "SUPPRIME : $branch (PR #${prs[i]})"
  done
  echo "Suppression terminee : $expected_count branches."
else
  for ((i=0; i<expected_count; i++)); do
    echo "DRY-RUN : supprimer ${branches[i]} (PR #${prs[i]})"
  done
  echo "Simulation terminee : $expected_count branches verifiees, aucune suppression."
fi
