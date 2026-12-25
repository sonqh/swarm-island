import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { buildReport } from '../Benchmarks/report.mjs'

const script = fileURLToPath(new URL('../Benchmarks/report.mjs', import.meta.url))
const repository = fileURLToPath(new URL('..', import.meta.url))

// The fields of `Benchmarks/measure.swift` that the report reads.
function measured(changes = {}) {
  return {
    result: 'measured', missing: [], wallSeconds: 1800.4, cpuPercentOfOneCore: 0.05, steadyFootprintMiB: 30,
    peakFootprintMiB: 31, processesSeen: 1, peakProcesses: 1,
    environment: {
      revision: 'abc1234', dirty: false, os: 'Version 27.0 (Build 1)', chip: 'Apple M3', memoryMiB: 16384,
      toolchain: 'Xcode 27.0', power: 'battery', lowPowerMode: false, thermal: 'nominal',
      displays: [{ width: 3024, height: 1964, refreshHz: 120, builtIn: true }],
    },
    ...changes,
  }
}

function benched(changes = {}) {
  return {
    bench: 'swarmisland-bench-report', clickMs: Array(100).fill(20), shortcutMs: Array(100).fill(25),
    cycles: 1000, waitSeconds: 60, footprintBeforeMiB: 40, footprintAfterMiB: 41, observersBefore: 12,
    observersAfter: 12, ...changes,
  }
}

function raw(changes = {}) {
  return {
    selfTest: false, everyFeatureOn: true, mac: 'Mac15,3', build: 'release, arm64, ad-hoc signature',
    app: measured(), helpers: [],
    bench: benched(), trace: { idleFrames: 0, idleTimers: 0, idleHelperStarts: 0 }, ...changes,
  }
}

const row = (report, name) => report.rows.find(item => item.name === name)
const failed = report => report.rows.filter(item => item.result === 'fail').map(item => item.name)
const environment = changes => measured({ environment: { ...measured().environment, ...changes } })
const idleRows = ['idle CPU, app and helpers', 'idle footprint, app and helpers', 'idle frames', 'idle timers and polls',
  'idle helper starts']

function temporary(t) {
  const folder = mkdtempSync(join(tmpdir(), 'swarm-island-report-'))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  return folder
}

// Writes a file and the folders above it.
function put(folder, name, text, mode = 0o644) {
  const path = join(folder, name)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text, { mode })
  return path
}

test('a complete run within the limits passes and names its commit, Mac, build and units', () => {
  const report = buildReport(raw())
  assert.equal(report.result, 'pass')
  assert.equal(report.exitCode, 0)
  assert.deepEqual(report.pending, [])
  assert.equal(report.commit, 'abc1234')
  assert.equal(report.mac.model, 'Mac15,3')
  assert.equal(report.mac.chip, 'Apple M3')
  assert.equal(report.build, 'release, arm64, ad-hoc signature')
  assert.ok(report.rows.every(item => item.unit))
})

// Covers: SCN-RES-003-1
// Covers: REQ-RES-003
// Covers: SCN-RES-003-1
test('a missing counter is named and withholds the pass', () => {
  const cases = [
    ['idle frames', raw({ trace: { idleTimers: 0, idleHelperStarts: 0 } })],
    ['idle timers and polls', raw({ trace: { idleFrames: 0, idleHelperStarts: 0 } })],
    ['idle helper starts', raw({ trace: { idleFrames: 0, idleTimers: 0 } })],
    // Without the process there is no CPU time and no footprint.
    ['idle footprint, app and helpers', raw({ app: null })],
    ['idle footprint, app and helpers', raw({ app: measured({ result: 'incomplete', missing: ['pid 7 exited'] }) })],
    ['idle footprint, app and helpers', raw({ app: measured({ steadyFootprintMiB: undefined }) })],
    ['idle footprint, app and helpers', raw({ app: measured({ wallSeconds: 120 }) })],
    ['idle CPU, app and helpers', raw({ helpers: [{ name: 'perl', measure: null }] })],
    ['open Home, click, p95', raw({ bench: benched({ clickMs: Array(99).fill(20) }) })],
    ['open Home, shortcut, p95', raw({ bench: benched({ shortcutMs: undefined }) })],
    ['panel lifecycle, footprint growth', raw({ bench: benched({ cycles: 999 }) })],
    ['panel lifecycle, footprint growth', raw({ bench: benched({ waitSeconds: 5 }) })],
    ['panel lifecycle, observers added', raw({ bench: benched({ observersAfter: null }) })],
    ['open Home, click, p95', raw({ bench: null })],
  ]
  for (const [name, input] of cases) {
    const report = buildReport(input)
    assert.equal(report.result, 'pending', name)
    assert.equal(report.exitCode, 3, name)
    assert.equal(row(report, name).result, 'pending', name)
    assert.ok(report.pending.includes(name), name)
  }
})

test('a run without its commit, Mac or build does not pass', () => {
  for (const input of [
    raw({ app: environment({ revision: 'unknown' }) }),
    raw({ app: environment({ dirty: true }) }),
    raw({ mac: '' }),
    raw({ build: undefined }),
  ]) {
    const report = buildReport(input)
    assert.equal(report.result, 'pending')
    assert.equal(report.exitCode, 3)
  }
})

// Covers: SCN-RES-003-4
// Covers: SCN-RES-003-4
test('a p95 above 100 ms fails that input only', () => {
  // The nearest rank of 95 in 100 values is the 95th. Six slow openings reach it, five do not.
  const slow = count => [...Array(100 - count).fill(20), ...Array(count).fill(130)]
  for (const [bad, other] of [['click', 'shortcut'], ['shortcut', 'click']]) {
    const report = buildReport(raw({ bench: benched({ [`${bad}Ms`]: slow(6) }) }))
    assert.equal(report.result, 'fail')
    assert.equal(report.exitCode, 1)
    assert.deepEqual(failed(report), [`open Home, ${bad}, p95`])
    assert.equal(row(report, `open Home, ${bad}, p95`).value, 130)
    assert.equal(row(report, `open Home, ${other}, p95`).result, 'pass')
  }
  assert.equal(buildReport(raw({ bench: benched({ clickMs: slow(5) }) })).result, 'pass')
})

// Covers: SCN-RES-003-5
// Covers: SCN-RES-003-5
test('a helper is added to the app, and 45 MiB plus 9 MiB fail the limit of 50 MiB', () => {
  const report = buildReport(raw({
    app: measured({ steadyFootprintMiB: 45, cpuPercentOfOneCore: 0.15 }),
    helpers: [{ name: 'perl', measure: measured({ steadyFootprintMiB: 9, cpuPercentOfOneCore: 0.1 }) }],
  }))
  const footprint = row(report, 'idle footprint, app and helpers')
  assert.equal(footprint.value, 54)
  assert.equal(footprint.limit, 50)
  assert.equal(footprint.result, 'fail')
  assert.equal(row(report, 'idle CPU, app and helpers').result, 'fail')
  assert.equal(report.result, 'fail')
  assert.deepEqual(report.processes.map(item => [item.name, item.steadyFootprintMiB]), [['app', 45], ['perl', 9]])
})

test('each other limit fails on its own', () => {
  const cases = [
    ['idle frames', raw({ trace: { idleFrames: 1, idleTimers: 0, idleHelperStarts: 0 } })],
    ['panel lifecycle, footprint growth', raw({ bench: benched({ footprintAfterMiB: 45.1 }) })],
    ['panel lifecycle, observers added', raw({ bench: benched({ observersAfter: 13 }) })],
    // "The same as before" also excludes a lost observer.
    ['panel lifecycle, observers added', raw({ bench: benched({ observersAfter: 11 }) })],
  ]
  for (const [name, input] of cases) assert.deepEqual(failed(buildReport(input)), [name])
})

test('a self test needs each value of the suite and compares none with a limit', () => {
  const small = changes => raw({
    selfTest: true, trace: {},
    app: measured({ wallSeconds: 5.1, steadyFootprintMiB: 900, environment: { ...measured().environment, dirty: true } }),
    bench: benched({ clickMs: [500, 500, 500], shortcutMs: [500, 500, 500], cycles: 10, waitSeconds: 1, footprintAfterMiB: 90 }),
    ...changes,
  })
  const report = buildReport(small())
  assert.equal(report.result, 'self-test complete')
  assert.equal(report.exitCode, 0)
  // The counters of a trace stay visible as pending. So does the count of observers, which macOS does not give.
  assert.ok(report.pending.includes('idle frames'))
  const uncounted = buildReport(small({
    bench: benched({
      clickMs: [1, 1, 1], shortcutMs: [1, 1, 1], cycles: 10, waitSeconds: 1,
      observersBefore: undefined, observersAfter: undefined,
    }),
  }))
  assert.equal(uncounted.exitCode, 0)
  assert.ok(uncounted.pending.includes('panel lifecycle, observers added'))
  assert.equal(buildReport(small({ bench: null })).exitCode, 3)
  assert.equal(buildReport(small({ app: null })).exitCode, 3)
})

test('the command writes everyday.json and a summary, and takes the trace counters later', t => {
  const folder = temporary(t)
  const file = (name, text) => put(folder, name, text)
  const app = file('app.json', JSON.stringify(measured({ steadyFootprintMiB: 45 })))
  const helper = file('helper.json', JSON.stringify(measured({ steadyFootprintMiB: 4 })))
  // The app can write other lines before the report of the bench.
  const bench = file('bench.txt', `a warning of macOS\n${JSON.stringify(benched())}\n`)
  const run = (...args) => spawnSync('node', [script, '--out', folder, ...args], { encoding: 'utf8' })
  const report = () => JSON.parse(readFileSync(join(folder, 'everyday.json'), 'utf8'))

  const first = run('--app', app, '--bench', bench, '--helper', `perl=${helper}`, '--mac', 'Mac15,3', '--build', 'release',
    '--every-feature-on')
  assert.equal(first.status, 3, first.stderr)
  assert.equal(report().result, 'pending')
  assert.match(first.stdout, /^State: Xcode 27\.0, low power mode off, thermal nominal, displays 3024x1964$/m)
  assert.match(first.stdout, /^Workload: idle 30 minutes with every feature on \(confirmed by the user\)/m)
  assert.match(first.stdout, /^The times to the first frame start when the store gets the event.*by macOS\.$/m)
  assert.match(first.stdout, /idle footprint, app and helpers\s+49 MiB/)
  assert.match(first.stdout, /pending\s.*idle frames|idle frames\s.*pending/)
  assert.equal(readFileSync(join(folder, 'everyday-summary.txt'), 'utf8'), first.stdout)

  const again = run('--from', join(folder, 'everyday.json'), '--idle-frames', '0', '--idle-timers', '0', '--idle-helper-starts', '0')
  assert.equal(again.status, 0, again.stderr)
  assert.equal(report().result, 'pass')

  // A file that is not there or not JSON is a missing value.
  assert.equal(run('--app', join(folder, 'none.json'), '--bench', file('broken', '{'), '--mac', 'm', '--build', 'b').status, 3)
  assert.equal(run('--unknown').status, 2)
  assert.equal(run('--from', join(folder, 'everyday.json'), '--idle-frames', 'none').status, 2)
})

test('a value just over its limit fails, and the summary does not show it as met', t => {
  const report = buildReport(raw({
    app: measured({ cpuPercentOfOneCore: 0.20049, steadyFootprintMiB: 50.00049 }),
    bench: benched({ clickMs: Array(100).fill(100.0004), footprintAfterMiB: 45.00049 }),
  }))
  assert.deepEqual(failed(report), ['idle CPU, app and helpers', 'idle footprint, app and helpers',
    'open Home, click, p95', 'panel lifecycle, footprint growth'])

  const folder = temporary(t)
  const saved = put(folder, 'saved.json', JSON.stringify({ raw: report.raw }))
  const text = spawnSync('node', [script, '--out', folder, '--from', saved], { encoding: 'utf8' }).stdout
  for (const limit of ['0.2 % of one core', '50 MiB', '100 ms', '5 MiB']) {
    assert.ok(text.includes(`over ${limit}  (limit ${limit})`), `${limit}\n${text}`)
  }
})

test('a zero that no Mac can give is pending', () => {
  const cases = [
    ['idle footprint, app and helpers', { app: measured({ steadyFootprintMiB: 0 }) }],
    ['app peak footprint', { app: measured({ peakFootprintMiB: 0 }) }],
    ['app process count', { app: measured({ processesSeen: 0 }) }],
    ['open Home, click, p95', { bench: benched({ clickMs: Array(100).fill(0) }) }],
    ['open Home, shortcut, p95', { bench: benched({ shortcutMs: [0, ...Array(99).fill(25)] }) }],
    ['panel lifecycle, footprint growth', { bench: benched({ footprintAfterMiB: 0 }) }],
    ['panel lifecycle, footprint growth', { bench: benched({ footprintBeforeMiB: 0 }) }],
  ]
  for (const [name, changes] of cases) {
    const report = buildReport(raw(changes))
    assert.equal(report.result, 'pending', name)
    assert.ok(report.pending.includes(name), name)
  }
  // An idle process can use no CPU time at all.
  assert.equal(buildReport(raw({ app: measured({ cpuPercentOfOneCore: 0 }) })).result, 'pass')
})

test('a missing peak footprint or process count is pending, also in a self test', () => {
  for (const [key, name] of [['peakFootprintMiB', 'peak footprint'], ['processesSeen', 'process count']]) {
    for (const selfTest of [false, true]) {
      const helper = measured({ steadyFootprintMiB: 9, [key]: undefined })
      const report = buildReport(raw({ selfTest, helpers: [{ name: 'perl', measure: helper }] }))
      assert.equal(report.exitCode, 3, `${name}, self test ${selfTest}`)
      assert.ok(report.pending.includes(`perl ${name}`), name)
    }
  }
})

test('helpers that are no list, numbers as text and a sample without its result are pending', t => {
  const cases = {
    'helpers as an object': { helpers: {} },
    'no helpers': { helpers: undefined },
    'an empty helper': { helpers: [null] },
    'wallSeconds as text': { app: measured({ wallSeconds: '1800' }) },
    'cycles as text': { bench: benched({ cycles: '1000' }) },
    'waitSeconds as text': { bench: benched({ waitSeconds: '60' }) },
    'a count of the trace as text': { trace: { idleFrames: '0', idleTimers: 0, idleHelperStarts: 0 } },
    'no result': { app: measured({ result: undefined }) },
    'no list of missing evidence': { app: measured({ missing: undefined }) },
    'missing evidence as text': { app: measured({ missing: 'pid 7 exited' }) },
  }
  const folder = temporary(t)
  for (const [name, changes] of Object.entries(cases)) {
    const report = buildReport(raw(changes))
    assert.equal(report.result, 'pending', name)
    assert.equal(report.exitCode, 3, name)
    const saved = put(folder, 'saved.json', JSON.stringify({ raw: raw(changes) }))
    const result = spawnSync('node', [script, '--out', folder, '--from', saved], { encoding: 'utf8' })
    assert.equal(result.status, 3, `${name}\n${result.stderr}`)
  }
  const text = put(folder, 'text.json', JSON.stringify({ raw: 'none' }))
  assert.equal(spawnSync('node', [script, '--out', folder, '--from', text]).status, 2)
})

test('a full run is pending without the confirmed workload and the state of the Mac', () => {
  for (const input of [raw({ everyFeatureOn: false }), raw({ everyFeatureOn: undefined }), raw({ everyFeatureOn: 'yes' })]) {
    const report = buildReport(input)
    assert.equal(report.exitCode, 3)
    assert.deepEqual(report.rows.filter(item => item.result === 'pending').map(item => item.name), idleRows)
    assert.ok(report.pending.includes('every feature on'))
  }
  const cases = [
    ['toolchain', { toolchain: 'unknown' }], ['toolchain', { toolchain: undefined }],
    ['low power mode', { lowPowerMode: undefined }], ['thermal state', { thermal: undefined }],
    ['displays', { displays: undefined }], ['displays', { displays: [] }],
    ['displays', { displays: [{ width: 0, height: 0 }] }],
  ]
  for (const [name, changes] of cases) {
    const report = buildReport(raw({ app: environment(changes) }))
    assert.equal(report.result, 'pending', name)
    assert.deepEqual(report.pending, [name])
    assert.equal(buildReport(raw({ selfTest: true, everyFeatureOn: undefined, app: environment(changes) })).exitCode, 0)
  }
})

// A copy of the suite with made-up tools, so that run.sh also runs on a machine without Swift.
function suite(t, { end = 'exit 0', selfTest = true } = {}) {
  const root = temporary(t)
  for (const name of ['Benchmarks/run.sh', 'Benchmarks/report.mjs', 'scripts/app.sh', 'Support/Info.plist']) {
    mkdirSync(join(root, dirname(name)), { recursive: true })
    copyFileSync(join(repository, name), join(root, name))
  }
  const bin = join(root, 'bin')
  const tool = (name, text) => put(root, `bin/${name}`, `#!/bin/bash\n${text}\n`, 0o755)
  tool('codesign', 'exit 0')
  tool('pgrep', 'exit 1')
  tool('sysctl', 'echo Mac15,3')
  tool('sleep', `echo "$1" >> '${bin}/sleeps'\nexec /bin/sleep 0.01`)
  tool('swift', `if [ "$1" = build ]; then
    case " $* " in *" --show-bin-path "*) echo '${bin}' ;; esac
    exit 0
fi
while [ $# -gt 1 ]; do [ "$1" != --seconds ] || seconds=$2; shift; done
cat "${bin}/measure-$seconds.json"`)
  // The app waits until run.sh stops it. The BENCH app prints its line and ends as the test says.
  tool('SwarmIslandApp', `[ -n "\${BENCH_OPENINGS:-}" ] || exec /bin/sleep 30\ncat '${bin}/bench.txt'\n${end}`)
  put(root, 'bin/measure-5.json', JSON.stringify(measured({ wallSeconds: 5.1 })))
  put(root, 'bin/measure-1800.json', JSON.stringify(measured()))
  put(root, 'bin/bench.txt', `${JSON.stringify(benched())}\n`)
  return {
    root,
    args: [join(root, 'Benchmarks/run.sh'), '--suite', 'everyday', ...(selfTest ? ['--self-test'] : [])],
    options: { env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, SIGN_IDENTITY: '' } },
    sleeps: () => readFileSync(join(bin, 'sleeps'), 'utf8').split('\n'),
    report: () => JSON.parse(readFileSync(join(root, 'Benchmarks/local/everyday.json'), 'utf8')),
  }
}

const badEnds = {
  'crashes after its line': 'exit 134',
  // It ends well when it is asked to, so only run.sh knows that it hung.
  'hangs after its line': 'trap "exit 0" TERM\nfor _ in {1..600}; do /bin/sleep 0.05; done',
}

test('the self test of run.sh is complete with a BENCH app that ends well, and asks nothing', t => {
  const run = suite(t)
  const result = spawnSync('bash', run.args, { ...run.options, encoding: 'utf8' })
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.equal(run.report().result, 'self-test complete')
  assert.doesNotMatch(result.stdout, /press Return/)
})

for (const [name, end] of Object.entries(badEnds)) {
  test(`run.sh fails when the BENCH app ${name}`, t => {
    const run = suite(t, { end })
    const result = spawnSync('bash', run.args, { ...run.options, encoding: 'utf8', timeout: 60000 })
    assert.equal(result.status, 3, result.stdout + result.stderr)
    assert.match(result.stderr, /error: the BENCH app did not end/)
    assert.equal(run.report().result, 'pending')
    assert.ok(run.report().pending.includes('open Home, click, p95'))
  })
}

// Runs the full suite and types `answer` when it asks. `before` holds the waits that ran before the question.
async function fullRun(t, answer) {
  const run = suite(t, { selfTest: false })
  const child = spawn('bash', run.args, { ...run.options, timeout: 60000 })
  let output = ''
  let before = null
  child.stderr.on('data', data => { output += data })
  child.stdout.on('data', data => {
    output += data
    if (before !== null || !output.includes('press Return')) return
    // Long enough for a wait that does not wait for the answer.
    setTimeout(() => {
      try {
        before = run.sleeps()
      } catch {
        before = []
      }
      child.stdin.end(answer)
    }, 200)
  })
  const status = await new Promise(done => child.on('close', done))
  return { ...run, status, output, before }
}

test('the full run of run.sh settles only after the user confirms every feature', async t => {
  const run = await fullRun(t, 'yes\n')
  assert.ok(run.before, `no question:\n${run.output}`)
  assert.ok(!run.before.includes('60'), 'the settling started before the answer')
  assert.ok(run.sleeps().includes('60'))
  // The counts of the trace are still missing.
  assert.equal(run.status, 3, run.output)
  assert.equal(run.report().raw.everyFeatureOn, true)
  assert.equal(row(run.report(), 'idle footprint, app and helpers').result, 'pass')
})

test('the full run of run.sh keeps the idle rows pending without that confirmation', async t => {
  // A Return that was typed while the suite was building confirms nothing.
  for (const answer of ['\n', '']) {
    const run = await fullRun(t, answer)
    assert.equal(run.status, 3, run.output)
    assert.equal(run.report().raw.everyFeatureOn, false)
    assert.equal(row(run.report(), 'idle footprint, app and helpers').result, 'pending')
    assert.equal(row(run.report(), 'open Home, click, p95').result, 'pass')
  }
})

// The released and the BENCH binary of scripts/checks/everyday.sh as text, and `nm` that prints that text.
function check(t, released, bench) {
  const root = temporary(t)
  mkdirSync(join(root, 'scripts/checks'), { recursive: true })
  copyFileSync(join(repository, 'scripts/checks/everyday.sh'), join(root, 'scripts/checks/everyday.sh'))
  put(root, 'released', released)
  put(root, 'bench', bench)
  put(root, 'Benchmarks/run.sh', `for app in dist .build/bench; do mkdir -p $app/SwarmIsland.app/Contents/MacOS; done
cp released dist/SwarmIsland.app/Contents/MacOS/SwarmIsland
cp bench .build/bench/SwarmIsland.app/Contents/MacOS/SwarmIsland\n`)
  put(root, 'bin/git', '#!/bin/bash\n', 0o755)
  put(root, 'bin/nm', '#!/bin/bash\ncat "$1"\n', 0o755)
  const env = { ...process.env, PATH: `${join(root, 'bin')}:${process.env.PATH}` }
  return spawnSync('bash', [join(root, 'scripts/checks/everyday.sh')], { env, encoding: 'utf8' }).status
}

test('the check of the epic finds text and symbols of Bench.swift in the released binary', t => {
  const symbol = '0000000100004000 t _$s14SwarmIslandApp5BenchO6Report33_AB12LLVMa\n'
  const marker = 'swarmisland-bench-report\n'
  // Long enough that a search which stops early would break the pipe.
  const other = '0000000100000000 T _$s14SwarmIslandApp13IslandPanelCMa\n'.repeat(20000)
  assert.equal(check(t, other, marker + symbol + other), 0)
  assert.equal(check(t, symbol + other, marker + symbol), 1, 'a symbol in the released binary')
  assert.equal(check(t, marker + other, marker + symbol), 1, 'the marker in the released binary')
  assert.equal(check(t, other, marker + other), 1, 'no symbol in the BENCH binary proves nothing')
  assert.equal(check(t, other, symbol), 1, 'no marker in the BENCH binary proves nothing')
})
