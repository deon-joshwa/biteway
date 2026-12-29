#!/usr/bin/env bash
# One-time repository bootstrap. Run from the folder that holds the scaffold.
# Usage: ./scripts/bootstrap-github.sh <repo-name> <partner-github-username> [private|public]
set -euo pipefail

REPO_NAME="${1:?usage: bootstrap-github.sh <repo-name> <partner-github-username> [private|public]}"
PARTNER="${2:?partner GitHub username is required}"
VISIBILITY="${3:-private}"

command -v gh >/dev/null 2>&1 || { echo "ERROR: GitHub CLI (gh) is not installed."; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "ERROR: run 'gh auth login' first."; exit 1; }
command -v git >/dev/null 2>&1 || { echo "ERROR: git is not installed."; exit 1; }
git config user.name >/dev/null 2>&1 && git config user.email >/dev/null 2>&1 || {
  echo "ERROR: set git identity: git config --global user.name ... and user.email ..."; exit 1; }

OWNER="$(gh api user --jq .login)"
echo "==> Owner: $OWNER, repo: $REPO_NAME, visibility: $VISIBILITY, partner: $PARTNER"

if [ ! -d .git ]; then
  git init -b main >/dev/null
fi
git add .
# Safety: never commit secrets or dependencies, even if .gitignore is changed by mistake.
if git diff --cached --name-only | grep -Eq '(^|/)\.env$|(^|/)node_modules/'; then
  echo "ERROR: secrets or node_modules staged. Fix .gitignore and retry."; git reset -q; exit 1
fi
if ! git diff --cached --quiet; then
  git commit -m "phase-0: initial scaffold"
fi

if gh repo view "$OWNER/$REPO_NAME" >/dev/null 2>&1; then
  echo "==> Repo already exists, pushing main."
  git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$OWNER/$REPO_NAME.git"
  git push -u origin main
else
  echo "==> Creating repo and pushing main."
  gh repo create "$OWNER/$REPO_NAME" --"$VISIBILITY" --source=. --remote=origin --push
fi

echo "==> Repository settings: squash merges only, delete branch after merge."
gh api -X PATCH "repos/$OWNER/$REPO_NAME" \
  -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false \
  -F delete_branch_on_merge=true >/dev/null

echo "==> Inviting partner: $PARTNER (write access)."
gh api -X PUT "repos/$OWNER/$REPO_NAME/collaborators/$PARTNER" -f permission=push >/dev/null || \
  echo "WARNING: could not invite $PARTNER. Check the username."

echo "==> Branch protection on main."
if gh api -X PUT "repos/$OWNER/$REPO_NAME/branches/main/protection" --input - >/dev/null 2>&1 <<'JSON'
{
  "required_status_checks": { "strict": true, "contexts": ["checks (server)", "checks (client)"] },
  "enforce_admins": false,
  "required_pull_request_reviews": { "required_approving_review_count": 1, "dismiss_stale_reviews": true },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON
then
  echo "    Protection applied."
else
  echo "WARNING: branch protection could not be applied. GitHub requires a paid plan for"
  echo "         protection on private repositories. Either upgrade, or re-run with 'public',"
  echo "         or add the rule manually in Settings > Branches (see GUIDE.md, part 2)."
fi

echo "==> Done: https://github.com/$OWNER/$REPO_NAME"
