// Reads the result of the `swift` job on a hosted Mac for the present commit.
// For a machine without Swift, for example a cloud session. It changes no commit and pushes nothing.
// Usage: node scripts/hosted-mac.mjs test [--filter <pattern>]   All tests pass and the filter matches at least one
//        node scripts/hosted-mac.mjs step "<name>"               One step of the job passed, for example "Check the app"
//        node scripts/hosted-mac.mjs format                      Apply the changes of swift-format to the checkout
// Exit 0 on success, 1 on a failure or without evidence, 2 on a usage error.
import { spawnSync } from 'node:child_process'

const waitSeconds = Number(process.env.HOSTED_MAC_WAIT ?? 540)
const pollSeconds = Number(process.env.HOSTED_MAC_POLL ?? 10)

function stop(message, code = 1) {
  console.error(message)
  process.exit(code)
}

function run(command, ...args) {
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 1 << 28 })
  if (result.status !== 0) stop(`${command} ${args.join(' ')}\n${(result.stderr || String(result.error ?? '')).trim()}`)
  return result.stdout
}

const [mode, ...rest] = process.argv.slice(2)
let filter = null
if (mode === 'test') {
  if (rest.length === 2 && rest[0] === '--filter') filter = new RegExp(rest[1])
  else if (rest.length) stop('usage: hosted-mac.mjs test [--filter <pattern>]', 2)
} else if (!(mode === 'step' && rest.length === 1) && !(mode === 'format' && !rest.length)) {
  stop('usage: hosted-mac.mjs test [--filter <pattern>] | step "<name>" | format', 2)
}

// The evidence must belong to the files in this checkout. `spec-ctx` writes .ctx itself, so it does not count.
const changed = run('git', 'status', '--porcelain').split('\n').filter(line => line && !line.slice(3).startsWith('.ctx/'))
if (changed.length) stop(`Commit these files first. The hosted Mac sees only commits.\n${changed.join('\n')}`)
const head = run('git', 'rev-parse', 'HEAD').trim()
const branch = run('git', 'rev-parse', '--abbrev-ref', 'HEAD').trim()
if (run('git', 'ls-remote', 'origin', `refs/heads/${branch}`).split('\t')[0] !== head) stop(`Push ${branch} first: git push -u origin ${branch}`)
const repository = process.env.HOSTED_MAC_REPOSITORY
  ?? run('git', 'remote', 'get-url', 'origin').trim().match(/([^/:]+\/[^/]+?)(?:\.git)?$/)[1]

const api = path => JSON.parse(run('gh', 'api', `repos/${repository}/${path}`))
const deadline = Date.now() + waitSeconds * 1000
let job = null
for (;;) {
  const runs = api(`actions/runs?head_sha=${head}&event=push`).workflow_runs.filter(item => item.path.endsWith('/swift.yml'))
  const latest = runs.sort((a, b) => b.id - a.id)[0]
  if (latest?.status === 'completed') {
    job = api(`actions/runs/${latest.id}/jobs`).jobs.find(item => item.name === 'swift')
    console.log(`hosted Mac: ${latest.html_url} (${latest.conclusion}, commit ${head.slice(0, 7)})`)
    break
  }
  if (Date.now() >= deadline) {
    stop(latest ? `The run is not finished after ${waitSeconds} s. Run the same command again: ${latest.html_url}`
      : `No run exists for ${head.slice(0, 7)}. Use a branch that starts with feat/ or fix/.`)
  }
  await new Promise(done => setTimeout(done, pollSeconds * 1000))
}
if (!job) stop('The run has no job named swift.')

const log = run('gh', 'api', `repos/${repository}/actions/jobs/${job.id}/logs`).split('\n')
  .map(line => line.replace(/^\uFEFF?\d{4}-\d\d-\d\dT[\d:.]+Z /, '').replace(/\x1b\[[\d;]*m|\r$/g, ''))
const step = name => job.steps.find(item => item.name === name)

if (mode === 'format') {
  if (step('Print the format patch')?.conclusion !== 'success') stop('The hosted Mac made no format patch.')
  const patch = Buffer.from(log.filter(line => line.startsWith('PATCH ')).map(line => line.slice(6)).join(''), 'base64')
  if (!patch.length) {
    console.log('swift-format: nothing to change')
  } else {
    const result = spawnSync('git', ['apply', '-'], { input: patch, encoding: 'utf8' })
    if (result.status !== 0) stop(result.stderr)
    console.log(run('git', 'diff', '--stat').trim())
  }
  process.exit(0)
}

function requireStep(name) {
  const found = step(name)
  if (found?.conclusion === 'success') return
  const useful = log.filter(line => /\.swift:\d+:\d+: error:|^error: (?!SwiftCompile)|✘|^##\[error\]/.test(line))
  console.error((useful.length ? useful : log.slice(-40)).slice(0, 80).join('\n'))
  if (step('Expect the tests to fail')?.conclusion === 'success') {
    stop('The tests fail, as this red commit expects. Check above that the reason is the missing behavior. This is no evidence for a task.')
  }
  stop(`step "${name}": ${found?.conclusion ?? 'missing'}`)
}

if (mode === 'step') {
  requireStep(rest[0])
  console.log(`step "${rest[0]}": success`)
} else {
  requireStep('Test')
  const listed = log.filter(line => line.startsWith('LISTED ')).map(line => line.slice(7))
  const matched = filter ? listed.filter(name => filter.test(name)) : listed
  if (!matched.length) stop(`error: no test ran for: ${rest.join(' ') || 'swift test'}`)
  console.log(`${matched.length} of ${listed.length} tests match and all tests passed`)
}
