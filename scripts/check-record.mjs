// Checks a verification record that a person or an agent wrote after a check on a Mac.
// Usage: node scripts/check-record.mjs [--allow-gaps] <record.md> <key> [<key> ...]
// Each key needs exactly one table row: the first cell is the key, the last cell is `Pass`.
// With --allow-gaps, `Not supported` also counts if the cell before it gives a reason.
// Exit 0 when every key passes, 1 when a row is missing or not passed, 2 on a usage error.
import { existsSync, readFileSync } from 'node:fs'

const args = process.argv.slice(2)
const allowGaps = args[0] === '--allow-gaps'
if (allowGaps) args.shift()
const [file, ...keys] = args
if (!file || keys.length === 0 || keys.some(key => !/^[a-z0-9-]+$/.test(key))) {
  console.error('usage: node scripts/check-record.mjs [--allow-gaps] <record.md> <key> [<key> ...]')
  process.exit(2)
}
if (!existsSync(file)) {
  console.error(`missing record: ${file}. Copy docs/verification/template.md and run the check first.`)
  process.exit(1)
}

const lines = readFileSync(file, 'utf8').split('\n')
const problems = []
for (const field of ['Commit', 'macOS', 'Date']) {
  const line = lines.find(text => text.startsWith(`- ${field}:`))
  const value = line?.slice(field.length + 3).trim()
  if (!value || /^pending$/i.test(value)) problems.push(`${field}: write "- ${field}: <value>"`)
}

const cellsOf = line => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(cell => cell.trim())
const rows = lines.filter(line => line.trimStart().startsWith('|')).map(cellsOf)
for (const key of keys) {
  const found = rows.filter(cells => cells[0].replaceAll('`', '') === key)
  if (found.length !== 1) {
    problems.push(`${key}: ${found.length === 0 ? 'no row' : `${found.length} rows, expected one`}`)
    continue
  }
  const cells = found[0]
  const result = cells.at(-1)
  const reason = cells.length > 2 ? cells.at(-2) : ''
  if (cells.length < 4) problems.push(`${key}: a row needs key, steps, observation and result`)
  else if (!reason) problems.push(`${key}: the observation is empty`)
  // An agent once wrote the expected result as something that the owner had reported.
  else if (result === 'Pass' && /\bowner\b/i.test(cells.slice(1, -1).join(' ')) && !/["“][^"”]+["”]/.test(reason)) {
    problems.push(`${key}: quote the words of the owner in the observation, and add nothing that the owner did not say`)
  }
  else if (result !== 'Pass' && !(allowGaps && result === 'Not supported')) problems.push(`${key}: ${result || 'no result'}`)
}

for (const problem of problems) console.error(problem)
console.log(problems.length ? `${problems.length} problems in ${file}` : `${keys.length} checks passed in ${file}`)
process.exit(problems.length ? 1 : 0)
