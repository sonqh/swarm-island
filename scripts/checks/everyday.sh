#!/bin/bash
# The self test of the suite `everyday`: each value of the suite arrives. It also proves that the released binary
# has no text of Bench.swift (011/D4).
set -euo pipefail
cd "$(dirname "$0")/../.."

# TEMPORARY probe: does `heap` count the registrations of a notification center?
probe=$(mktemp -d)
cat >"$probe/p.swift" <<'SWIFT'
import AppKit
final class Hearer: NSObject { @objc func hear(_ n: Notification) {} }
let count = Int(CommandLine.arguments[1]) ?? 0
var kept: [Any] = []
for i in 0..<count {
    kept.append(NotificationCenter.default.addObserver(forName: .init("block\(i)"), object: nil, queue: nil) { _ in })
    let hearer = Hearer()
    NotificationCenter.default.addObserver(hearer, selector: #selector(Hearer.hear), name: .init("selector\(i)"), object: nil)
    kept.append(hearer)
}
RunLoop.main.run()
SWIFT
if swiftc "$probe/p.swift" -o "$probe/p"; then
    for count in 0 1000; do
        "$probe/p" $count &
        pid=$!
        sleep 2
        heap $pid >"$probe/$count.txt" 2>&1 &
        tool=$!
        for _ in $(seq 40); do [ -n "$(jobs -r | grep heap || true)" ] || break; sleep 1; done
        kill $tool 2>/dev/null || true
        kill $pid
        wait $pid 2>/dev/null || true
        echo "PROBE heap with $count registrations of each kind: $(wc -l <"$probe/$count.txt") lines"
        head -5 "$probe/$count.txt" | sed 's/^/PROBE /'
        grep -iE "notification|observer|CFX" "$probe/$count.txt" | head -30 | sed 's/^/PROBE /' || true
    done
fi
rm -rf "$probe"

started=$SECONDS
bash Benchmarks/run.sh --suite everyday --self-test
echo "the self test took $((SECONDS - started)) s"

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
