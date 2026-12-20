import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const mac = process.platform === 'darwin' ? false : 'needs macOS'

// A fake `swift` on PATH lets CI check the wrapper without a Swift toolchain.
function runWrapper(output, status) {
  const bin = mkdtempSync(join(tmpdir(), 'swarm-island-swift-'))
  try {
    writeFileSync(join(bin, 'swift'), `#!/bin/bash\ncat <<'OUT'\n${output}\nOUT\nexit ${status}\n`)
    chmodSync(join(bin, 'swift'), 0o755)
    return spawnSync('bash', [join(root, 'scripts/test.sh'), '--filter', 'X'], {
      encoding: 'utf8', env: { ...process.env, PATH: bin + delimiter + process.env.PATH },
    }).status
  } finally {
    rmSync(bin, { recursive: true, force: true })
  }
}

test('the test wrapper rejects an empty selection', () => {
  assert.equal(runWrapper('warning: No matching test cases were run', 0), 1)
  assert.equal(runWrapper('Executed 0 tests, with 0 failures', 0), 1)
  assert.equal(runWrapper('Test run with 0 tests in 0 suites passed', 0), 1)
})

test('the test wrapper accepts either framework and keeps a failure status', () => {
  assert.equal(runWrapper('Test run with 1 test in 1 suite passed', 0), 0)
  assert.equal(runWrapper('Executed 0 tests, with 0 failures\nTest run with 12 tests in 2 suites passed', 0), 0)
  assert.equal(runWrapper('Executed 3 tests, with 0 failures', 0), 0)
  assert.equal(runWrapper('Executed 3 tests, with 1 failure', 7), 7)
})

function measure(...args) {
  const result = spawnSync('swift', ['Benchmarks/measure.swift', ...args], { cwd: root, encoding: 'utf8' })
  return { status: result.status, report: result.stdout ? JSON.parse(result.stdout) : null }
}

test('the sampler separates a quiet process from a busy one', { skip: mac }, () => {
  const quiet = spawn('sleep', ['60'])
  const busy = spawn('yes', [], { stdio: 'ignore' })
  try {
    const idle = measure('--pid', quiet.pid, '--seconds', '2', '--max-cpu', '0.2', '--max-steady-mib', '50')
    assert.equal(idle.status, 0)
    assert.equal(idle.report.result, 'within limits')
    const loop = measure('--pid', busy.pid, '--seconds', '2', '--max-cpu', '0.2')
    assert.equal(loop.status, 1)
    assert.ok(loop.report.cpuPercentOfOneCore > 50 && loop.report.cpuPercentOfOneCore < 110)
  } finally {
    quiet.kill()
    busy.kill()
  }
})

test('the sampler never passes a run with missing evidence', { skip: mac }, () => {
  assert.equal(measure('--name', 'no-such-process', '--seconds', '1', '--max-cpu', '50').status, 3)
  // The process exits during the run, after the script has compiled and started.
  const short = spawn('sleep', ['6'])
  const run = measure('--pid', short.pid, '--seconds', '12', '--max-cpu', '50')
  assert.equal(run.status, 3)
  assert.equal(run.report.result, 'incomplete')
  assert.equal(measure('--seconds', '1').status, 2)
})
