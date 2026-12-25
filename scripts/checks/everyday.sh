#!/bin/bash
# The self test of the suite `everyday`: each value of the suite arrives. It also proves that the released binary
# has no text of Bench.swift (011/D4).
set -euo pipefail
cd "$(dirname "$0")/../.."

# A full report refuses a changed tree, so a run of the suite must not change it.
before=$(git status --porcelain)
bash Benchmarks/run.sh --suite everyday --self-test
if [ "$(git status --porcelain)" != "$before" ]; then
    echo "error: the suite changed the working tree" >&2
    git status --short >&2
    exit 1
fi

marker=swarmisland-bench-report
# The BENCH binary must have the text, or the search below could not fail.
if ! grep -qa "$marker" .build/bench/SwarmIsland.app/Contents/MacOS/SwarmIsland; then
    echo "error: the BENCH binary has no '$marker', so this check proves nothing" >&2
    exit 1
fi
if grep -qa "$marker" dist/SwarmIsland.app/Contents/MacOS/SwarmIsland; then
    echo "error: the released binary has text of Bench.swift" >&2
    exit 1
fi
echo "the BENCH binary has '$marker' and the released binary does not"
