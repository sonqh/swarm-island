import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { buildReport } from '../Benchmarks/report.mjs'

const script = fileURLToPath(new URL('../Benchmarks/report.mjs', import.meta.url))

// The fields of `Benchmarks/measure.swift` that the report reads.
function measured(changes = {}) {
  return {
    result: 'measured', missing: [], wallSeconds: 1800.4, cpuPercentOfOneCore: 0.05, steadyFootprintMiB: 30,
    peakFootprintMiB: 31, processesSeen: 1, peakProcesses: 1,
    environment: {
      revision: 'abc1234', dirty: false, os: 'Version 27.0 (Build 1)', chip: 'Apple M3', memoryMiB: 16384,
      toolchain: 'Xcode 27.0', power: 'battery', lowPowerMode: false, thermal: 'nominal', displays: [],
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
    selfTest: false, mac: 'Mac15,3', build: 'release, arm64, ad-hoc signature', app: measured(), helpers: [],
    bench: benched(), trace: { idleFrames: 0, idleTimers: 0, idleHelperStarts: 0 }, ...changes,
  }
}

const row = (report, name) => report.rows.find(item => item.name === name)
const failed = report => report.rows.filter(item => item.result === 'fail').map(item => item.name)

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
  const environment = changes => measured({ environment: { ...measured().environment, ...changes } })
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
  const folder = mkdtempSync(join(tmpdir(), 'swarm-island-report-'))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  const file = (name, text) => {
    writeFileSync(join(folder, name), text)
    return join(folder, name)
  }
  const app = file('app.json', JSON.stringify(measured({ steadyFootprintMiB: 45 })))
  const helper = file('helper.json', JSON.stringify(measured({ steadyFootprintMiB: 4 })))
  // The app can write other lines before the report of the bench.
  const bench = file('bench.txt', `a warning of macOS\n${JSON.stringify(benched())}\n`)
  const run = (...args) => spawnSync('node', [script, '--out', folder, ...args], { encoding: 'utf8' })
  const report = () => JSON.parse(readFileSync(join(folder, 'everyday.json'), 'utf8'))

  const first = run('--app', app, '--bench', bench, '--helper', `perl=${helper}`, '--mac', 'Mac15,3', '--build', 'release')
  assert.equal(first.status, 3, first.stderr)
  assert.equal(report().result, 'pending')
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
