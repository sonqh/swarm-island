#!/bin/bash
# Runs `swift test` and fails when the selection matched no test.
# `swift test --filter X` exits 0 in that case, so a typo would count as evidence.
# Usage: bash scripts/test.sh [swift test arguments]
set -uo pipefail

# Without Swift, use the result of the hosted Mac for this commit. docs/agents.md explains it.
if ! command -v swift >/dev/null; then
    exec node "$(dirname "$0")/hosted-mac.mjs" test "$@"
fi

log=$(mktemp)
trap 'rm -f "$log"' EXIT

swift test "$@" 2>&1 | tee "$log"
status=${PIPESTATUS[0]}
[ "$status" -eq 0 ] || exit "$status"

# Swift Testing prints "Test run with N tests". XCTest prints "Executed N tests".
if ! grep -Eq '(Test run with|Executed) [1-9][0-9]* tests?' "$log"; then
    echo "error: no test ran for: swift test $*" >&2
    exit 1
fi
