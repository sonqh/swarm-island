#!/bin/bash
# Runs each check in scripts/checks/ on the hosted Mac. A change adds its check as a new file there.
# A check takes no argument, starts in the root of the repository, leaves the working tree as it was,
# ends within three minutes and reads no secret. Exit code 0 is the only pass.
# Usage: bash scripts/checks.sh
set -uo pipefail
cd "$(dirname "$0")/.."
shopt -s nullglob

checks=(scripts/checks/*.sh)
if [ ${#checks[@]} -eq 0 ]; then
    echo "no check"
    exit 0
fi

failed=()
for check in "${checks[@]}"; do
    echo "== $check"
    bash "$check" </dev/null || failed+=("$check")
done
if [ ${#failed[@]} -gt 0 ]; then
    printf '::error::check failed: %s\n' "${failed[@]}"
    exit 1
fi
echo "${#checks[@]} checks passed"
