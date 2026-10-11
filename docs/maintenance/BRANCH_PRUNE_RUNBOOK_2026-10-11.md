# Lot 1 — Purge contrôlée des branches Git fusionnées

**Périmètre :** `titiduris-boop/euresia`. Liste verrouillée dans `docs/maintenance/branch-prune-2026-10-11.tsv` (59 refs / PR / SHA) issue de l'audit du 11/10/2026.

**État : exécution terminée le 11 octobre 2026.** Après une simulation réussie des 59 références, le script a supprimé les 59 branches via Git Bash / GitHub CLI. Vérification directe GitHub : **8 branches restantes**. Cette documentation conserve le mode opératoire à titre de traçabilité ; **ne pas relancer cette purge** car les branches ciblées n'existent plus. Le fichier temporaire `prune-branches.sh` a été retiré de la PR de rangement pour ne pas encombrer la racine de `main`.

### Procédure historique — déjà exécutée

Les étapes ci-dessous documentent la procédure utilisée lors de la purge. Elles ne sont plus à exécuter dans ce dépôt en l'état : le manifeste est périmé et le script temporaire a été retiré de la version à fusionner.

### Préparation

1. Installer GitHub CLI (`gh`) sur l'ordinateur utilisé, puis vérifier `gh auth status` (ne communiquer aucun jeton dans ChatGPT ni dans le dépôt).
2. Utiliser une copie locale récente du dépôt où figure la liste TSV, ou ouvrir la branche `chore/repository-cleanup-v1` depuis la PR #60.
3. Exécuter `bash ./prune-branches.sh` **sans** variable d'activation : le script vérifie toutes les branches et les PR en direct, puis affiche les 59 suppressions possibles en simulation.
4. Après une simulation complète et validée, exécuter `EURESIA_PRUNE_APPLY=YES bash ./prune-branches.sh` pour procéder aux suppressions. Chaque SHA est revérifié juste avant la suppression.

### Script Bash à exécuter depuis la racine du dépôt

```bash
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
```

**Sécurité (procédure historique) :** le script accepte les fins de ligne LF ou CRLF, ignore les lignes vides/commentaires et vérifie **la totalité des 59 branches avant toute suppression**. Il refuse les SHA modifiés, les PR non fusionnées, les doublons et les branches protégées. Une interruption pendant l'application peut laisser un lot partiellement supprimé ; effectuer un nouvel inventaire avant de réessayer.

La branche `fix/knowledge-show-all-trainable-v1` n'est pas dans la liste : elle a zéro commit en avance mais doit être confirmée séparément. Les cinq branches contenant des travaux non intégrés restent également exclues.

### Éviter que cela se reproduise

Depuis GitHub, dans **Settings → General → Pull Requests**, activer **Automatically delete head branches** si le réglage est disponible. Cette modification de paramétrage n'a pas été faite par ce rapport.
