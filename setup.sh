#!/usr/bin/env bash
# ==============================================================================
# Coasty Rescue — first-time GitHub publish script
# ==============================================================================
# Drops the supply-chain details into a one-shot script that:
#   1. Initializes git at the project root (one repo, not two).
#   2. Stages everything (gitignore drops private notes + node_modules).
#   3. Creates the public GitHub repo via `gh` with a polished About section.
#   4. Pushes master to main on the new repo.
#   5. Adds Discover topics so the repo shows up in the right searches.
#
# Run once on your machine, after `gh auth login`.
# ==============================================================================

set -euo pipefail

# Where this script lives (the project root).
PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_ROOT"

REPO_NAME="coasty-rescue"
DESCRIPTION="A healthcare payer portal that fights your automation tools. A computer-use agent that fights back. Coasty Rescue submits prior-auth claims against a deliberately adversarial payer portal — six staged UI mutations mid-task, human-approval gate before submit, full audit trail on the report. Synthetic data only."
HOMEPAGE="https://web-two-rouge-80.vercel.app"

echo ">> [1/6] Clean up any leftover web/ subdir + stale node_modules"
if [ -d web ]; then
  rm -rf web
  echo "    removed web/"
fi

echo ">> [2/6] npm install at project root"
if [ ! -d node_modules ]; then
  npm install
fi

echo ">> [3/6] git init at project root (one repo, not two)"
if [ ! -d .git ]; then
  git init -b main
fi

echo ">> [4/6] Stage everything (gitignore drops private notes + node_modules)"
git add .
git status --short | head -20

echo ">> [5/6] gh: create public repo with rich About section"
# If the repo doesn't exist yet, create it + push in one shot.
# If it exists, skip creation and push commits.
if ! gh repo view "$REPO_NAME" >/dev/null 2>&1; then
  gh repo create "$REPO_NAME" \
    --public \
    --description "$DESCRIPTION" \
    --homepage "$HOMEPAGE" \
    --disable-wiki \
    --enable-issues \
    --enable-discussions \
    --source=. \
    --push \
    -y
else
  echo "    $REPO_NAME already exists; pushing commits instead."
  git push -u origin main
fi

echo ">> [6/6] Tag the release + add repo topics"
git tag -d v2.0.0 2>/dev/null || true
git tag v2.0.0 || true

gh repo edit "$REPO_NAME" \
  --add-topic "coasty" \
  --add-topic "computer-use" \
  --add-topic "ai-agents" \
  --add-topic "prior-authorization" \
  --add-topic "healthcare" \
  --add-topic "nextjs" \
  --add-topic "typescript" \
  --add-topic "rpa" \
  --add-topic "automation" \
  --add-topic "computer-use-agent"

echo
echo "🎉 Done. Visit your repo:"
gh repo view "$REPO_NAME" --web
