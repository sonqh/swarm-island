import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const directory = '.ctx/local/feedback'
const folder = join(root, directory)

function list() {
  try {
    const names = readdirSync(folder).filter(name => name.endsWith('.md')).sort()
    for (const name of names) console.log(join(directory, name))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

function create(target, kind, slug) {
  const name = target + '-' + slug + '.md'
  const path = join(directory, name)
  const template = readFileSync(join(root, 'docs/feedback-template.md'), 'utf8')
  const draft = template
    .replace('TITLE', slug.replaceAll('-', ' '))
    .replace('REPOSITORY', 'sonqh/' + target)
    .replace('KIND', kind)
    .replace('DATE', new Date().toISOString().slice(0, 10))
    .replace('ENVIRONMENT', process.platform + '/' + process.arch + ', Node ' + process.version)

  mkdirSync(folder, { recursive: true, mode: 0o700 })
  try {
    writeFileSync(join(root, path), draft, { flag: 'wx', mode: 0o600 })
    console.log(path)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    console.error('Draft exists. Review ' + path)
    process.exitCode = 1
  }
}

const [target, kind, slug, ...extra] = process.argv.slice(2)
if (target === 'list' && kind === undefined) {
  list()
} else if (
  ['swarm-island', 'spec-ctx'].includes(target) &&
  ['bug', 'improvement'].includes(kind) &&
  slug && slug.length <= 80 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && !extra.length
) {
  create(target, kind, slug)
} else {
  console.error('Usage: node scripts/feedback.mjs list | <swarm-island|spec-ctx> <bug|improvement> <short-slug>')
  process.exitCode = 2
}
