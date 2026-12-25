#!/bin/bash
# The measurement suites of docs/performance.md. The suite `everyday` measures the released build idle and then
# the first frame and the panel lifecycle in a BENCH build (011/D2).
# Usage: bash Benchmarks/run.sh --suite everyday [--self-test] [--helper NAME]...
# The results are in Benchmarks/local/. Exit 0 only when the report passes, or when a self test is complete.
# A full run asks once for `yes`, when every feature is on and the island is closed again. Then it settles.
# Set SIGN_IDENTITY as for scripts/app.sh, so that both builds keep the access to the calendar.
set -euo pipefail
cd "$(dirname "$0")/.."

usage() {
    echo "usage: run.sh --suite everyday [--self-test] [--helper NAME]..." >&2
    exit 2
}

suite=
self_test=
helpers=()
while [ $# -gt 0 ]; do
    case "$1" in
        --suite)
            [ $# -ge 2 ] || usage
            suite=$2
            shift 2
            ;;
        --self-test)
            self_test=--self-test
            shift
            ;;
        --helper)
            [ $# -ge 2 ] || usage
            case "$2" in "" | */* | *=*) usage ;; esac
            helpers+=("$2")
            shift 2
            ;;
        *) usage ;;
    esac
done
[ "$suite" = everyday ] || usage

for tool in swift node codesign; do
    command -v "$tool" >/dev/null || { echo "error: $tool is missing" >&2; exit 2; }
done
if pgrep -x SwarmIsland >/dev/null; then
    echo "error: quit the running SwarmIsland first" >&2
    exit 2
fi

if [ -n "$self_test" ]; then
    idle=5 settle=3 openings=3 cycles=10 wait=1 bench_limit=90
else
    idle=1800 settle=60 openings=100 cycles=1000 wait=60 bench_limit=1800
fi

out=Benchmarks/local
raw=$out/everyday-raw
# A run that stops early must not leave the report of an older run.
rm -rf "$raw" "$out/everyday.json" "$out/everyday-summary.txt"
mkdir -p "$raw"

bash scripts/app.sh
app=dist/SwarmIsland.app/Contents/MacOS/SwarmIsland

# The BENCH build has its own scratch path, so that it never replaces the released build.
build=(swift build -c release --arch arm64 -Xswiftc -DBENCH --scratch-path .build/bench)
"${build[@]}"
bundle=.build/bench/SwarmIsland.app
rm -rf "$bundle"
mkdir -p "$bundle/Contents/MacOS"
cp "$("${build[@]}" --show-bin-path)/SwarmIslandApp" "$bundle/Contents/MacOS/SwarmIsland"
cp Support/Info.plist "$bundle/Contents/Info.plist"
codesign --force --options runtime --entitlements Support/SwarmIsland.entitlements \
    --sign "${SIGN_IDENTITY:--}" "$bundle"

# Ask the job table and not `kill -0`, because macOS can give the number to another process. The table holds
# only the processes of this script.
running() {
    jobs -pr >"$raw/jobs"
    grep -qx "$1" "$raw/jobs"
}
trap 'for pid in $(jobs -pr); do kill "$pid" 2>/dev/null || true; done' EXIT

"$app" </dev/null >/dev/null &
idle_app=$!
echo "The app has process ID $idle_app."
features=
if [ -z "$self_test" ]; then
    echo "Now: see that each feature is on, open the island once and close it. Then leave it closed."
    echo "Record an Instruments trace of this process during the idle run. It counts frames, timers and helper starts."
    echo "If every feature is on and the island is closed, type yes and press Return."
    # A word and not the Return alone, because a Return typed during the build would confirm before anyone looked.
    answer=
    read -r answer || true
    if [ "$answer" = yes ]; then
        features=--every-feature-on
    else
        echo "Not confirmed. The idle rows of the report stay pending." >&2
    fi
fi
echo "The idle run of $idle s starts in $settle s."
sleep "$settle"

swift Benchmarks/measure.swift --pid "$idle_app" --seconds "$idle" >"$raw/app.json" &
samplers=($!)
sources=(--app "$raw/app.json")
number=0
for name in ${helpers[@]+"${helpers[@]}"}; do
    number=$((number + 1))
    swift Benchmarks/measure.swift --name "$name" --seconds "$idle" >"$raw/helper-$number.json" &
    samplers+=($!)
    sources+=(--helper "$name=$raw/helper-$number.json")
done
# A sampler that misses evidence ends with an error. The report then finds the value missing.
for pid in "${samplers[@]}"; do
    wait "$pid" || true
done
kill "$idle_app" 2>/dev/null || true
wait "$idle_app" 2>/dev/null || true

echo "The BENCH build now opens and closes the island by itself. Do not type and do not click."
BENCH_OPENINGS=$openings BENCH_CYCLES=$cycles BENCH_WAIT=$wait \
    "$bundle/Contents/MacOS/SwarmIsland" </dev/null >"$raw/bench.txt" &
bench=$!
for ((second = 0; second < bench_limit; second++)); do
    running "$bench" || break
    sleep 1
done
# The numbers of an app that crashed or hung are no evidence, so the report gets them only from a good end.
numbers=(--bench "$raw/bench.txt")
if running "$bench"; then
    echo "error: the BENCH app did not end within $bench_limit s" >&2
    # SIGKILL, because an app that hangs may never answer another signal.
    kill -KILL "$bench" 2>/dev/null || true
    numbers=()
fi
if ! wait "$bench" 2>/dev/null; then
    echo "error: the BENCH app did not end well" >&2
    numbers=()
fi

signature="ad-hoc signature"
[ -z "${SIGN_IDENTITY:-}" ] || signature="signed with a certificate"
status=0
node Benchmarks/report.mjs --out "$out" $self_test $features --mac "$(sysctl -n hw.model)" \
    --build "release, arm64, $signature" "${sources[@]}" ${numbers[@]+"${numbers[@]}"} || status=$?

if [ -z "$self_test" ]; then
    echo "Add the counts of the Instruments trace to this report:"
    echo "node Benchmarks/report.mjs --out $out --from $out/everyday.json" \
        "--idle-frames N --idle-timers N --idle-helper-starts N"
fi
exit "$status"
