#!/usr/bin/env bash

set -euo pipefail

branch="$(git branch --show-current)"
remote="origin"

if [ -z "$branch" ]; then
    echo "Cannot push because no branch is checked out." >&2
    exit 1
fi

# Use Git's configured credential helper (for example, Git Credential Manager).
# Do not create a separate plaintext token file inside .git.
git push -u "$remote" "$branch"
