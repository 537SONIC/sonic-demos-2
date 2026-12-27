#!/usr/bin/env bash
set -euo pipefail
# Use the event's actual base also on pushes containing several commits.
if [[ -n "${GITHUB_EVENT_PATH:-}" ]]; then
  base=$(python3 -c 'import json,sys; e=json.load(open(sys.argv[1])); print(e.get("before") or e.get("pull_request",{}).get("base",{}).get("sha",""))' "$GITHUB_EVENT_PATH")
  if [[ "$base" =~ ^[0-9a-f]{40}$ && "$base" != 0000000000000000000000000000000000000000 ]]; then
    git cat-file -e "$base^{commit}" 2>/dev/null || git fetch --no-tags --depth=1 origin "$base"
  elif [[ "$GITHUB_EVENT_NAME" == push && "$GITHUB_REF" != refs/heads/main ]]; then
    git fetch --no-tags --depth=1 origin main:refs/remotes/origin/main
  fi
fi
python3 -m unittest discover -s .github/arcade -p 'test_*.py'
python3 -B .github/arcade/preflight.py "$@"
