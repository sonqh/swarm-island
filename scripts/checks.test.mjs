import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./checks.sh', import.meta.url))

function run(t, checks) {
  const root = mkdtempSync(join(tmpdir(), 'swarm-island-checks-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'scripts/checks'), { recursive: true })
  copyFileSync(script, join(root, 'scripts/checks.sh'))
  for (const [name, text] of Object.entries(checks)) writeFileSync(join(root, 'scripts/checks', name), text)
  const result = spawnSync('bash', [join(root, 'scripts/checks.sh')], { encoding: 'utf8', cwd: tmpdir(), input: 'typed\n' })
  return { status: result.status, lines: result.stdout.trim().split('\n') }
}

test('an empty folder passes and says so', t => {
  assert.deepEqual(run(t, {}), { status: 0, lines: ['no check'] })
})

test('a check starts in the root of the repository', t => {
  const { status, lines } = run(t, { 'a.sh': 'test -f scripts/checks.sh && echo found' })
  assert.equal(status, 0)
  assert.deepEqual(lines, ['== scripts/checks/a.sh', 'found', '1 checks passed'])
})

test('one failure does not stop the next check, and the end names it', t => {
  const { status, lines } = run(t, { 'c.sh': 'echo third', 'b.sh': 'exit 3', 'a.sh': 'echo first' })
  assert.equal(status, 1)
  assert.deepEqual(lines, [
    '== scripts/checks/a.sh', 'first', '== scripts/checks/b.sh', '== scripts/checks/c.sh', 'third',
    '::error::check failed: scripts/checks/b.sh',
  ])
})

test('a name can have a space', t => {
  const { status, lines } = run(t, { 'a b.sh': 'exit 1' })
  assert.equal(status, 1)
  assert.equal(lines.at(-1), '::error::check failed: scripts/checks/a b.sh')
})

test('a check cannot read the input of the runner', t => {
  const { lines } = run(t, { 'a.sh': 'cat', 'b.sh': 'echo last' })
  assert.deepEqual(lines, ['== scripts/checks/a.sh', '== scripts/checks/b.sh', 'last', '2 checks passed'])
})
