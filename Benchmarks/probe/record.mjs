// The pure part of the probe: what one hook event and one process chain may leave in the record.
// Implements: REQ-INT-001

// Below the top level only these paths keep their name. A nested key can itself be private:
// `AskUserQuestion` uses the text of each question as a key of `answers`.
const nestedKeys = new Set([
  'effort.level',
  'context_window.context_window_size',
  'error.message', 'error.type',
  ...['command', 'cmd', 'description', 'justification', 'workdir', 'timeout', 'run_in_background',
    'file_path', 'content', 'old_string', 'new_string', 'pattern', 'path', 'url', 'prompt',
    'plan', 'planFilePath', 'allowedPrompts', 'allowedPrompts[].tool', 'allowedPrompts[].prompt',
    'questions', 'questions[].question', 'questions[].header', 'questions[].multiSelect', 'questions[].options',
    'questions[].options[].label', 'questions[].options[].description', 'questions[].options[].preview',
    'answers', 'annotations'].map(key => `tool_input.${key}`),
  ...['stdout', 'stderr', 'interrupted', 'isImage', 'output', 'exit_code', 'filePath', 'content', 'success',
    'questions', 'answers', 'plan'].map(key => `tool_response.${key}`),
  ...['type', 'behavior', 'mode', 'destination', 'directories', 'rules', 'rules[].toolName', 'rules[].ruleContent']
    .map(key => `permission_suggestions[].${key}`),
])
const maxKeys = 200
const maxParents = 10

const typeOf = value => (value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value)

// A size in bytes exists only for text and containers. The size of `true` or of a number would give its value away.
function describe(key, value) {
  const type = typeOf(value)
  if (type === 'string') return { key, type, bytes: Buffer.byteLength(value) }
  if (type === 'object' || type === 'array') return { key, type, bytes: Buffer.byteLength(JSON.stringify(value)) }
  return { key, type }
}

export function keysOf(input) {
  const rows = []
  const add = (key, value) => {
    if (rows.length > maxKeys) return
    if (rows.length === maxKeys) {
      rows.push({ key: '(more)' })
      return
    }
    rows.push(describe(key, value))
    if (key.endsWith('(other)')) return
    if (Array.isArray(value)) value.forEach(item => add(`${key}[]`, item))
    else if (typeOf(value) === 'object') {
      for (const [name, item] of Object.entries(value)) {
        const path = `${key}.${name}`
        add(nestedKeys.has(path) ? path : `${key}.(other)`, item)
      }
    }
  }
  // The provider chooses the names at the top, so a new one is a finding of the trial.
  for (const [name, value] of Object.entries(input)) add(/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(name) ? name : '(other)', value)
  return rows
}

const withoutHome = (path, home) => (home && path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path)

// Reads `ps -o pid=,ppid=,pgid=,tpgid=,tty=,ucomm=`. Never ask ps for `comm` or `args`: they can contain a prompt.
export function parseProcesses(text) {
  const processes = new Map()
  for (const line of text.split('\n')) {
    const match = line.match(/^\s*(\d+)\s+(\d+)\s+(-?\d+)\s+(-?\d+)\s+(\S+)\s+(.*?)\s*$/)
    if (!match) continue
    const [pid, parent, group, foreground] = match.slice(1, 5).map(Number)
    const tty = match[5].startsWith('?') || match[5] === '-' ? null : `/dev/${match[5]}`
    processes.set(pid, { pid, parent, name: match[6], tty, group, foreground })
  }
  return processes
}

export function chainOf(processes, pid) {
  const chain = []
  const seen = new Set()
  for (let next = processes.get(pid); next && !seen.has(next.pid) && chain.length <= maxParents; next = processes.get(next.parent)) {
    seen.add(next.pid)
    chain.push(next)
  }
  return chain
}

// Reads the output of `codesign -dv +<pid>`.
export function parseSignature(text, home) {
  const field = name => text.match(new RegExp(`^${name}=(.+)$`, 'm'))?.[1] ?? null
  const path = field('Executable')
  const identifier = field('Identifier')
  const team = field('TeamIdentifier')
  let signature = 'unknown'
  if (/code object is not signed at all/.test(text)) signature = 'unsigned'
  else if (field('Signature') === 'adhoc') signature = 'adhoc'
  else if (identifier) signature = 'signed'
  return { path: path && withoutHome(path, home), signature, identifier, team: team === 'not set' ? null : team }
}

// Reads the output of `lsof -a -d txt -Fn -p <pids>`. The first file of each process is its executable.
export function parseExecutables(text, home) {
  const paths = new Map()
  let pid = null
  for (const line of text.split('\n')) {
    if (line.startsWith('p')) pid = Number(line.slice(1))
    else if (line.startsWith('n/') && pid !== null && !paths.has(pid)) paths.set(pid, withoutHome(line.slice(1), home))
  }
  return paths
}
