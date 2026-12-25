#!/bin/bash
# The self test of the suite `everyday`: each value of the suite arrives. It also proves that the released binary
# has no text and no symbol of Bench.swift (011/D4).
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

bench=.build/bench/SwarmIsland.app/Contents/MacOS/SwarmIsland
released=dist/SwarmIsland.app/Contents/MacOS/SwarmIsland
marker=swarmisland-bench-report
# The BENCH binary must have the text and the symbols, or the searches below could not fail.
if ! grep -qa "$marker" "$bench"; then
    echo "error: the BENCH binary has no '$marker', so this check proves nothing" >&2
    exit 1
fi
if grep -qa "$marker" "$released"; then
    echo "error: the released binary has text of Bench.swift" >&2
    exit 1
fi
# Each symbol of the type `Bench` of the module, and of a type inside it, has this part in its mangled name.
# Keep the output of nm in a variable: `grep -q` in a pipe stops nm early, and pipefail then hides the match.
type=14SwarmIslandApp5Bench
symbols=$(nm "$bench")
if ! grep -q "$type" <<<"$symbols"; then
    echo "error: the BENCH binary has no symbol with '$type', so this check proves nothing" >&2
    exit 1
fi
symbols=$(nm "$released")
if grep -q "$type" <<<"$symbols"; then
    echo "error: the released binary has symbols of Bench.swift" >&2
    exit 1
fi
echo "the BENCH binary has the text and the symbols of Bench.swift and the released binary has none"
