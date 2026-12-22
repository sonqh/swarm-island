import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./check-record.mjs', import.meta.url))
const head = '- Commit: abc1234\n- macOS: 27.2\n- Date: 2026-12-22\n\n| Key | Steps | Observation | Result |\n| --- | --- | --- | --- |\n'

function check(content, ...args) {
  const folder = mkdtempSync(join(tmpdir(), 'swarm-island-record-'))
  try {
    const file = join(folder, 'record.md')
    if (content !== null) writeFileSync(file, content)
    const flags = args.filter(arg => arg.startsWith('--'))
    const keys = args.filter(arg => !arg.startsWith('--'))
    const run = spawnSync('node', [script, ...flags, file, ...keys], { encoding: 'utf8' })
    return { status: run.status, errors: run.stderr }
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

test('a complete record passes', () => {
  assert.equal(check(head + '| `a` | Click | It opens | Pass |\n| b | Press | It closes | Pass |\n', 'a', 'b').status, 0)
})

test('a missing, repeated, failed or empty row blocks the task', () => {
  assert.match(check(head + '| a | Click | It opens | Pass |\n', 'a', 'b').errors, /b: no row/)
  assert.match(check(head + '| a | x | y | Pass |\n| a | x | y | Pass |\n', 'a').errors, /2 rows/)
  assert.match(check(head + '| a | Click | Nothing opens | Fail |\n', 'a').errors, /a: Fail/)
  assert.match(check(head + '| a | Click |  | Pass |\n', 'a').errors, /observation is empty/)
  assert.match(check(head + '| a | Pass |\n', 'a').errors, /needs key/)
})

test('a record needs its environment', () => {
  const pending = head.replace('abc1234', 'Pending')
  assert.match(check(pending + '| a | Click | It opens | Pass |\n', 'a').errors, /Commit/)
  assert.equal(check(null, 'a').status, 1)
})

test('a gap counts only with the flag and a reason', () => {
  const gap = head + '| a | Fail a turn | No event in version 1.2 | Not supported |\n'
  assert.equal(check(gap, 'a').status, 1)
  assert.equal(check(gap, '--allow-gaps', 'a').status, 0)
  assert.equal(check(gap.replace('No event in version 1.2', ''), '--allow-gaps', 'a').status, 1)
})

test('a check by the owner passes only with the words of the owner', () => {
  const row = seen => head + `| a | The owner locks the Mac | ${seen} | Pass |\n`
  assert.match(check(row('The owner reported that it looks good: the island was closed.'), 'a').errors, /a: quote the words/)
  assert.equal(check(row('The answer was "look good", without further detail.'), 'a').status, 0)
})

test('a call without keys is a usage error', () => {
  assert.equal(check(head).status, 2)
})
