import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./lint-rules.mjs', import.meta.url))

function lint(files) {
  const root = mkdtempSync(join(tmpdir(), 'swarm-island-lint-'))
  try {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(root, path)), { recursive: true })
      writeFileSync(join(root, path), text)
    }
    const run = spawnSync('node', [script], { encoding: 'utf8', env: { ...process.env, LINT_ROOT: root } })
    return { status: run.status, errors: run.stderr }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

// One real violation for each rule. A rule without a row here has no proof that it can fail.
const violations = [
  ['clock', 'Sources/SwarmIslandCore/A.swift', 'let now = Date()'],
  ['timer', 'Sources/SwarmIslandApp/A.swift', 'let t = Timer.publish(every: 1, on: .main, in: .common)'],
  ['timer', 'Sources/SwarmIslandSystem/A.swift', 'try await Task.sleep(for: .seconds(1))'],
  ['core-pure', 'Sources/SwarmIslandCore/A.swift', 'import AppKit'],
  ['core-pure', 'Sources/SwarmIslandCore/A.swift', 'func load() async -> Int { 1 }'],
  ['view-import', 'Sources/SwarmIslandApp/HomeView.swift', 'import SwarmIslandSystem'],
  ['one-store', 'Sources/SwarmIslandApp/ShelfModel.swift', '@Observable final class ShelfModel {}'],
  ['theme', 'Sources/SwarmIslandApp/HomeView.swift', 'Text(title).font(.system(size: 15))'],
  ['log', 'Sources/SwarmIslandAgents/A.swift', 'print(frame.command)'],
  ['unsafe', 'Sources/SwarmIslandSystem/A.swift', 'final class Box: @unchecked Sendable {}'],
  ['watch-input', 'Sources/SwarmIslandSystem/A.swift', 'NSEvent.addGlobalMonitorForEvents(matching: .keyDown) { _ in }'],
  ['activate', 'Sources/SwarmIslandApp/IslandPanel.swift', 'NSApp.activate()'],
  ['network', 'Sources/SwarmIslandSystem/A.swift', 'let session = URLSession.shared'],
  ['terminal-input', 'Sources/SwarmIslandSystem/A.swift', 'let source = "tell application id \\"com.apple.Terminal\\" to do script \\"ls\\""'],
  ['test-library', 'Tests/SwarmIslandCoreTests/A.swift', 'import XCTest'],
  ['test-wait', 'Tests/SwarmIslandCoreTests/A.swift', 'try await Task.sleep(for: .seconds(1))'],
  ['test-focus', 'Tests/SwarmIslandAppTests/A.swift', '#expect(!NSApp.isActive)'],
  ['test-focus', 'Tests/SwarmIslandAppTests/A.swift', 'NSApp.activate(ignoringOtherApps: true)'],
]
for (const [rule, path, line] of violations) {
  test(`${rule} rejects: ${line}`, () => {
    const run = lint({ [path]: `${line}\n` })
    assert.equal(run.status, 1)
    assert.match(run.errors, new RegExp(`${path}:1  ${rule}  .{15,}`))
  })
}

test('correct code passes', () => {
  const run = lint({
    'Sources/SwarmIslandSystem/SystemTime.swift': 'import Foundation\nlet now = Date()\ntry await Task.sleep(for: .seconds(1))\n',
    'Sources/SwarmIslandCore/FocusTimer.swift': 'import Foundation\n// Date() would read the clock here\nlet timer = FocusTimer(kind: .focus)\nlet text = "print(Date())"\n',
    'Sources/SwarmIslandApp/TimerView.swift': 'import SwiftUI\nText(timerInterval: start...end)\n',
  })
  assert.equal(run.errors, '')
  assert.equal(run.status, 0)
})

test('an exception needs a reason and covers only its rule', () => {
  const at = 'Sources/SwarmIslandAgents/HookServer.swift'
  const wait = 'try await Task.sleep(for: limit)'
  assert.equal(lint({ [at]: `// rule-ok: timer 250 ms limit of one connection, 007/D5\n${wait}\n` }).status, 0)
  assert.match(lint({ [at]: `${wait} // rule-ok: timer yes\n` }).errors, /needs a reason/)
  assert.equal(lint({ [at]: `// rule-ok: clock 250 ms limit of one connection\n${wait}\n` }).status, 1)
})

test('a suite with a real window needs the common parent', () => {
  const at = 'Tests/SwarmIslandAppTests/MenuBarTests.swift'
  const harness = 'private final class Harness {\n    let panel = IslandPanel()\n}\n'
  const suite = '@MainActor @Suite(.serialized)\nstruct MenuBarTests {\n    @Test func a() {}\n}\n'
  assert.match(lint({ [at]: harness + suite }).errors, /MenuBarTests\.swift:6  window-suite/)
  assert.equal(lint({ [at]: `${harness}extension WindowTests {\n${suite.replace(/^(?=.)/gm, '    ')}}\n` }).status, 0)
  assert.equal(lint({ [at]: suite }).status, 0)
})

test('a type with stop() needs a test that uses it afterwards', () => {
  const source = { 'Sources/SwarmIslandApp/SettingsWindow.swift': 'final class SettingsWindow: NSObject {\n    func stop() { window.close() }\n}\n' }
  const body = (...lines) => ({ ...source, 'Tests/SwarmIslandAppTests/A.swift': ['// Stopped: SettingsWindow', '@Test func a() {', ...lines, '}', ''].join('\n') })
  assert.match(lint(source).errors, /SettingsWindow\.swift:2  stop-test  .*uses SettingsWindow again/)
  assert.match(lint(body('harness.stop()', '#expect(!window.isVisible)')).errors, /stop-test/)
  assert.match(lint(body('defer { harness.stop() }', 'settings.show()', '#expect(true)')).errors, /stop-test/)
  assert.equal(lint(body('harness.stop()', 'settings.show()', '#expect(!window.isVisible)')).status, 0)
})

test('stop() in a protocol needs no test, but a type after it does', () => {
  const at = 'Sources/SwarmIslandSystem/MediaSource.swift'
  const source = 'public protocol MediaSource: AnyObject, Sendable {\n    func stop() async\n}\n'
  const adapter = 'final class MediaAdapter: MediaSource {\n    func stop() async {}\n}\n'
  assert.equal(lint({ [at]: source }).status, 0)
  const { errors } = lint({ [at]: source + adapter + source })
  assert.match(errors, /MediaSource\.swift:5  stop-test  .*uses MediaAdapter again/)
  assert.equal(errors.match(/stop-test/g).length, 1)
})

test('a blank line inside a design decision is found', () => {
  const at = 'openspec/changes/003-x/design.md'
  const whole = '## Decisions\n\n- D1 **A.** Text.\n  ```swift\n  let a = 1\n  let b = 2\n  ```\n- D2 **B.** Text.\n\n## Risks\n\n- Text\n'
  assert.equal(lint({ [at]: whole }).status, 0)
  assert.match(lint({ [at]: whole.replace('let a = 1\n', 'let a = 1\n\n') }).errors, /design\.md:7  decision-cut  .*D1/)
})

test('a repeated mistake cannot stay a sentence', () => {
  const head = '| Mistake | Seen in | Level | Guard |\n| --- | --- | --- | --- |\n'
  const row = (...cells) => ({ 'docs/lessons.md': `${head}| ${cells.join(' | ')} |\n`, 'scripts/x.mjs': '' })
  assert.equal(lint(row('A', '003/1.1', 'judgment', 'Look twice')).status, 0)
  assert.match(lint(row('A', '003/1.1, 003/1.2', 'judgment', 'Look twice')).errors, /lesson-repeat.*2 times/)
  assert.match(lint(row('A', '003/1.1, 003/1.2', 'open', 'None')).errors, /lesson-repeat/)
  assert.equal(lint(row('A', '003/1.1, 003/1.2', 'lint', '`scripts/x.mjs`')).status, 0)
  assert.match(lint(row('A', '003/1.1', 'test', '`scripts/gone.mjs`')).errors, /lesson-guard/)
  assert.match(lint(row('A', '003/1.1', 'maybe', 'x')).errors, /lesson-level/)
  assert.match(lint(row('A', '003/1.1', 'lint', '')).errors, /lesson-row/)
})
