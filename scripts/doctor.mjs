// Checks whether this Mac can build, test and measure SwarmIsland. Changes nothing.
// Usage: node scripts/doctor.mjs
// Exit 0 when every required check passes, 1 otherwise.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = path => readFileSync(root + path, 'utf8')

// Read the pins from the files that own them, so this script cannot drift.
const specCtx = read('spec-ctx.toml').match(/spec-ctx@([\d.]+)/)[1]
const workflow = read('.github/workflows/specs.yml')
const openspec = workflow.match(/@fission-ai\/openspec@([\d.]+)/)[1]
const ste = workflow.match(/ste-humanize-skill@([0-9a-f]{40})/)[1]

function run(command, ...args) {
  const result = spawnSync(command, args, {
    cwd: root, encoding: 'utf8', timeout: 120_000, env: { ...process.env, OPENSPEC_TELEMETRY: '0' },
  })
  const text = ((result.stdout ?? '') + (result.stderr ?? '')).trim()
  return { ok: result.status === 0, text, line: text.split('\n')[0] }
}

const atLeast = (text, major) => Number(text.match(/(\d+)(\.\d+)*/)?.[1]) >= major
const rows = []
const check = (stage, name, ok, detail, fix) => rows.push({ stage, name, ok: Boolean(ok), detail, fix })

// Required: the design checks, the Swift build and the test loop.
const os = run('sw_vers', '-productVersion')
check('required', 'macOS 27, Apple silicon', os.ok && atLeast(os.line, 27) && process.arch === 'arm64',
  `${os.line || process.platform} ${process.arch}`, 'Use an Apple silicon Mac with macOS 27')
const xcode = run('xcodebuild', '-version')
check('required', 'Xcode 27', xcode.ok && atLeast(xcode.line, 27), xcode.line,
  'Install Xcode 27, then run: sudo xcode-select -s /Applications/Xcode.app')
const swift = run('swift', '--version').text.match(/Swift version ([\d.]+)/)?.[1] ?? ''
check('required', 'Swift 6', atLeast(swift, 6), swift, 'Select the Xcode 27 toolchain')
const format = run('xcrun', '--find', 'swift-format')
check('required', 'swift-format', format.ok, format.ok ? 'in toolchain' : '', 'Select the Xcode 27 toolchain')
check('required', 'Node 22', atLeast(process.versions.node, 22), process.version, 'Install Node 22 or later')
const python = run('python3', '--version')
check('required', 'Python 3', python.ok, python.line, 'Run: xcode-select --install')
const base = run('git', 'rev-parse', '--verify', '--short', 'origin/main')
check('required', 'origin/main', base.ok, base.line, 'Run: git fetch origin main')
const sc = run('npx', '-y', `spec-ctx@${specCtx}`, 'check', '--strict')
check('required', `spec-ctx ${specCtx}`, sc.ok, sc.line, 'Read the output of: check --strict')
const os2 = run('npx', '-y', `@fission-ai/openspec@${openspec}`, 'validate', '--all', '--strict')
check('required', `OpenSpec ${openspec}`, os2.ok, os2.text.split('\n').at(-1), 'Read the output of: validate --all --strict')
const pin = run('git', '-C', '../ste-humanize-skill', 'rev-parse', 'HEAD')
check('required', 'ste-humanize at the CI pin', pin.line === ste, pin.ok ? pin.line.slice(0, 7) : 'missing',
  'Follow the clone steps in docs/writing.md')

// Needed by one stage only. A gap here does not block the stages before it.
for (const tool of ['claude', 'codex']) {
  const found = run(tool, '--version')
  check('007', `${tool} CLI`, found.ok, found.line, `Install the ${tool} CLI`)
}
const tmux = run('tmux', '-V')
check('007', 'tmux', tmux.ok, tmux.line, 'Run: brew install tmux')
const identities = Number(run('security', 'find-identity', '-v', '-p', 'codesigning').text.match(/(\d+) valid/)?.[1] ?? 0)
check('006', 'signing identity', identities > 0, `${identities} valid`, 'Add an Apple Development certificate in Xcode')
const trace = run('xcrun', 'xctrace', 'version')
check('006', 'xctrace', trace.ok, trace.line, 'Select the full Xcode with xcode-select')

for (const row of rows) {
  console.log(`${row.ok ? 'ok  ' : 'FAIL'} ${row.stage.padEnd(8)} ${row.name.padEnd(27)} ${row.detail}`)
  if (!row.ok) console.log(`     fix: ${row.fix}`)
}

const next = run('npx', '-y', `spec-ctx@${specCtx}`, 'next', '--json')
try {
  const step = JSON.parse(next.text)
  console.log(`\nplan: ${step.state}${step.human ? ' (needs the owner)' : ''}. ${step.reason ?? ''}`)
} catch {
  console.log('\nplan: unknown. Run spec-ctx next --json')
}
process.exitCode = rows.some(row => row.stage === 'required' && !row.ok) ? 1 : 0
