#!/bin/bash
# The self test of the suite `everyday`: each value of the suite arrives. It also proves that the released binary
# has no text of Bench.swift (011/D4).
set -euo pipefail
cd "$(dirname "$0")/../.."

started=$SECONDS
bash Benchmarks/run.sh --suite everyday --self-test
echo "the self test took $((SECONDS - started)) s"
echo "PROBE bash on PATH $(bash -c 'echo $BASH_VERSION'), /bin/bash $(/bin/bash -c 'echo $BASH_VERSION')"
sleep 120 &
helper=$!
/bin/bash Benchmarks/run.sh --suite everyday --self-test --helper sleep || echo "PROBE run with a helper ended with $?"
kill $helper
grep -E '"name"|processesSeen|"result"' Benchmarks/local/everyday.json | head -40 | sed 's/^/PROBE /'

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
