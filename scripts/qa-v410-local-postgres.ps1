# Run from Windows PowerShell; local disposable PostgreSQL only.
$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Push-Location $root
$composeArgs = @("--project-name", "euresia-v410-local", "-f", "docker-compose.v410.yml")
$started = $false
try {
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw "Local Docker Desktop is required." }
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw "Node.js is required." }
    # PowerShell strips nested quotes in Docker Go templates on some Windows versions.
    # Inspect plain JSON instead; DOCKER_HOST must not redirect to a remote engine.
    if ($env:DOCKER_HOST -and $env:DOCKER_HOST -notmatch '^(npipe|unix)://') {
        throw "Remote DOCKER_HOST refused. Use a local Docker Desktop/Unix socket."
    }
    $contextName = ((& docker context show) | Select-Object -First 1)
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($contextName)) {
        throw "Unable to determine the active Docker context."
    }
    $contextRaw = @(& docker context inspect $contextName)
    if ($LASTEXITCODE -ne 0) { throw "Unable to inspect the active Docker context." }
    try {
        $contextObjects = ConvertFrom-Json -InputObject ($contextRaw -join [Environment]::NewLine)
        $endpoint = [string](@($contextObjects)[0].Endpoints.docker.Host)
    } catch {
        throw "Unable to parse the active Docker context JSON."
    }
    if ([string]::IsNullOrWhiteSpace($endpoint) -or $endpoint -notmatch '^(npipe|unix)://') {
        throw "Remote Docker context refused. Use a local Docker Desktop/Unix socket."
    }
    & docker compose version | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Docker Compose v2 is required." }
    & node scripts/test-v4107-public-proof.mts
    if ($LASTEXITCODE -ne 0) { throw "V4.10.7 Node canonicalization QA failed." }
    # Syntax of the local-only HTTP QA must be valid before launching Docker.
    & node --check scripts/test-v41010-loopback-http.mjs
    if ($LASTEXITCODE -ne 0) { throw "V4.10.10 HTTP QA syntax check failed." }
    $env:EURESIA_V410_DB_PASSWORD = [guid]::NewGuid().ToString("N")
    $env:EURESIA_V410_LAB_CONFIRMED = "LOCAL_DISPOSABLE_DB_ONLY"
    $running = @(& docker compose @composeArgs ps --all --quiet)
    if ($LASTEXITCODE -ne 0) { throw "Unable to inspect existing lab containers." }
    if (@($running | Where-Object { $_ -and $_.Trim() }).Count -gt 0) {
        throw "Lab already exists; no container will be changed. Inspect it manually."
    }
    $started = $true
    & docker compose @composeArgs up -d --wait --wait-timeout 90
    if ($LASTEXITCODE -ne 0) { throw "Local PostgreSQL failed to become healthy." }
    foreach ($file in @("v496_isolated_lab.sql", "v496_isolated_qa.sql", "v4102_local_atomic_shadow.sql", "v4102_local_atomic_shadow_qa.sql", "v4104_local_presentations.sql", "v4104_local_presentations_qa.sql")) {
        $path = "sql/$file"
        if (-not (Test-Path $path)) { throw "Missing $path" }
        & docker compose @composeArgs cp $path "postgres:/tmp/$file"
        if ($LASTEXITCODE -ne 0) { throw "Copy failed: $file" }
        & docker compose @composeArgs exec -T postgres psql -X -v ON_ERROR_STOP=1 -U euresia_lab -d euresia_v496_sandbox -f "/tmp/$file"
        if ($LASTEXITCODE -ne 0) { throw "PostgreSQL QA failed: $file" }
    }
    & node scripts/test-v410-postgres-concurrency.mjs
    if ($LASTEXITCODE -ne 0) { throw "Concurrent PostgreSQL QA failed." }
    & node scripts/test-v4102-atomic-shadow-concurrency.mjs
    if ($LASTEXITCODE -ne 0) { throw "Atomic canonical+shadow concurrency QA failed." }
    & node scripts/test-v4104-presentation-concurrency.mjs
    if ($LASTEXITCODE -ne 0) { throw "V4.10.4 presentation concurrency QA failed." }
    # Install v4.10.6 only AFTER previous concurrency tests for backward compatibility.
    foreach ($file in @("v4106_local_evidence_links.sql", "v4106_local_evidence_links_qa.sql")) {
        $path = "sql/$file"
        if (-not (Test-Path $path)) { throw "Missing $path" }
        & docker compose @composeArgs cp $path "postgres:/tmp/$file"
        if ($LASTEXITCODE -ne 0) { throw "Copy failed: $file" }
        & docker compose @composeArgs exec -T postgres psql -X -v ON_ERROR_STOP=1 -U euresia_lab -d euresia_v496_sandbox -f "/tmp/$file"
        if ($LASTEXITCODE -ne 0) { throw "V4.10.6 PostgreSQL QA failed: $file" }
    }
    & node scripts/test-v4106-linked-concurrency.mjs
    if ($LASTEXITCODE -ne 0) { throw "V4.10.6 concurrent linked-evidence QA failed." }
    # Canonicalization parity is tested only on ephemeral synthetic fixtures.
    foreach ($file in @("v4107_local_canonical_proof.sql", "v4107_local_canonical_proof_qa.sql")) {
        $path = "sql/$file"
        if (-not (Test-Path $path)) { throw "Missing $path" }
        & docker compose @composeArgs cp $path "postgres:/tmp/$file"
        if ($LASTEXITCODE -ne 0) { throw "Copy failed: $file" }
        & docker compose @composeArgs exec -T postgres psql -X -v ON_ERROR_STOP=1 -U euresia_lab -d euresia_v496_sandbox -f "/tmp/$file"
        if ($LASTEXITCODE -ne 0) { throw "V4.10.7 PostgreSQL canonicalization QA failed: $file" }
    }
    # V4.10.9 is strictly local: attach versioned proof to presentation and answer.
    foreach ($file in @("v4109_local_proved_capture.sql", "v4109_local_proved_capture_qa.sql")) {
        $path = "sql/$file"
        if (-not (Test-Path $path)) { throw "Missing $path" }
        & docker compose @composeArgs cp $path "postgres:/tmp/$file"
        if ($LASTEXITCODE -ne 0) { throw "Copy failed: $file" }
        & docker compose @composeArgs exec -T postgres psql -X -v ON_ERROR_STOP=1 -U euresia_lab -d euresia_v496_sandbox -f "/tmp/$file"
        if ($LASTEXITCODE -ne 0) { throw "V4.10.9 PostgreSQL QA failed: $file" }
    }
    & node scripts/test-v4109-proved-concurrency.mjs
    if ($LASTEXITCODE -ne 0) { throw "V4.10.9 proved capture concurrency QA failed." }
    # V4.10.10 uses a synthetic Bearer session and localhost-only HTTP server.
    # It does NOT connect to public game routes or real player accounts.
    & node scripts/test-v41010-loopback-http.mjs
    if ($LASTEXITCODE -ne 0) { throw "V4.10.10 loopback HTTP integration QA failed." }
    Write-Host "PASS V4.10: local disposable PostgreSQL and concurrent QA"
} finally {
    if ($started) { & docker compose @composeArgs down --volumes --remove-orphans }
    Remove-Item Env:EURESIA_V410_DB_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:EURESIA_V410_LAB_CONFIRMED -ErrorAction SilentlyContinue
    Pop-Location
}
