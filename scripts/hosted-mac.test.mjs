import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./hosted-mac.mjs', import.meta.url))
const stamp = '2026-12-22T07:07:28.3078060Z '
const listed = ['LISTED CoreTests.ReducerTests/dwell()', 'LISTED CoreTests.LayoutTests/peek()']

// A real Git checkout with a remote, and a fake `gh` that answers from files.
function fixture(t, { status = 'completed', test: testStep = 'success', red = 'skipped', log = listed, runs = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'swarm-island-hosted-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const work = join(root, 'work')
  const git = (...args) => {
    const result = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: work, encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
    return result.stdout.trim()
  }
  spawnSync('git', ['init', '-q', '--bare', join(root, 'remote.git')])
  spawnSync('git', ['init', '-q', '-b', 'feat/x', work])
  writeFileSync(join(work, 'A.swift'), 'let a=1\n')
  git('add', '-A')
  git('commit', '-qm', 'one')
  git('remote', 'add', 'origin', join(root, 'remote.git'))
  git('push', '-q', '-u', 'origin', 'feat/x')
  const answers = {
    runs: { workflow_runs: runs ? [{ id: 7, path: '.github/workflows/swift.yml', status, conclusion: testStep, html_url: 'https://example.com/7' }] : [] },
    jobs: { jobs: [{ id: 8, name: 'swift', steps: [
      { name: 'Expect the tests to fail', conclusion: red },
      { name: 'Print the format patch', conclusion: 'success' }, { name: 'Test', conclusion: testStep },
      { name: 'Check the app', conclusion: 'success' }] }] },
  }
  writeFileSync(join(root, 'runs'), JSON.stringify(answers.runs))
  writeFileSync(join(root, 'jobs'), JSON.stringify(answers.jobs))
  writeFileSync(join(root, 'log'), log.map(line => stamp + line).join('\n'))
  writeFileSync(join(root, 'gh'), `#!/bin/bash\ncase "$2" in\n*/logs) cat "${root}/log" ;;\n*/runs/7/jobs) cat "${root}/jobs" ;;\n*head_sha=${git('rev-parse', 'HEAD')}*) cat "${root}/runs" ;;\n*) echo '{"workflow_runs":[]}' ;;\nesac\n`)
  chmodSync(join(root, 'gh'), 0o755)
  const run = (...args) => {
    const result = spawnSync('node', [script, ...args], { cwd: work, encoding: 'utf8', env: { ...process.env,
      PATH: root + delimiter + process.env.PATH, HOSTED_MAC_REPOSITORY: 'o/r', HOSTED_MAC_WAIT: '0', HOSTED_MAC_POLL: '0' } })
    return { status: result.status, text: result.stdout + result.stderr }
  }
  return { work, git, run }
}

test('a passed run with a matching test is evidence', t => {
  const { run } = fixture(t)
  assert.deepEqual([run('test').status, run('test', '--filter', 'ReducerTests|LayoutTests').status], [0, 0])
  assert.match(run('test', '--filter', 'ReducerTests').text, /1 of 2 tests match/)
  assert.equal(run('step', 'Check the app').status, 0)
})

test('a filter without a match is no evidence', t => {
  const { run } = fixture(t)
  const result = run('test', '--filter', 'ReducerTest5')
  assert.equal(result.status, 1)
  assert.match(result.text, /no test ran/)
})

test('a run without a package is no evidence', t => {
  const { run } = fixture(t, { test: 'skipped', log: ['No Package.swift yet. Nothing was built.'] })
  assert.equal(run('test').status, 1)
  assert.equal(run('step', 'Sign the app').status, 1)
})

test('a failure shows the useful lines', t => {
  const { run } = fixture(t, { test: 'failure', log: [...listed, 'noise', '✘ Test dwell() recorded an issue at A.swift:3'] })
  const result = run('test', '--filter', 'LayoutTests')
  assert.equal(result.status, 1)
  assert.match(result.text, /✘ Test dwell\(\)/)
  assert.doesNotMatch(result.text, /noise/)
})

test('a red commit shows its failures and is no evidence', t => {
  const { run } = fixture(t, { test: 'skipped', red: 'success', log: ['noise', '✘ Test dwell() recorded an issue at A.swift:3'] })
  const result = run('test')
  assert.equal(result.status, 1)
  assert.match(result.text, /✘ Test dwell\(\)[^]*as this red commit expects/)
  assert.doesNotMatch(result.text, /noise/)
})

test('a compile error keeps its line without color codes', t => {
  const { run } = fixture(t, { test: 'skipped', log: ['/x/Trial.swift:4:31: \x1b[1;31merror: \x1b[1;39mcannot convert\x1b[0;0m'] })
  assert.match(run('test').text, /Trial\.swift:4:31: error: cannot convert\n/)
})

test('files outside the pushed commit block the evidence', t => {
  const { work, git, run } = fixture(t)
  writeFileSync(join(work, 'B.swift'), 'let b = 1\n')
  assert.match(run('test').text, /Commit these files first[^]*B\.swift/)
  git('add', '-A')
  git('commit', '-qm', 'two')
  assert.match(run('test').text, /Push feat\/x first/)
  git('push', '-q')
  assert.match(run('test').text, /No run exists/)
})

test('an unfinished run asks for a second call', t => {
  const result = fixture(t, { status: 'in_progress' }).run('test')
  assert.equal(result.status, 1)
  assert.match(result.text, /Run the same command again/)
})

test('format applies the patch of the hosted Mac', t => {
  const patch = 'diff --git a/A.swift b/A.swift\n--- a/A.swift\n+++ b/A.swift\n@@ -1 +1 @@\n-let a=1\n+let a = 1\n'
  const { work, run } = fixture(t, { log: Buffer.from(patch).toString('base64').match(/.{1,40}/g).map(part => `PATCH ${part}`) })
  assert.equal(run('format').status, 0)
  assert.equal(readFileSync(join(work, 'A.swift'), 'utf8'), 'let a = 1\n')
  assert.match(fixture(t).run('format').text, /nothing to change/)
})
