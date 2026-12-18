import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'feedback-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const dir of ['scripts', 'docs']) mkdirSync(join(root, dir))
  for (const file of ['scripts/feedback.mjs', 'docs/feedback-template.md']) {
    copyFileSync(new URL('../' + file, import.meta.url), join(root, file))
  }
  const run = (...args) => spawnSync(process.execPath, [join(root, 'scripts/feedback.mjs'), ...args],
    { cwd: join(root, 'scripts'), encoding: 'utf8' })
  return { root, run }
}

test('list and invalid input write nothing', t => {
  const { root, run } = fixture(t)
  assert.equal(run('list').stdout, '')
  for (const args of [
    ['spec-ctx', 'bug', '../escape'], ['elsewhere', 'bug', 'case'],
    ['swarm-island', 'post', 'report'], ['spec-ctx', 'bug'], ['list', 'extra']
  ]) assert.equal(run(...args).status, 2)
  assert.equal(existsSync(join(root, '.ctx')), false)
})

test('drafts stay separate by repository and never replace notes', t => {
  const { root, run } = fixture(t)
  const result = run('spec-ctx', 'bug', 'missing-step')
  assert.equal(result.status, 0, result.stderr)
  const path = join(root, result.stdout.trim())
  const text = readFileSync(path, 'utf8')
  assert.match(text, /sonqh\/spec-ctx \| bug/)
  assert.match(text, /## Reproduction/)
  assert.doesNotMatch(text, /TITLE|REPOSITORY|KIND|DATE|ENVIRONMENT/)
  writeFileSync(path, 'original notes')
  assert.equal(run('spec-ctx', 'improvement', 'missing-step').status, 1)
  assert.equal(readFileSync(path, 'utf8'), 'original notes')
  assert.equal(run('swarm-island', 'improvement', 'missing-step').status, 0)
  assert.deepEqual(run('list').stdout.trim().split('\n'), [
    '.ctx/local/feedback/spec-ctx-missing-step.md',
    '.ctx/local/feedback/swarm-island-missing-step.md'
  ])
})
