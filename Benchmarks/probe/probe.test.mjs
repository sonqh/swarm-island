// Covers: REQ-INT-001
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { chainOf, keysOf, parseExecutables, parseProcesses, parseSignature } from './record.mjs'

const folder = fileURLToPath(new URL('.', import.meta.url))
const secret = 'SECRET-7f3a'
const fixture = readFileSync(join(folder, 'secret.fixture.json'), 'utf8')

// The probe writes beside its own folder, so a copy keeps the tests out of the real record.
// `tools` replaces a macOS tool with a shell script and makes the copy believe that it runs on a Mac.
function copyProbe(t, tools) {
  const root = mkdtempSync(join(tmpdir(), 'swarm island probe-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'probe'))
  let source = readFileSync(join(folder, 'probe.mjs'), 'utf8')
  const replace = (from, to) => {
    assert.ok(source.includes(from), `probe.mjs no longer contains ${from}`)
    source = source.replace(from, () => to)
  }
  if (tools) replace('process.platform', "'darwin'")
  for (const [path, body] of Object.entries(tools ?? {})) {
    const fake = join(root, path.split('/').at(-1))
    writeFileSync(fake, `#!/bin/sh\n${body}\n`)
    chmodSync(fake, 0o755)
    replace(`'${path}'`, JSON.stringify(fake))
  }
  writeFileSync(join(root, 'probe', 'probe.mjs'), source)
  writeFileSync(join(root, 'probe', 'record.mjs'), readFileSync(join(folder, 'record.mjs')))
  const log = join(root, 'local', 'probe.jsonl')
  const text = () => (existsSync(log) ? readFileSync(log, 'utf8') : '')
  return { root, script: join(root, 'probe', 'probe.mjs'), text, lines: () => text().split('\n').filter(Boolean).map(line => JSON.parse(line)) }
}

const run = (probe, args, input) => spawnSync(process.execPath, [probe.script, ...args], { input, encoding: 'utf8' })

function assertSilent(result) {
  assert.deepEqual([result.status, result.stdout, result.stderr], [0, '', ''])
}

async function until(condition) {
  for (let tries = 0; tries < 200; tries += 1) {
    if (condition()) return
    await wait(25)
  }
  assert.fail('the condition did not become true within 5 seconds')
}

test('one event gives one line and no output', t => {
  const probe = copyProbe(t)
  assertSilent(run(probe, ['claude', 'PermissionRequest'], fixture))
  const [line, ...rest] = probe.lines()
  assert.equal(rest.length, 0)
  assert.equal(line.provider, 'claude')
  assert.equal(line.event, 'PermissionRequest')
  assert.ok(Math.abs(Date.parse(line.at) - Date.now()) < 60_000)
  assert.ok(line.runMs > 0)
  assert.equal(line.input, 'ok')
  assert.equal(line.inputBytes, Buffer.byteLength(fixture))
  assert.equal(line.chainState, 'ok')
  assert.equal(statSync(join(probe.root, 'local', 'probe.jsonl')).mode & 0o777, 0o600)
})

test('no value and no unknown nested key of the input reaches the record', t => {
  assert.ok(fixture.split(secret).length > 15, 'the fixture must carry the secret in many places')
  const probe = copyProbe(t)
  assertSilent(run(probe, ['claude', 'PreToolUse'], fixture))
  assert.equal(probe.lines().length, 1)
  for (const name of readdirSync(probe.root, { recursive: true })) assert.ok(!name.includes(secret))
  assert.ok(!probe.text().includes(secret))
  assert.ok(!probe.text().includes('7f3a'))
})

test('the arguments of a parent process do not reach the record', t => {
  const probe = copyProbe(t)
  const parent = `require('child_process').spawnSync(process.execPath, [${JSON.stringify(probe.script)}, 'claude', 'Stop'], { input: '{}' })`
  assert.equal(spawnSync(process.execPath, ['-e', parent, secret]).status, 0)
  assert.equal(probe.lines().length, 1)
  assert.ok(!probe.text().includes(secret))
})

test('keys keep their path, type and size in bytes', () => {
  const keys = keysOf({
    tool_name: 'Bash',
    stop_hook_active: false,
    last_assistant_message: 'é',
    agent_id: null,
    tool_input: { command: 'ls', questions: [{ question: 'Now?' }], answers: { 'Now?': 'Yes' } },
  })
  assert.deepEqual(keys, [
    { key: 'tool_name', type: 'string', bytes: 4 },
    { key: 'stop_hook_active', type: 'boolean' },
    { key: 'last_assistant_message', type: 'string', bytes: 2 },
    { key: 'agent_id', type: 'null' },
    { key: 'tool_input', type: 'object', bytes: 75 },
    { key: 'tool_input.command', type: 'string', bytes: 2 },
    { key: 'tool_input.questions', type: 'array', bytes: 21 },
    { key: 'tool_input.questions[]', type: 'object', bytes: 19 },
    { key: 'tool_input.questions[].question', type: 'string', bytes: 4 },
    { key: 'tool_input.answers', type: 'object', bytes: 14 },
    { key: 'tool_input.answers.(other)', type: 'string', bytes: 3 },
  ])
})

test('a new key of the provider shows at the top, but free text there does not', () => {
  assert.deepEqual(keysOf({ brand_new_key: 1, 'delete my files': 'x' }).map(row => row.key), ['brand_new_key', '(other)'])
})

test('a huge input gives a short list that says so', () => {
  const keys = keysOf({ tool_input: { questions: Array.from({ length: 5000 }, () => ({ question: 'x' })) } })
  assert.equal(keys.length, 201)
  assert.equal(keys.at(-1).key, '(more)')
})

test('a broken, empty or endless input still gives one line without its text', async t => {
  for (const [input, state] of [[`{"prompt": "${secret}`, 'invalid'], ['', 'empty'], [`${secret} not json`, 'invalid'], [`["${secret}"]`, 'invalid']]) {
    const probe = copyProbe(t)
    assertSilent(run(probe, ['codex', 'Stop'], input))
    assert.equal(probe.lines()[0].input, state)
    assert.ok(!probe.text().includes(secret))
  }
  const probe = copyProbe(t)
  const child = spawn(process.execPath, [probe.script, 'codex', 'Stop'])
  child.stdin.write(`{"prompt": "${secret}`)
  await until(() => probe.lines().length === 1)
  assert.equal(probe.lines()[0].input, 'stalled')
  assert.ok(!probe.text().includes(secret))
  await until(() => child.exitCode === 0)
})

test('a wrong argument is silent and does not reach the record', t => {
  const probe = copyProbe(t)
  assertSilent(run(probe, [secret, `Stop ${secret}`, '--unknown'], '{}'))
  assert.equal(probe.lines()[0].event, '(invalid)')
  assert.equal(probe.lines()[0].provider, '(invalid)')
  assert.ok(!probe.text().includes(secret))
})

test('a record that cannot be written does not disturb the provider', t => {
  const probe = copyProbe(t)
  writeFileSync(join(probe.root, 'local'), 'a file where the folder belongs')
  assertSilent(run(probe, ['claude', 'Stop'], '{}'))
})

test('parallel hooks keep whole lines', async t => {
  const probe = copyProbe(t)
  mkdirSync(join(probe.root, 'local'))
  await Promise.all(Array.from({ length: 12 }, () => new Promise(done => {
    const child = spawn(process.execPath, [probe.script, 'claude', 'PostToolUse'])
    child.on('exit', done)
    child.stdin.end(fixture)
  })))
  assert.equal(probe.lines().length, 12)
})

test('a hold writes the event first and then its end', t => {
  const probe = copyProbe(t)
  assertSilent(run(probe, ['--hold', '1', 'claude', 'PermissionRequest'], fixture))
  const [event, end] = probe.lines()
  assert.equal(event.kind, 'event')
  assert.equal(end.kind, 'end')
  assert.equal(end.pid, event.pid)
  assert.equal(end.reason, 'finished')
  assert.ok(end.heldMs >= 1000)
})

test('a hold that the provider ends names the signal', async t => {
  for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP']) {
    const probe = copyProbe(t)
    const child = spawn(process.execPath, [probe.script, 'claude', 'PermissionRequest', '--hold', '30'])
    child.stdin.end(fixture)
    await until(() => probe.lines().length === 1)
    child.kill(signal)
    await until(() => child.exitCode !== null || child.signalCode !== null)
    assert.equal(child.exitCode, 0)
    assert.equal(probe.lines()[1].reason, signal)
  }
})

test('the real chain starts at the probe and leads to its parent', t => {
  const probe = copyProbe(t)
  run(probe, ['claude', 'Stop'], '{}')
  const line = probe.lines()[0]
  assert.equal(line.chain[0].pid, line.pid)
  assert.equal(line.chain[1].pid, process.pid)
  assert.equal(line.chain[0].parent, process.pid)
  assert.ok(line.chain[0].group > 0)
  if (process.platform === 'darwin') {
    assert.match(line.chain[0].path, /node/)
    assert.notEqual(line.chain[0].signature, 'unknown')
  }
})

test('a very large input leaves only its size', t => {
  const probe = copyProbe(t)
  assertSilent(run(probe, ['claude', 'PostToolUse'], JSON.stringify({ prompt: secret + 'x'.repeat(17 * 1024 * 1024) })))
  assert.equal(probe.lines()[0].input, 'too large')
  assert.deepEqual(probe.lines()[0].keys, [])
})

// On a Mac `comm` and `args` can contain a prompt, so the fake ps fails when the probe asks for them.
const fakePs = 'case "$*" in *args*|*,comm*) exit 1;; esac\necho "$PPID 1 7 7 ttys003 node"\necho "1 0 1 0 ?? launchd"'

test('on a Mac each process gets its signature, and lsof fills a missing path', t => {
  const probe = copyProbe(t, {
    '/bin/ps': fakePs,
    '/usr/bin/codesign': '[ "$2" = +1 ] && { echo "+1: code object is not signed at all" >&2; exit 1; }\nprintf "Executable=/bin/node\\nIdentifier=node\\nTeamIdentifier=ABC\\n" >&2',
    '/usr/sbin/lsof': 'printf "p1\\nftxt\\nn/sbin/launchd\\n"',
  })
  assertSilent(run(probe, ['claude', 'Stop'], '{}'))
  const { chain } = probe.lines()[0]
  assert.deepEqual(chain.map(row => [row.name, row.path, row.signature, row.identifier, row.team]), [
    ['node', '/bin/node', 'signed', 'node', 'ABC'],
    ['launchd', '/sbin/launchd', 'unsigned', null, null],
  ])
})

test('a stuck tool cannot hold the provider', t => {
  const stuck = "trap '' TERM\nsleep 20 >/dev/null 2>&1"
  const cases = [
    [{ '/bin/ps': stuck }, 0],
    [{ '/bin/ps': fakePs, '/usr/bin/codesign': stuck }, 2],
  ]
  for (const [tools, length] of cases) {
    const probe = copyProbe(t, tools)
    const start = performance.now()
    assertSilent(run(probe, ['claude', 'SessionEnd'], '{}'))
    assert.ok(performance.now() - start < 3000)
    const [line] = probe.lines()
    assert.equal(line.chainState, 'stalled')
    assert.equal(line.chain.length, length)
    assert.equal(line.input, 'ok')
  }
})

test('a failed ps is not an empty finding', t => {
  const probe = copyProbe(t, { '/bin/ps': 'exit 1' })
  assertSilent(run(probe, ['claude', 'Stop'], '{}'))
  assert.equal(probe.lines()[0].chainState, 'failed')
})

// The columns are pid, ppid, pgid, tpgid, tty and ucomm.
const table = `
    1     0     1     0 ??       launchd
  400     1   400     0 ??       Terminal
  410   400   410   500 ttys003  login
  411   410   411   500 ttys003  zsh
  500   411   500   500 ttys003  2.1.0
  600   500   600     0 ??       sh
  601   600   600     0 ??       My Tool
`

test('the chain keeps the device and both process groups', () => {
  const chain = chainOf(parseProcesses(table), 601)
  assert.deepEqual(chain.map(row => row.pid), [601, 600, 500, 411, 410, 400, 1])
  assert.equal(chain[0].name, 'My Tool')
  assert.equal(chain[0].tty, null)
  assert.deepEqual(chain[2], { pid: 500, parent: 411, name: '2.1.0', tty: '/dev/ttys003', group: 500, foreground: 500 })
})

test('the chain has at most ten parents and ends in a loop', () => {
  const long = Array.from({ length: 40 }, (_, index) => `${index + 2} ${index + 1} 1 0 ?? sh`).join('\n')
  assert.equal(chainOf(parseProcesses(long), 41).length, 11)
  assert.equal(chainOf(parseProcesses('5 6 5 0 ?? a\n6 5 5 0 ?? b'), 5).length, 2)
})

test('the signature keeps the team, the identifier and the path', () => {
  const signed = 'Executable=/Users/me/.local/share/claude/versions/2.1.0\nIdentifier=com.example.tool\nFormat=Mach-O thin (arm64)\nTeamIdentifier=ABCDE12345\n'
  assert.deepEqual(parseSignature(signed, '/Users/me'), {
    path: '~/.local/share/claude/versions/2.1.0', signature: 'signed', identifier: 'com.example.tool', team: 'ABCDE12345',
  })
  const adhoc = 'Executable=/opt/homebrew/bin/node\nIdentifier=node\nSignature=adhoc\nTeamIdentifier=not set\n'
  assert.deepEqual(parseSignature(adhoc, '/Users/me'), {
    path: '/opt/homebrew/bin/node', signature: 'adhoc', identifier: 'node', team: null,
  })
  assert.equal(parseSignature('+12: code object is not signed at all\n', '/Users/me').signature, 'unsigned')
  assert.equal(parseSignature('', '/Users/me').signature, 'unknown')
})

test('the first text file of a process is its executable', () => {
  const paths = parseExecutables('p12\nftxt\nn/Users/me/bin/tool\nftxt\nn/usr/lib/dyld\np13\nftxt\nn/bin/zsh\n', '/Users/me')
  assert.deepEqual([...paths], [[12, '~/bin/tool'], [13, '/bin/zsh']])
})
