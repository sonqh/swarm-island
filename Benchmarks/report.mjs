// Implements: REQ-RES-003
// Reads the raw values of the suite, adds each helper to the app and compares them with docs/performance.md.
// A missing value is `pending`, and pending is never a pass.
//
// Usage:
//   node Benchmarks/report.mjs --out DIR --app FILE --bench FILE [--helper NAME=FILE]... --mac MODEL --build TEXT
//       [--self-test] [--every-feature-on] [--idle-frames N] [--idle-timers N] [--idle-helper-starts N]
//   node Benchmarks/report.mjs --out DIR --from DIR/everyday.json [--idle-frames N] ...
//
// --every-feature-on records that the user confirmed this workload of the idle run. Without it a full run keeps the
// idle rows pending.
//
// The process sampler cannot count frames, timers or a helper that lives for less than one interval. The owner
// reads these from an Instruments trace of the idle run and adds them to the saved report with --from.
//
// Exit 0: pass, or a complete self test. 1: over a limit. 2: usage error. 3: a value is missing.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const marker = 'swarmisland-bench-report'
// A self test proves only that each value arrives, so it needs less of each.
const full = { idleSeconds: 1800, openings: 100, cycles: 1000, waitSeconds: 60 }
const short = { idleSeconds: 5, openings: 3, cycles: 10, waitSeconds: 1 }

const isAmount = value => typeof value === 'number' && Number.isFinite(value) && value >= 0
// A footprint, a count of processes and the time of an opening are never zero.
const isPositive = value => isAmount(value) && value > 0
// The results of a sampler that saw its whole run.
const whole = ['measured', 'within limits', 'over limit']

// Nearest rank, as docs/performance.md requires.
function p95(values) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.ceil(0.95 * sorted.length) - 1]
}

export function buildReport(raw) {
  const need = raw.selfTest ? short : full
  const environment = raw.app?.environment ?? {}
  const rows = []
  const pending = []
  const known = value => (value && value !== 'unknown' ? value : null)
  const idleKnown = raw.selfTest || raw.everyFeatureOn === true
  if (!idleKnown) pending.push('every feature on')
  const required = (name, value) => {
    if (value === null) pending.push(name)
    return value
  }

  const commit = required('commit', known(environment.revision))
  // A number of a changed tree belongs to no commit.
  if (!raw.selfTest && environment.dirty !== false) pending.push('commit without local changes')
  const mac = {
    model: required('Mac model', known(raw.mac)), chip: required('chip', known(environment.chip)),
    memoryMiB: required('memory', known(environment.memoryMiB)), os: required('macOS', known(environment.os)),
    power: required('power source', known(environment.power)), lowPowerMode: environment.lowPowerMode,
    thermal: environment.thermal, displays: environment.displays, toolchain: environment.toolchain,
  }
  const build = required('build', known(raw.build))
  // The state of the Mac that docs/performance.md records. A virtual Mac of the self test does not count.
  if (!raw.selfTest) {
    const { lowPowerMode, displays } = environment
    required('toolchain', known(environment.toolchain))
    required('low power mode', typeof lowPowerMode === 'boolean' ? lowPowerMode : null)
    required('thermal state', known(environment.thermal))
    const seen = Array.isArray(displays) && displays.length > 0
      && displays.every(display => isPositive(display?.width) && isPositive(display?.height))
    required('displays', seen ? displays : null)
  }

  // `value` is null when it is missing. `limit` is the largest value that passes.
  function row(name, value, unit, limit, exact = false) {
    let result = 'pending'
    if (value !== null && (idleKnown || !name.startsWith('idle '))) {
      const over = value > limit || (exact && value < limit)
      result = raw.selfTest ? 'measured' : over ? 'fail' : 'pass'
    }
    rows.push({ name, value, unit, limit, result })
  }

  // Without a list of the helpers, no sum is complete.
  const helpers = Array.isArray(raw.helpers) ? raw.helpers : [null]
  const processes = [{ name: 'app', measure: raw.app }, ...helpers].map(item => {
    const { name = 'helper', measure } = item ?? { name: 'helpers' }
    const missing = Array.isArray(measure?.missing) ? measure.missing : ['no measurement']
    const wallSeconds = isAmount(measure?.wallSeconds) ? measure.wallSeconds : null
    const complete = whole.includes(measure?.result) && !missing.length && wallSeconds >= need.idleSeconds
    const value = (key, valid = isPositive) => (complete && valid(measure[key]) ? measure[key] : null)
    return {
      name, cpuPercentOfOneCore: value('cpuPercentOfOneCore', isAmount),
      steadyFootprintMiB: value('steadyFootprintMiB'), peakFootprintMiB: value('peakFootprintMiB'),
      processesSeen: value('processesSeen'), wallSeconds, missing,
    }
  })
  for (const item of processes) {
    if (item.peakFootprintMiB === null) pending.push(`${item.name} peak footprint`)
    if (item.processesSeen === null) pending.push(`${item.name} process count`)
  }
  // A sum without one of its parts would be too small.
  const sum = key => processes.some(item => item[key] === null) ? null
    : processes.reduce((total, item) => total + item[key], 0)
  row('idle CPU, app and helpers', sum('cpuPercentOfOneCore'), '% of one core', 0.2)
  row('idle footprint, app and helpers', sum('steadyFootprintMiB'), 'MiB', 50)
  for (const [name, key, unit] of [
    ['idle frames', 'idleFrames', 'frames'], ['idle timers and polls', 'idleTimers', 'timers'],
    ['idle helper starts', 'idleHelperStarts', 'starts'],
  ]) row(name, isAmount(raw.trace?.[key]) ? raw.trace[key] : null, unit, 0)

  const bench = raw.bench?.bench === marker ? raw.bench : {}
  for (const [input, values] of [['click', bench.clickMs], ['shortcut', bench.shortcutMs]]) {
    const complete = Array.isArray(values) && values.length >= need.openings && values.every(isPositive)
    row(`open Home, ${input}, p95`, complete ? p95(values) : null, 'ms', 100)
  }

  const cycled = isAmount(bench.cycles) && bench.cycles >= need.cycles
    && isAmount(bench.waitSeconds) && bench.waitSeconds >= need.waitSeconds
  const difference = (before, after, valid) => (cycled && valid(before) && valid(after) ? after - before : null)
  row('panel lifecycle, footprint growth',
    difference(bench.footprintBeforeMiB, bench.footprintAfterMiB, isPositive), 'MiB', 5)
  row('panel lifecycle, observers added',
    difference(bench.observersBefore, bench.observersAfter, isAmount), 'observers', 0, true)

  for (const item of rows) if (item.result === 'pending') pending.push(item.name)
  // The suite cannot produce the counters of a trace, and no count of observers exists (see the summary). A self
  // test lists these as pending and goes on. A full run does not pass without them.
  const outside = /^(idle (frames|timers and polls|helper starts)|panel lifecycle, observers added)$/
  const blocking = raw.selfTest ? pending.filter(name => !outside.test(name)) : pending
  const failed = rows.filter(item => item.result === 'fail').map(item => item.name)
  const result = failed.length ? 'fail' : blocking.length ? 'pending' : raw.selfTest ? 'self-test complete' : 'pass'
  const exitCode = failed.length ? 1 : blocking.length ? 3 : 0
  const workload = raw.selfTest ? 'self test, a short run with the features as they are'
    : `idle ${full.idleSeconds / 60} minutes with ${raw.everyFeatureOn === true
      ? 'every feature on (confirmed by the user)' : 'features that nobody confirmed'} and the island closed, `
      + `then ${full.openings} openings for each input and ${full.cycles} cycles`
  return {
    result, exitCode, mode: raw.selfTest ? 'self-test' : 'full', commit, mac, build, workload, rows, processes,
    pending, raw,
  }
}

// Rounded for the eye only. A value over its limit never reads as if it met it.
function shown(value, limit) {
  const rounded = Number(value.toFixed(3))
  return value > limit && rounded <= limit ? `over ${limit}` : `${rounded}`
}

function summary(report) {
  const { mac } = report
  const show = value => value ?? 'pending'
  const screens = Array.isArray(mac.displays) ? mac.displays.map(item => `${item?.width}x${item?.height}`) : []
  return [
    `Everyday suite: ${report.result} (${report.mode})`,
    `Commit: ${show(report.commit)}`,
    `Mac: ${show(mac.model)}, ${show(mac.chip)}, ${show(mac.memoryMiB)} MiB, ${show(mac.os)}, power ${show(mac.power)}`,
    `State: ${show(mac.toolchain)}, low power mode ${{ true: 'on', false: 'off' }[mac.lowPowerMode] ?? 'pending'}, `
    + `thermal ${show(mac.thermal)}, displays ${screens.join(' and ') || 'pending'}`,
    `Build: ${show(report.build)}`,
    `Workload: ${report.workload}`,
    '',
    ...report.rows.map(({ name, value, unit, limit, result }) =>
      `${result.padEnd(8)}  ${name.padEnd(34)}  `
      + `${value === null ? 'no value' : `${shown(value, limit)} ${unit}`}  (limit ${limit} ${unit})`),
    'The times to the first frame start when the store gets the event, without the delivery of the input by macOS.',
    '',
    ...report.processes.map(item =>
      `${item.name}: ${show(item.cpuPercentOfOneCore)} % of one core, ${show(item.steadyFootprintMiB)} MiB steady, `
      + `${show(item.peakFootprintMiB)} MiB peak, ${show(item.processesSeen)} processes, ${show(item.wallSeconds)} s`
      + (item.missing.length ? `. Missing: ${item.missing.join(', ')}` : '')),
    ...(report.pending.length ? ['', `Pending: ${report.pending.join(', ')}`] : []),
    ...(report.pending.includes('panel lifecycle, observers added')
      ? ['macOS has no public count of the observers of a process, so the BENCH build reports none.'] : []),
    '',
  ].join('\n')
}

function stop(message) {
  console.error(message)
  process.exit(2)
}

// A file that is not there or has no JSON is a missing value, not an error of the report.
function read(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

// The app can write warnings of macOS before the line of the bench.
function readBench(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8').split('\n').find(line => line.startsWith('{') && line.includes(marker)))
  } catch {
    return null
  }
}

function main(args) {
  const options = { helpers: [], trace: {} }
  const counters = { '--idle-frames': 'idleFrames', '--idle-timers': 'idleTimers', '--idle-helper-starts': 'idleHelperStarts' }
  const texts = { '--out': 'out', '--app': 'app', '--bench': 'bench', '--mac': 'mac', '--build': 'build', '--from': 'from' }
  const rest = [...args]
  while (rest.length) {
    const flag = rest.shift()
    if (flag === '--self-test') {
      options.selfTest = true
      continue
    }
    if (flag === '--every-feature-on') {
      options.everyFeatureOn = true
      continue
    }
    const value = rest.shift()
    if (value === undefined) stop(`missing value for ${flag}`)
    if (flag in texts) options[texts[flag]] = value
    else if (flag === '--helper') options.helpers.push(value.split(/=(.*)/s))
    else if (flag in counters) {
      if (!/^\d+$/.test(value)) stop(`${flag} needs a count`)
      options.trace[counters[flag]] = Number(value)
    } else stop(`unknown flag ${flag}`)
  }
  if (!options.out) stop('--out is missing')

  let raw
  if (options.from) {
    const saved = read(options.from)?.raw
    if (typeof saved !== 'object' || !saved) stop(`no saved run in ${options.from}`)
    raw = { ...saved, trace: { ...saved.trace, ...options.trace } }
  } else {
    raw = {
      selfTest: options.selfTest ?? false, everyFeatureOn: options.everyFeatureOn ?? false,
      mac: options.mac, build: options.build,
      app: options.app ? read(options.app) : null,
      helpers: options.helpers.map(([name, file]) => ({ name, measure: read(file) })),
      bench: options.bench ? readBench(options.bench) : null, trace: options.trace,
    }
  }
  const report = buildReport(raw)
  const text = summary(report)
  mkdirSync(options.out, { recursive: true })
  writeFileSync(join(options.out, 'everyday.json'), `${JSON.stringify(report, null, 2)}\n`)
  writeFileSync(join(options.out, 'everyday-summary.txt'), text)
  process.stdout.write(text)
  process.exitCode = report.exitCode
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2))
