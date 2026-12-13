#!/usr/bin/env bash
# Refuse to let a secret-shaped file reach a commit. Adapted from the mePro kit.
#
#   bash scripts/guard-secrets.sh <repo-dir>
#
# Run after staging and before every commit. Reports paths only; never opens file contents
# except to look for key-shaped strings in the staged diff. Exits 2 on a hit.
set -euo pipefail
repo="${1:-.}"

staged="$(git -C "$repo" diff --cached --name-only)"
[ -n "$staged" ] || { echo "guard: nothing staged in $repo"; exit 0; }

bad="$(printf '%s\n' "$staged" | grep -Ei \
  -e '(^|/)\.env($|\.)' \
  -e '\.(pem|key|pfx|p12)$' \
  -e '(^|/)id_(rsa|ed25519)' \
  -e '(^|/)service-account.*\.json$' \
  -e '(^|/)\.vercel/' \
  | grep -viE '\.env\.(example|sample|template)$' || true)"

if [ -n "$bad" ]; then
  echo "BLOCKED: secret-shaped files are staged in $repo:" >&2
  printf '  %s\n' $bad >&2
  echo "Unstage them:  git -C \"$repo\" restore --staged <path>   (before the first commit: git rm --cached <path>)" >&2
  exit 2
fi

# Key-shaped strings in the staged diff (added lines only).
leaks="$(git -C "$repo" diff --cached -U0 | grep -E '^\+' | grep -Eo \
  'sk_live_[A-Za-z0-9]+|sk_test_[A-Za-z0-9]{20,}|rk_(live|test)_[A-Za-z0-9]{20,}|whsec_[A-Za-z0-9]{20,}|phc_[A-Za-z0-9]{20,}|eyJhbGciOi[A-Za-z0-9_-]{40,}' \
  | sed -E 's/(.{10}).*/\1.../' || true)"
if [ -n "$leaks" ]; then
  echo "BLOCKED: key-shaped strings in the staged diff (first 10 chars shown):" >&2
  printf '  %s\n' $leaks >&2
  echo "Move them to environment variables and restage." >&2
  exit 2
fi

echo "guard: clean, $(printf '%s\n' "$staged" | wc -l | tr -d ' ') staged file(s), no secrets"
