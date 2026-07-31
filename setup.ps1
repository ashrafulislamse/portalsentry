# ==============================================================================
# Coasty Rescue — first-time GitHub publish script (PowerShell)
# ==============================================================================
# One-shot publish, equivalent to setup.sh:
#   1. Drops the leftover web/ subdirectory (and its node_modules).
#   2. Runs `npm install` at the project root.
#   3. Initializes a single git repo at the project root.
#   4. Stages + commits + creates the public GitHub repo via `gh`.
#   5. Pushes master to main on the new repo.
#   6. Adds Discover topics + the v2.0.0 tag.
#
# Run once from PowerShell. Requires `gh auth login` to have completed earlier.
# ==============================================================================

$ErrorActionPreference = "Stop"

$PROJECT_ROOT = $PSScriptRoot
Set-Location $PROJECT_ROOT

$REPO_NAME       = "coasty-rescue"
$DESCRIPTION    = "A healthcare payer portal that fights your automation tools. A computer-use agent that fights back. Coasty Rescue submits prior-auth claims against a deliberately adversarial payer portal — six staged UI mutations mid-task, human-approval gate before submit, full audit trail on the report. Synthetic data only."
$HOMEPAGE       = "https://web-two-rouge-80.vercel.app"

function Step($n, $msg) {
    Write-Host ">> [$n/6] $msg"
}

# ------------------------------------------------------------------------------
Step 1 "Clean up the leftover web/ subdirectory + its node_modules"
if (Test-Path "web") {
    Remove-Item "web" -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "    removed web/"
}

# ------------------------------------------------------------------------------
Step 2 "npm install at the project root"
if (-not (Test-Path "node_modules")) {
    npm install
}

# ------------------------------------------------------------------------------
Step 3 "git init at the project root (one repo, not nested web/.git)"
if (-not (Test-Path ".git")) {
    git init -b main
}

# ------------------------------------------------------------------------------
Step 4 "Stage everything (.gitignore drops private notes + node_modules)"
git add .
git status --short | Select-Object -First 20

# ------------------------------------------------------------------------------
Step 5 "gh: create the public repo + push in one step"
# Skip creation if it already exists; in that case we just push.
$exists = gh repo view $REPO_NAME 2>$null
if ($LASTEXITCODE -ne 0) {
    gh repo create $REPO_NAME `
        --public `
        --description $DESCRIPTION `
        --homepage $HOMEPAGE `
        --disable-wiki `
        --enable-issues `
        --enable-discussions `
        --source=. `
        --push `
        -y
} else {
    Write-Host "    $REPO_NAME already exists; pushing commits instead."
    git push -u origin main
}

# ------------------------------------------------------------------------------
Step 6 "Tag the release + add Discover topics"
git tag v2.0.0 2>$null
git push origin v2.0.0 2>$null

gh repo edit $REPO_NAME `
    --add-topic "coasty" `
    --add-topic "computer-use" `
    --add-topic "computer-use-agent" `
    --add-topic "ai-agents" `
    --add-topic "prior-authorization" `
    --add-topic "healthcare" `
    --add-topic "nextjs" `
    --add-topic "typescript" `
    --add-topic "rpa" `
    --add-topic "automation"

# ------------------------------------------------------------------------------
Write-Host ""
Write-Host "Done. Visit your repo:" -ForegroundColor Green
gh repo view $REPO_NAME --web
