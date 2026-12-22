// Checks the project rules that a compiler cannot see. Needs only Node, so CI and a cloud session can run it.
// Usage: node scripts/lint-rules.mjs [file ...]   Without files it checks the whole repository.
// An exception goes on the same line or the line above: `// rule-ok: <rule> <reason>`.
// Exit 0 when every rule holds, 1 on a finding.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = process.env.LINT_ROOT ?? fileURLToPath(new URL('../', import.meta.url))

// `in` selects files, `not` names the one place where the pattern belongs. `raw` also searches strings.
const app = /^Sources\//
const swiftRules = [
  { id: 'clock', in: app, not: /\/SystemTime\.swift$/, find: /\bDate\(\s*\)|\bDate\.now\b/,
    say: 'take the time from TimeSource' },
  { id: 'timer', in: app, not: /\/SystemTime\.swift$/,
    find: /\bTimer\s*[.(]|\.asyncAfter\b|\bCADisplayLink\b|\bCVDisplayLink|makeTimerSource|\bTask\.sleep\b|\brepeatForever\b|\bTimelineView\b/,
    say: 'add the date to IslandReducer.nextDeadline. A limit for one running operation needs an exception that names its decision' },
  { id: 'core-pure', in: /^Sources\/SwarmIslandCore\//, find: /^\s*(?:@\w+\s+)?import\s+(?!Foundation\b|CoreGraphics\b)\w+|\basync\b|\bawait\b|\bFileManager\b/,
    say: 'keep Core a pure function of its input. Move the macOS call to SwarmIslandSystem' },
  { id: 'view-import', in: /^Sources\/SwarmIslandApp\/.*View\.swift$/, find: /^\s*import\s+SwarmIsland(?:System|Agents)\b/,
    say: 'pass values and closures into the view' },
  { id: 'one-store', in: app, not: /\/IslandStore\.swift$/, find: /@Observable\b|\bObservableObject\b|@Published\b/,
    say: 'add a nested struct to IslandState and use IslandStore' },
  { id: 'theme', in: /^Sources\/SwarmIslandApp\//, not: /\/Theme\.swift$/,
    find: /\b(?:NS)?Color\(\s*(?:red|hue|white|hex|srgbRed|calibrated|\.sRGB)|\.system\(\s*size:|\bsystemFont\(\s*ofSize:/, say: 'use a token from Theme.swift' },
  { id: 'log', in: app, find: /\b(?:print|debugPrint|dump|NSLog|os_log)\(|\bLogger\(/,
    say: 'remove it. A log can contain a title, a question or a command' },
  { id: 'unsafe', in: /^(?:Sources|Tests|Benchmarks)\//, find: /@unchecked\s+Sendable|nonisolated\(unsafe\)|\btry!|\bas!/,
    say: 'use an actor, a Sendable value, `do` with `catch`, or `as?`' },
  { id: 'watch-input', in: app, find: /addGlobalMonitorForEvents|\btapCreate\b|\bAXUIElement|\bAXIsProcessTrusted|CGEvent\(|\bCGEventPost/,
    say: 'the app never watches or sends input. Use RegisterEventHotKey for the shortcut' },
  { id: 'activate', in: app, not: /\/SettingsWindow\.swift$/, find: /\b(?:NSApp|NSApplication\.shared)[!?]?\.activate\b/,
    say: 'the island must not become the active app. Use takeKeyboard' },
  { id: 'network', in: app, not: /\/UpdateCheck\.swift$/, find: /\bURLSession\b|\bNWConnection\b/,
    say: 'only the update check may open a connection' },
  { id: 'terminal-input', in: app, raw: true, find: /\bdo script\b|\bwrite text\b|\bsend-keys\b|\bkeystroke\b/,
    say: 'a route selects a tab and never types or runs a command' },
  { id: 'test-library', in: /^Tests\//, find: /^\s*import\s+XCTest\b/, say: 'use `import Testing`' },
  { id: 'test-wait', in: /^Tests\//, find: /\bTask\.sleep\b|\bThread\.sleep\b|\busleep\(|\bsleep\(/,
    say: 'advance FakeTime. A test with a real process needs an exception' },
  // `NSApp.isActive` is true while the panel is key, and an activation by the test hides that the app has none.
  { id: 'test-focus', in: /^Tests\//, find: /\b(?:NSApp|NSApplication\.shared)[!?]?\.(?:isActive|activate)\b|\.activate\((?:ignoringOtherApps|options|from)\b/,
    say: 'let the app take the focus itself. Then wait and ask NSRunningApplication.current.isActive or NSWorkspace.shared.frontmostApplication' },
]

const findings = []
const report = (file, line, rule, text) => findings.push(`${file}:${line}  ${rule}  ${text}`)

function checkSwift(file, text) {
  const lines = text.split('\n')
  const rules = swiftRules.filter(rule => rule.in.test(file) && !rule.not?.test(file))
  lines.forEach((line, index) => {
    const withoutStrings = line.replace(/"(?:\\.|[^"\\])*"/g, '""')
    const comment = withoutStrings.indexOf('//')
    const code = comment < 0 ? withoutStrings : withoutStrings.slice(0, comment)
    if (!code.trim()) return
    const raw = comment < 0 ? line : line.slice(0, line.length - (withoutStrings.length - comment))
    for (const rule of rules) {
      if (!rule.find.test(rule.raw ? raw : code)) continue
      const above = /^\s*\/\//.test(lines[index - 1] ?? '') ? lines[index - 1] : ''
      const exception = `${line}\n${above}`.match(new RegExp(`// rule-ok: ${rule.id} +(.+)`))
      if (exception && exception[1].trim().length >= 15) continue
      report(file, index + 1, rule.id, exception ? 'the exception needs a reason' : rule.say)
    }
  })
  if (/^Tests\//.test(file)) checkWindowSuite(file, lines)
  if (app.test(file)) checkStop(file, lines)
}

// A stopped object that still answers can open a window or register keys while the app quits.
function checkStop(file, lines) {
  let type = ''
  lines.forEach((line, index) => {
    // A protocol only declares `stop()`. Its types need the test.
    if (/^(?:\S.*\s)?protocol\s/.test(line)) type = ''
    type = line.match(/^(?:\S.*\s)?(?:struct|class|actor|extension)\s+(\w+)/)?.[1] ?? type
    if (!type || !/^\s+(?:public\s+)?func stop\(\)/.test(line) || stoppedTypes().has(type)) return
    report(file, index + 1, 'stop-test', `write a test that calls \`stop()\`, then uses ${type} again and expects no effect. Put \`// Stopped: ${type}\` above it`)
  })
}

// The types named by `// Stopped: A, B` above a test that does something between `stop()` and its first `#expect`.
let stopped
function stoppedTypes() {
  if (stopped) return stopped
  stopped = new Set()
  for (const file of walk('Tests').filter(name => name.endsWith('.swift'))) {
    for (const part of readFileSync(join(root, file), 'utf8').split(/^(?=\s*\/\/ Stopped: )/m).filter(text => /^\s*\/\/ Stopped: /.test(text))) {
      const test = part.split(/^\s*@Test\b/m)[1] ?? ''
      const after = test.replace(/^\s*(?:defer\b|\/\/).*$/gm, '').split(/\.stop\(\)/).slice(1).join('')
      if (!/\w\(/.test(after.split('#expect')[0]) || !after.includes('#expect')) continue
      for (const name of part.match(/\/\/ Stopped: (.+)/)[1].split(',')) stopped.add(name.trim())
    }
  }
  return stopped
}

// Two suites with a real window run at the same time and take the keyboard from each other, also when each is serialized.
function checkWindowSuite(file, lines) {
  if (!lines.some(line => /^[^/"]*\b(?:[A-Z]\w*(?:Panel|Window)|AppDelegate)\(/.test(line))) return
  let parent = ''
  const outside = lines.findIndex(line => {
    if (/^(?:\S.*\s)?(?:struct|class|enum|actor|extension)\s/.test(line)) parent = line
    return /^\s*@Test\b/.test(line) && !/^extension WindowTests\b/.test(parent)
  })
  if (outside < 0) return
  report(file, outside + 1, 'window-suite', 'this file opens a real window. Put its suites inside `extension WindowTests { … }`')
}

// `spec-ctx context` ends a decision at its first blank line, so an agent would not see the rest.
function checkDesign(file, text) {
  const lines = text.split('\n')
  let inside = false
  let decision = null
  let blank = false
  lines.forEach((line, index) => {
    if (/^## /.test(line)) { inside = /^## Decisions\b/.test(line); decision = null }
    if (!inside) return
    const start = line.match(/^- (D\d+)\b/)
    if (start) { decision = start[1]; blank = false; return }
    if (!line.trim()) { blank = true; return }
    if (decision && blank && /^\s/.test(line)) {
      report(file, index + 1, 'decision-cut', `remove the blank line inside ${decision}. The context of a task ends there`)
      decision = null
    }
    if (!/^\s/.test(line)) decision = null
  })
}

// The ratchet of the learning loop. A mistake that happened twice needs more than a sentence.
const levels = ['architecture', 'type', 'lint', 'test', 'judgment', 'open']
function checkLessons(file, text) {
  text.split('\n').forEach((line, index) => {
    if (!line.startsWith('|') || /^\|\s*(?:-|Mistake\b)/.test(line)) return
    const cells = line.replace(/^\||\|\s*$/g, '').split(/(?<!\\)\|/).map(cell => cell.trim())
    if (cells.length !== 4 || cells.some(cell => !cell)) {
      return report(file, index + 1, 'lesson-row', 'fill the four cells: mistake, seen in, level, guard')
    }
    const [mistake, seen, level, guard] = cells
    if (!levels.includes(level)) return report(file, index + 1, 'lesson-level', `use one of: ${levels.join(', ')}`)
    const times = new Set(seen.split(',').map(item => item.trim()).filter(Boolean)).size
    if (level === 'judgment' || level === 'open') {
      if (times > 1) report(file, index + 1, 'lesson-repeat', `"${mistake}" happened ${times} times. Guard it with architecture, a type, a lint or a test`)
      return
    }
    const paths = [...guard.matchAll(/`([^`]+)`/g)].map(match => match[1])
    if (!paths.some(path => existsSync(join(root, path)))) {
      report(file, index + 1, 'lesson-guard', 'name the file of the guard in backticks. It must exist')
    }
  })
}

function walk(folder, found = []) {
  const path = join(root, folder)
  if (!existsSync(path)) return found
  for (const name of readdirSync(path)) {
    const child = `${folder}/${name}`
    if (statSync(join(root, child)).isDirectory()) walk(child, found)
    else found.push(child)
  }
  return found
}

const lessons = 'docs/lessons.md'
const named = process.argv.slice(2).map(file => relative(resolve(root), resolve(file)))
const files = named.length ? named : [...['Sources', 'Tests', 'Benchmarks', 'openspec/changes'].flatMap(folder => walk(folder)), lessons]
let checked = 0
for (const file of files) {
  if (!existsSync(join(root, file))) continue
  const check = /^(?:Sources|Tests|Benchmarks)\/.*\.swift$/.test(file) ? checkSwift
    : /^openspec\/changes\/(?!archive\/).*\/design\.md$/.test(file) ? checkDesign
    : file === lessons ? checkLessons : null
  if (!check) continue
  checked += 1
  check(file, readFileSync(join(root, file), 'utf8'))
}
for (const finding of findings) console.error(finding)
console.log(findings.length ? `${findings.length} findings in ${checked} files` : `rules hold in ${checked} files`)
process.exitCode = findings.length ? 1 : 0
