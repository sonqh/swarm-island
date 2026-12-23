// Starts the workflow app-trial.yml for the present commit, waits, prints each check and saves the images.
// Usage: node scripts/trial.mjs            Start a run
//        node scripts/trial.mjs <run id>   Read a run that exists
//        node scripts/trial.mjs app=<branch or commit> rounds=<n>
//                                          Use the app of another commit, or only repeat the calendar question
// Exit 0 when every check passed, 1 on a failure or without a result.
import { spawnSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

const waitSeconds = 540
const folder = 'Benchmarks/local/trial'

function stop(message) {
  console.error(message)
  process.exit(1)
}

function run(command, ...args) {
  const result = spawnSync(command, args, { encoding: 'utf8', maxBuffer: 1 << 28 })
  if (result.status !== 0) stop(`${command} ${args.join(' ')}\n${(result.stderr || String(result.error ?? '')).trim()}`)
  return result.stdout
}

const repository = run('git', 'remote', 'get-url', 'origin').trim().match(/([^/:]+\/[^/]+?)(?:\.git)?$/)[1]
const api = path => JSON.parse(run('gh', 'api', `repos/${repository}/${path}`))
const pause = () => new Promise(done => setTimeout(done, 5000))

const inputs = []
let id
for (const text of process.argv.slice(2)) {
  if (/^(app|rounds)=\S+$/.test(text)) inputs.push(text)
  else if (/^\d+$/.test(text) && process.argv.length === 3) id = text
  else stop(`Unknown argument: ${text}`)
}
if (!id) {
  if (run('git', 'status', '--porcelain').trim()) stop('Commit first. The hosted Mac sees only commits.')
  const head = run('git', 'rev-parse', 'HEAD').trim()
  const branch = run('git', 'rev-parse', '--abbrev-ref', 'HEAD').trim()
  if (run('git', 'ls-remote', 'origin', `refs/heads/${branch}`).split('\t')[0] !== head) stop(`Push ${branch} first.`)
  const list = () => api(`actions/workflows/app-trial.yml/runs?event=workflow_dispatch&head_sha=${head}`).workflow_runs
  const known = new Set(list().map(item => item.id))
  run('gh', 'api', '-X', 'POST', `repos/${repository}/actions/workflows/app-trial.yml/dispatches`, '-f', `ref=${branch}`,
    ...inputs.flatMap(text => ['-f', text.replace(/^(\w+)=/, 'inputs[$1]=')]))
  for (let tries = 0; !id && tries < 12; tries += 1) {
    await pause()
    id = list().find(item => !known.has(item.id))?.id
  }
  if (!id) stop('GitHub started no run.')
}

const deadline = Date.now() + waitSeconds * 1000
let state = api(`actions/runs/${id}`)
if (!state.path.startsWith('.github/workflows/app-trial.yml')) stop(`Run ${id} is not a trial.`)
while (state.status !== 'completed') {
  if (Date.now() >= deadline) stop(`Not finished after ${waitSeconds} s. Read it later: node scripts/trial.mjs ${id}`)
  await pause()
  state = api(`actions/runs/${id}`)
}
console.log(`${state.html_url} (${state.conclusion}, script of ${state.head_sha.slice(0, 7)})`)

const job = api(`actions/runs/${id}/jobs`).jobs[0]
const log = run('gh', 'api', `repos/${repository}/actions/jobs/${job.id}/logs`).split('\n')
  .map(line => line.replace(/^\uFEFF?\d{4}-\d\d-\d\dT[\d:.]+Z /, '').replace(/\r$/, ''))

const other = log.find(line => /^app of [0-9a-f]{40}$/.test(line))
if (other) console.log(other)

const images = {}
for (const line of log) {
  const [, name, data] = line.match(/^IMAGE ([\w-]+) (\S+)$/) ?? []
  if (name) images[name] = (images[name] ?? '') + data
}
rmSync(folder, { recursive: true, force: true })
mkdirSync(folder, { recursive: true })
for (const [name, data] of Object.entries(images)) writeFileSync(`${folder}/${name}.jpg`, Buffer.from(data, 'base64'))

const checks = log.filter(line => /^CHECK /.test(line))
console.log((checks.length ? checks : log.filter(line => !line.startsWith('IMAGE ')).slice(-40)).join('\n'))
console.log(`${Object.keys(images).length} images in ${folder}`)
if (state.conclusion !== 'success' || !checks.length) process.exit(1)
