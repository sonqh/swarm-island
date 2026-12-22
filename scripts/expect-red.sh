#!/bin/bash
# For a commit whose subject starts with "red: ". Succeeds only when a test or the compiler fails.
# Any other failure, for example a missing tool, stays a failure. docs/agents.md explains it.
set -uo pipefail

log=$(mktemp)
trap 'rm -f "$log"' EXIT

if { swift build --build-tests && bash "$(dirname "$0")/test.sh" --skip-build; } 2>&1 | tee "$log"; then
    echo "::error::This commit is marked red, but all its tests pass. Use another prefix."
    exit 1
fi
if ! grep -Eq '✘|\.swift:[0-9]+(:[0-9]+)?: .*error:' "$log"; then
    echo "::error::No test and no source file failed. This is not the failure that a red commit expects."
    exit 1
fi
echo "The tests fail, as the commit says."
