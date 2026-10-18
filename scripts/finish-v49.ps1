# EURÉSIA V4.9 FINAL — safe local build, scoped commits, NO PUSH, NO DEPLOY.
# Run from any location: pwsh -File scripts/finish-v49.ps1 -Commit
param([switch]$Commit)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $root
function CheckLastExit([string]$label){ if($LASTEXITCODE -ne 0){throw "$label failed (code $LASTEXITCODE)"} }
$branch = (& git branch --show-current).Trim(); CheckLastExit 'git branch'
if($branch -ne 'feat/culture-g-v3-integration-staging'){throw "Unexpected branch $branch. No changes made."}
& git merge-base --is-ancestor 7cf3f08 HEAD
CheckLastExit 'Expected V4.9.4 base commit 7cf3f08'

$v495 = @(
 'INSTALLER_V4_9_5.md',
 'app/admin/v4-lab/capture/page.tsx',
 'docs/maintenance/SCORING_V4_9_5_CAPTURE_TRANSACTION_DESIGN.md',
 'lib/admin/scoring-snapshot-fixtures-v4-9-5.ts',
 'lib/admin/scoring-snapshot-protocol-v4-9-5.ts',
 'reports/V495_AUDIT_ET_CRITERES_QA.md',
 'scripts/test-admin-scoring-capture-v4-9-5.mts',
 'sql/qa-v4-9-5-read-only.sql'
)
$v496 = @(
 'INSTALLER_V49_FIN.md',
 'lib/admin/scoring-capture-receipt-v4-9-6.ts',
 'scripts/test-scoring-capture-v4-9-6.mts',
 'scripts/run-v496-postgres.mjs',
 'scripts/finish-v49.ps1',
 'sql/v496_isolated_lab.sql',
 'sql/v496_isolated_qa.sql',
 'docs/maintenance/V49_CLOTURE_ET_SECURITE.md',
 'reports/V496_RECETTE_ET_LIMITES.md'
)
$allowed = @($v495 + $v496)
foreach($item in $allowed){if(-not (Test-Path -LiteralPath $item -PathType Leaf)){throw "Missing expected file: $item"}}
$trackedChanges = @(& git diff --name-only)
foreach($item in $trackedChanges){if($item -and ($allowed -notcontains $item)){throw "Modified tracked file outside V4.9 scope: $item"}}
$staged = @(& git diff --cached --name-only)
foreach($item in $staged){if($item -and ($allowed -notcontains $item)){throw "Already staged unexpected file: $item"}}
$danger = @(& git status --porcelain -- app/api/attempts/route.ts app/api/mission-runs/complete/route.ts)
if($danger.Count -ne 0){throw 'Active attempt/completion route has uncommitted changes; review first.'}
# Fix the known literal HTML entity in the V4.9.5 navigation, only in commit mode.
if($Commit){
 $pagePath = Join-Path $root 'app/admin/v4-lab/capture/page.tsx'
 $source = [System.IO.File]::ReadAllText($pagePath)
 if($source.Contains('&nearr;')){
  $newSource = $source.Replace('&nearr;', [string][char]0x2197)
  $utf8 = [System.Text.UTF8Encoding]::new($false)
  [System.IO.File]::WriteAllText($pagePath, $newSource, $utf8)
  Write-Host 'Corrected V4.9.5 comparison arrow.'
 }
}

Write-Host 'Running V4.9.5 tests...'
& node scripts/test-admin-scoring-capture-v4-9-5.mts; CheckLastExit 'V4.9.5 QA'
Write-Host 'Running 27 V4.9.6 reference scenarios...'
& node --experimental-strip-types scripts/test-scoring-capture-v4-9-6.mts; CheckLastExit 'V4.9.6 QA'
Write-Host 'Running full existing local validation...'
& npm run check:local; CheckLastExit 'check:local'
Write-Host 'Running production-mode build on local code...'
& npm run build; CheckLastExit 'build'
Write-Host 'PASS V4.9: lab checks and local build. SQL atomicity remains untested until isolated PostgreSQL execution.'
if(-not $Commit){Write-Host 'Verify-only mode: no commits created. Rerun with -Commit to save exclusively V4.9.5 and V4.9.6.';exit 0}

function ScopedCommit([string[]]$files,[string]$message){
 & git add -- $files; CheckLastExit 'git add'
 $currentlyStaged = @(& git diff --cached --name-only)
 foreach($file in $currentlyStaged){if($file -and ($files -notcontains $file)){throw "Unsafe staged extra file: $file"}}
 & git diff --cached --check; CheckLastExit 'git staged checks'
 & git diff --cached --quiet
 if($LASTEXITCODE -eq 0){ Write-Host "Already committed: $message"; return }
 if($LASTEXITCODE -ne 1){throw 'git diff failure'}
 & git commit -m $message; CheckLastExit 'git commit'
}
ScopedCommit $v495 'feat(v4.9.5): add transactional snapshot validation laboratory'
ScopedCommit $v496 'feat(v4.9.6): add isolated transactional envelope QA and V4.9 release gates'
& git log -2 --oneline; CheckLastExit 'git log'
& git status --short; CheckLastExit 'git status'
Write-Host 'V4.9 saved LOCALLY. No push, tag, migration or deployment performed.'
