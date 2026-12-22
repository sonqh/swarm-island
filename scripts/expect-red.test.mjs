import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./expect-red.sh', import.meta.url))

// A fake `swift` gives the output and the exit code of the build and of the tests.
function expectRed(t, { build = ['', 0], tests = ['', 0] }) {
  const root = mkdtempSync(join(tmpdir(), 'swarm-island-red-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const answer = ([text, code]) => `printf '%b\\n' '${text}'; exit ${code}`
  writeFileSync(join(root, 'swift'), `#!/bin/bash\nif [ "$1" = build ]; then ${answer(build)}; else ${answer(tests)}; fi\n`)
  chmodSync(join(root, 'swift'), 0o755)
  return spawnSync('bash', [script], { encoding: 'utf8', env: { ...process.env, PATH: root + delimiter + process.env.PATH } }).status
}

test('a failing test is the expected result of a red commit', t => {
  assert.equal(expectRed(t, { tests: ['✘ Test dwell() recorded an issue at A.swift:3', 1] }), 0)
})

test('a compile error counts, also with color codes', t => {
  assert.equal(expectRed(t, { build: ['/x/A.swift:4:31: \\033[1;31merror: \\033[0mcannot find Timer', 1] }), 0)
})

test('a red commit with passing tests fails', t => {
  assert.equal(expectRed(t, { tests: ['Test run with 3 tests passed', 0] }), 1)
})

test('a failure outside the code fails', t => {
  assert.equal(expectRed(t, { build: ['error: could not resolve the package', 1] }), 1)
  assert.equal(expectRed(t, { tests: ['Test run with 0 tests passed', 0] }), 1)
})
