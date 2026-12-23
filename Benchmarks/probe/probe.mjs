// The command of each hook in the assistant trial. docs/feasibility.md says what it may record.
// Usage: node probe.mjs [--hold <seconds>] <claude|codex> <event>   with the JSON of the hook on standard input.
// Appends one line to Benchmarks/local/probe.jsonl. With --hold it stays alive and appends a second line at its end.
// Prints nothing and exits with code 0 in every case, because a provider reads both as an answer.
// Implements: REQ-INT-001
import { execFile } from 'node:child_process'
import { appendFileSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chainOf, keysOf, parseExecutables, parseProcesses, parseSignature } from './record.mjs'

const log = fileURLToPath(new URL('../local/probe.jsonl', import.meta.url))
const maxInput = 16 * 1024 * 1024
// Claude Code gives all hooks of `SessionEnd` 1.5 seconds together, and the provider waits for most other hooks.
const deadlineMs = 1200

const event = {
  kind: 'event', provider: '(invalid)', event: '(invalid)', at: new Date(performance.timeOrigin).toISOString(), pid: process.pid,
  runMs: 0, input: 'stalled', inputBytes: 0, keys: [], chainState: 'stalled', chain: [],
}
const children = new Set()
let isWritten = false
let holdStart = null

function append(row) {
  try {
    mkdirSync(dirname(log), { recursive: true, mode: 0o700 })
    appendFileSync(log, `${JSON.stringify(row)}\n`, { mode: 0o600 })
  } catch {
    // The provider must not notice a full disk or a missing permission.
  }
}

function writeEvent() {
  if (isWritten) return
  isWritten = true
  // SIGKILL, because a stuck tool can ignore SIGTERM.
  for (const child of children) child.kill('SIGKILL')
  event.runMs = Math.round(performance.now())
  append(event)
}

function end(reason) {
  writeEvent()
  if (reason !== 'finished' || holdStart !== null) {
    append({ kind: 'end', pid: process.pid, at: new Date().toISOString(), reason, heldMs: holdStart === null ? 0 : Math.round(performance.now() - holdStart) })
  }
  process.exit(0)
}

function readArguments(args) {
  const rest = [...args]
  const flag = rest.indexOf('--hold')
  const seconds = flag < 0 ? 0 : Number(rest.splice(flag, 2)[1])
  if (['claude', 'codex'].includes(rest[0])) event.provider = rest[0]
  if (/^[A-Za-z]{1,40}$/.test(rest[1] ?? '')) event.event = rest[1]
  return seconds > 0 && seconds <= 600 ? seconds : 0
}

function readInput() {
  return new Promise(resolve => {
    const chunks = []
    process.stdin.on('data', chunk => {
      event.inputBytes += chunk.length
      if (event.inputBytes <= maxInput) chunks.push(chunk)
    })
    process.stdin.on('end', () => resolve(Buffer.concat(chunks).toString()))
    process.stdin.on('error', () => resolve(null))
  })
}

function describeInput(text) {
  if (text === null) return
  if (event.inputBytes > maxInput) {
    event.input = 'too large'
    return
  }
  event.input = text.trim() ? 'invalid' : 'empty'
  try {
    const input = JSON.parse(text)
    if (input === null || typeof input !== 'object' || Array.isArray(input)) return
    event.keys = keysOf(input)
    event.input = 'ok'
  } catch {
    // The message of a JSON error quotes the input, so only the state stays.
  }
}

const output = (command, ...args) => new Promise(resolve => {
  const child = execFile(command, args, { maxBuffer: maxInput }, (_, stdout, stderr) => {
    children.delete(child)
    resolve({ stdout, stderr })
  })
  children.add(child)
})

async function readChain() {
  const { stdout } = await output('/bin/ps', '-A', '-o', 'pid=,ppid=,pgid=,tpgid=,tty=,ucomm=')
  const chain = chainOf(parseProcesses(stdout), process.pid)
  event.chain = chain
  if (chain.length === 0) {
    event.chainState = 'failed'
    return
  }
  if (process.platform === 'darwin') await addSignatures(chain)
  event.chainState = 'ok'
}

async function addSignatures(chain) {
  const signatures = await Promise.all(chain.map(row => output('/usr/bin/codesign', '-dv', `+${row.pid}`)))
  const signed = chain.map((row, index) => ({ ...row, ...parseSignature(signatures[index].stderr, homedir()) }))
  event.chain = signed
  const missing = signed.filter(row => !row.path).map(row => row.pid)
  if (missing.length === 0) return
  const files = await output('/usr/sbin/lsof', '-a', '-d', 'txt', '-Fn', '-p', missing.join(','))
  const paths = parseExecutables(files.stdout, homedir())
  event.chain = signed.map(row => ({ ...row, path: row.path ?? paths.get(row.pid) ?? null }))
}

process.on('uncaughtException', () => end('error'))
for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(signal, () => end(signal))

const holdSeconds = readArguments(process.argv.slice(2))
let deadline
await Promise.race([
  Promise.all([readInput().then(describeInput), readChain()]),
  new Promise(resolve => { deadline = setTimeout(resolve, deadlineMs - performance.now()) }),
])
clearTimeout(deadline)
writeEvent()
if (holdSeconds === 0) end('finished')
holdStart = performance.now()
setTimeout(end, holdSeconds * 1000, 'finished')
