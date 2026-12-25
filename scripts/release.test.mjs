// Tests scripts/release.sh without a Mac. A temporary Git repository holds copies of the real scripts,
// and fake Apple tools come first in PATH (009/D4). Nothing here signs, uploads or publishes.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('../', import.meta.url))
const files = [
  '.gitignore', 'Support/Info.plist', 'Support/SwarmIsland.entitlements',
  'scripts/app.sh', 'scripts/test.sh', 'scripts/release.sh', 'scripts/checks/release.sh',
]
const version = readFileSync(join(source, 'Support/Info.plist'), 'utf8')
  .match(/<key>CFBundleShortVersionString<\/key>\s*<string>([^<]+)</)[1]
const archive = `SwarmIsland-${version}.zip`
const identity = 'Developer ID Application: Test Person (TEAM123456)'
const macho = String.raw`\317\372\355\376`

// Each fake writes its call to $FAKE_LOG. The variables FAKE_* choose how it fails.
const tools = {
  swift: `
case "$*" in
  *--show-bin-path*)
    for part in \${FAKE_NESTED:-}; do
      mkdir -p "dist/SwarmIsland.app/Contents/$(dirname "$part")"
      printf '${macho}' > "dist/SwarmIsland.app/Contents/$part"
    done
    mkdir -p .build/fake
    printf '${macho}' > .build/fake/SwarmIslandApp
    echo "$PWD/.build/fake" ;;
  test*) echo "Test run with 3 tests passed"; exit "\${FAKE_TEST_EXIT:-0}" ;;
esac`,
  codesign: `
target=\${@: -1}
matches() { [ -n "$1" ] && [[ "$target" == *"$1" ]]; }
case " $* " in
  *" --sign "*)
    previous= signer=
    for argument in "$@"; do
      [ "$previous" = --sign ] && signer=$argument
      previous=$argument
    done
    if [ -n "\${FAKE_SIGN_FAILS:-}" ] && [ "$signer" != - ]; then echo "$signer: no identity found" >&2; exit 1; fi
    if [[ "$target" == *.app ]]; then
      echo "$signer" > "$FAKE_STATE/signer"
      rm -f "$FAKE_STATE/runtime" "$FAKE_STATE/entitlements"
      [[ " $* " == *" --options runtime "* && -z "\${FAKE_NO_RUNTIME:-}" ]] && touch "$FAKE_STATE/runtime"
      [[ " $* " == *" --entitlements "* && -z "\${FAKE_NO_ENTITLEMENTS:-}" ]] && cp Support/SwarmIsland.entitlements "$FAKE_STATE/entitlements"
    fi ;;
  *" --verify "*)
    if matches "\${FAKE_UNSIGNED:-}"; then echo "$target: code object is not signed at all" >&2; exit 1; fi ;;
  *" --entitlements - "*) cat "$FAKE_STATE/entitlements" 2>/dev/null ;;
  *)
    echo "Executable=$target" >&2
    if [ -f "$FAKE_STATE/runtime" ]; then echo "CodeDirectory v=20500 flags=0x10000(runtime)" >&2; else echo "CodeDirectory v=20500 flags=0x0(none)" >&2; fi
    if matches "\${FAKE_OTHER_SIGNER:-}"; then echo "Authority=Apple Development: Test Person (TEAM123456)" >&2
    elif [ "$(cat "$FAKE_STATE/signer")" = - ]; then echo "Signature=adhoc" >&2
    else echo "Authority=$(cat "$FAKE_STATE/signer")" >&2; fi ;;
esac
exit 0`,
  // A tar file stands in for the zip file of ditto.
  ditto: `
if [ "$1" = -c ]; then
  folder=\${@: -2:1}
  tar -cf "\${@: -1}" -C "$(dirname "$folder")" "$(basename "$folder")"
else
  mkdir -p "\${@: -1}"
  tar -xf "\${@: -2:1}" -C "\${@: -1}"
fi`,
  xcrun: `
case "$1 $2" in
  "notarytool submit")
    printf '  id: abc-123\\nCurrent status: In Progress...\\nProcessing complete\\n  id: abc-123\\n  status: %s\\n' "\${FAKE_NOTARY:-Accepted}"
    exit "\${FAKE_NOTARY_EXIT:-0}" ;;
  "notarytool log") echo "The signature of the binary is invalid." ;;
  "stapler staple") exit "\${FAKE_STAPLE_EXIT:-0}" ;;
esac`,
  spctl: `
printf '%s: accepted\\nsource=Notarized Developer ID\\norigin=%s\\n' "\${@: -1}" "$(cat "$FAKE_STATE/signer")" >&2
exit "\${FAKE_SPCTL_EXIT:-0}"`,
  gh: '',
}

function repository(t, { tag = `v${version}` } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'swarm-island-release-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const repo = join(root, 'repo')
  const log = join(root, 'log')
  for (const folder of ['bin', 'state', 'repo']) mkdirSync(join(root, folder))
  for (const file of files) {
    if (!existsSync(join(source, file))) continue
    mkdirSync(dirname(join(repo, file)), { recursive: true })
    copyFileSync(join(source, file), join(repo, file))
  }
  for (const [name, body] of Object.entries(tools)) {
    writeFileSync(join(root, 'bin', name), `#!/bin/bash\necho "${name} $*" >> "$FAKE_LOG"\n${body}\n`)
    chmodSync(join(root, 'bin', name), 0o755)
  }
  const base = {
    ...process.env, PATH: join(root, 'bin') + delimiter + process.env.PATH,
    FAKE_LOG: log, FAKE_STATE: join(root, 'state'),
    GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1',
  }
  delete base.SIGN_IDENTITY
  const git = (...args) => {
    const result = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: repo, env: base, encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
    return result.stdout.trim()
  }
  git('init', '--quiet')
  git('add', '-A')
  git('commit', '--quiet', '-m', 'first')
  if (tag) git('tag', tag)

  // `env` adds variables. SIGN_IDENTITY is set unless the test gives another value or `undefined`.
  const script = (name, args, env = {}) => {
    const all = { ...base, SIGN_IDENTITY: identity, ...env }
    for (const key of Object.keys(all)) if (all[key] === undefined) delete all[key]
    const result = spawnSync('bash', [join(repo, name), ...args], { cwd: tmpdir(), env: all, encoding: 'utf8' })
    return { status: result.status, output: result.stdout + result.stderr }
  }
  return {
    repo, git, script,
    release: (args = [version], env) => script('scripts/release.sh', args, env),
    calls: tool => (existsSync(log) ? readFileSync(log, 'utf8') : '').split('\n')
      .filter(line => line && (!tool || line.startsWith(`${tool} `))),
    archives: () => existsSync(join(repo, 'dist')) ? readdirSync(join(repo, 'dist')).filter(name => name.includes('.zip')).sort() : [],
  }
}

function stoppedBeforeTheBuild(repo, result, message) {
  assert.equal(result.status, 1, result.output)
  assert.match(result.output, message)
  assert.deepEqual(repo.calls('swift'), [])
  assert.deepEqual(repo.archives(), [])
}

// Covers: SCN-REL-003-2
test('a changed file stops the release before the build', t => {
  const repo = repository(t)
  writeFileSync(join(repo.repo, 'Support/Info.plist'), '\n', { flag: 'a' })
  stoppedBeforeTheBuild(repo, repo.release(), /working tree has a change/)
})

// Covers: SCN-REL-003-2
test('a new file stops the release, also if Git is set to hide it', t => {
  const repo = repository(t)
  repo.git('config', 'status.showUntrackedFiles', 'no')
  writeFileSync(join(repo.repo, 'New.swift'), '')
  stoppedBeforeTheBuild(repo, repo.release(), /working tree has a change/)
})

// Covers: SCN-REL-003-2
test('a missing tag stops the release before the build', t => {
  const repo = repository(t, { tag: null })
  stoppedBeforeTheBuild(repo, repo.release(), new RegExp(`tag v${version} is not on HEAD`))
})

// Covers: SCN-REL-003-2
test('a tag on an older commit stops the release before the build', t => {
  const repo = repository(t)
  repo.git('commit', '--quiet', '--allow-empty', '-m', 'second')
  stoppedBeforeTheBuild(repo, repo.release(), new RegExp(`tag v${version} is not on HEAD`))
})

// Covers: SCN-REL-003-2
test('a version that the plist does not have stops the release before the build', t => {
  const repo = repository(t, { tag: 'v9.9.9' })
  stoppedBeforeTheBuild(repo, repo.release(['9.9.9']), new RegExp(`Info.plist has version ${version}`))
})

test('a release needs a real identity', t => {
  const repo = repository(t)
  for (const SIGN_IDENTITY of [undefined, '', '-']) {
    stoppedBeforeTheBuild(repo, repo.release([version], { SIGN_IDENTITY }), /SIGN_IDENTITY/)
  }
})

test('a call without one version is a usage error', t => {
  const repo = repository(t)
  for (const args of [[], [version, '0.2.0'], ['--unknown', version]]) {
    const result = repo.release(args)
    assert.equal(result.status, 2, result.output)
    assert.match(result.output, /usage: /)
  }
  assert.deepEqual(repo.calls(), [])
})

test('a failed test stops the release before the build of the app', t => {
  const repo = repository(t)
  const result = repo.release([version], { FAKE_TEST_EXIT: '1' })
  assert.notEqual(result.status, 0, result.output)
  assert.deepEqual(repo.calls('swift'), ['swift test'])
  assert.deepEqual(repo.archives(), [])
})

// Covers: SCN-REL-003-1
test('one nested binary without a valid signature stops the release and is named', t => {
  const repo = repository(t)
  const result = repo.release([version], { FAKE_NESTED: 'Helpers/helper', FAKE_UNSIGNED: 'Helpers/helper' })
  assert.equal(result.status, 1, result.output)
  assert.match(result.output, /error: .*dist\/SwarmIsland\.app\/Contents\/Helpers\/helper/)
  assert.deepEqual(repo.calls('xcrun'), [])
  assert.deepEqual(repo.archives(), [])
})

// Covers: SCN-REL-003-1
test('one nested binary of another signer stops the release and is named', t => {
  const repo = repository(t)
  const result = repo.release([version], { FAKE_NESTED: 'Helpers/helper', FAKE_OTHER_SIGNER: 'Helpers/helper' })
  assert.equal(result.status, 1, result.output)
  assert.match(result.output, /error: .*Helpers\/helper.*Developer ID Application/)
  assert.doesNotMatch(result.output, /Test Person/)
  assert.deepEqual(repo.calls('xcrun'), [])
  assert.deepEqual(repo.archives(), [])
})

test('a rejection by Apple prints the log and leaves no archive', t => {
  // `notarytool submit --wait` can end with 0 after a rejection, so the exit code is not enough.
  for (const FAKE_NOTARY_EXIT of ['0', '1']) {
    const repo = repository(t)
    const result = repo.release([version], { FAKE_NOTARY: 'Invalid', FAKE_NOTARY_EXIT })
    assert.equal(result.status, 1, result.output)
    assert.match(result.output, /status: Invalid/)
    assert.match(result.output, /The signature of the binary is invalid\./)
    assert.ok(repo.calls('xcrun').includes('xcrun notarytool log abc-123 --keychain-profile swarm-island'))
    assert.ok(!repo.calls('xcrun').some(line => line.startsWith('xcrun stapler')))
    assert.deepEqual(repo.archives(), [])
  }
})

test('an upload that fails without an answer leaves no archive', t => {
  const repo = repository(t)
  const result = repo.release([version], { FAKE_NOTARY: '', FAKE_NOTARY_EXIT: '69' })
  assert.equal(result.status, 1, result.output)
  assert.deepEqual(repo.archives(), [])
})

test('a failure after the upload leaves no archive, also none of an earlier run', t => {
  for (const env of [{ FAKE_STAPLE_EXIT: '65' }, { FAKE_SPCTL_EXIT: '3' }]) {
    const repo = repository(t)
    assert.equal(repo.release().status, 0)
    const result = repo.release([version], env)
    assert.notEqual(result.status, 0, result.output)
    assert.deepEqual(repo.archives(), [])
  }
})

test('a failed signature does not print the identity', t => {
  const repo = repository(t)
  const result = repo.release([version], { FAKE_SIGN_FAILS: '1' })
  assert.equal(result.status, 1, result.output)
  assert.match(result.output, /no identity found/)
  assert.doesNotMatch(result.output, /Test Person|TEAM123456/)
  assert.deepEqual(repo.archives(), [])
})

test('a release signs from inside to outside, gets the ticket and packs the archive', t => {
  const repo = repository(t)
  const result = repo.release([version], { FAKE_NESTED: 'Helpers/helper Frameworks/deep/er/lib.dylib' })
  assert.equal(result.status, 0, result.output)
  assert.doesNotMatch(result.output, /Test Person|TEAM123456/)
  assert.deepEqual(repo.archives(), [archive, `${archive}.sha256`])

  const sum = spawnSync('shasum', ['-a', '256', '-c', `${archive}.sha256`], { cwd: join(repo.repo, 'dist'), encoding: 'utf8' })
  assert.equal(sum.status, 0, sum.stdout + sum.stderr)
  assert.match(result.output, new RegExp(`gh release create v${version} dist/${archive} dist/${archive}\\.sha256`))
  assert.deepEqual(repo.calls('gh'), [])

  // app.sh signs ad hoc, and release.sh signs again with the identity.
  const signs = repo.calls('codesign').filter(line => line.includes(' --sign ') && line.includes(identity))
  assert.deepEqual(signs.map(line => line.split('dist/').at(-1)), [
    'SwarmIsland.app/Contents/Frameworks/deep/er/lib.dylib', 'SwarmIsland.app/Contents/Helpers/helper', 'SwarmIsland.app',
  ])
  for (const line of signs) assert.match(line, /--options runtime .*--timestamp /)
  assert.deepEqual(signs.map(line => line.includes('--entitlements Support/SwarmIsland.entitlements')), [false, false, true])
  assert.ok(!repo.calls('codesign').some(line => line.includes('--deep') || line.includes('disable-library-validation')))

  const verified = repo.calls('codesign').filter(line => line.startsWith('codesign --verify --strict ')).map(line => line.split('dist/').at(-1))
  for (const part of ['MacOS/SwarmIsland', 'Helpers/helper', 'Frameworks/deep/er/lib.dylib']) {
    assert.ok(verified.includes(`SwarmIsland.app/Contents/${part}`), `${part} was not verified`)
  }
  assert.ok(!verified.some(part => part.endsWith('Info.plist')))

  const order = repo.calls().map(line => line.match(/^(swift test|swift build|xcrun notarytool submit|xcrun stapler|spctl|ditto)/)?.[1]).filter(Boolean)
  assert.deepEqual(order.filter((step, index) => step !== order[index - 1]),
    ['swift test', 'swift build', 'ditto', 'xcrun notarytool submit', 'xcrun stapler', 'spctl', 'ditto'])
  assert.match(repo.calls('xcrun')[0], /^xcrun notarytool submit \S+ --keychain-profile swarm-island --wait$/)
  assert.ok(repo.calls('spctl')[0].startsWith('spctl --assess --type execute -vv '))
})

// Covers: SCN-REL-003-2
test('a dry run also stops before the build at a wrong start', t => {
  for (const [options, args, prepare] of [
    [{}, [version], repo => writeFileSync(join(repo.repo, 'New.swift'), '')],
    [{ tag: null }, [version], () => {}],
    [{ tag: 'v9.9.9' }, ['9.9.9'], () => {}],
  ]) {
    const repo = repository(t, options)
    prepare(repo)
    stoppedBeforeTheBuild(repo, repo.release([...args, '--dry-run']), /error: /)
  }
})

test('a dry run needs no identity, runs no test and asks Apple nothing', t => {
  const repo = repository(t)
  const result = repo.release([version, '--dry-run'], { SIGN_IDENTITY: undefined, FAKE_NESTED: 'Helpers/helper' })
  assert.equal(result.status, 0, result.output)
  assert.deepEqual(repo.archives(), [archive, `${archive}.sha256`])
  assert.match(result.output, /Dry run.*Do not publish/)
  assert.ok(repo.calls('swift').every(line => line.startsWith('swift build ')))
  assert.deepEqual([...repo.calls('xcrun'), ...repo.calls('spctl'), ...repo.calls('gh')], [])

  const signs = repo.calls('codesign').filter(line => line.includes(' --sign '))
  assert.ok(signs.every(line => line.includes(' --sign - ') && !line.includes('--timestamp')))
  // app.sh signs the app once, then release.sh signs the helper and the app again.
  assert.deepEqual(signs.map(line => line.split('dist/').at(-1)),
    ['SwarmIsland.app', 'SwarmIsland.app/Contents/Helpers/helper', 'SwarmIsland.app'])
})

test('a dry run adds a timestamp for a real identity', t => {
  const repo = repository(t)
  assert.equal(repo.release([version, '--dry-run']).status, 0)
  const signs = repo.calls('codesign').filter(line => line.includes(identity))
  assert.equal(signs.length, 1)
  assert.match(signs[0], /--options runtime .*--timestamp /)
})

// Covers: SCN-REL-003-1
test('a dry run also stops at a nested binary without a valid signature', t => {
  const repo = repository(t)
  const env = { SIGN_IDENTITY: undefined, FAKE_NESTED: 'Helpers/helper', FAKE_UNSIGNED: 'Helpers/helper' }
  const result = repo.release([version, '--dry-run'], env)
  assert.equal(result.status, 1, result.output)
  assert.match(result.output, /error: .*Helpers\/helper/)
  assert.deepEqual(repo.archives(), [])
})

// The tags and the files that Git sees or that dist/ had. A check must leave them as they were.
function state(repo) {
  return {
    tags: repo.git('for-each-ref', '--format=%(objectname) %(refname)', 'refs/tags'),
    changes: repo.git('status', '--porcelain', '--untracked-files=all'),
    archives: repo.archives().map(name => [name, readFileSync(join(repo.repo, 'dist', name), 'utf8')]),
  }
}

const check = (repo, env = {}) => repo.script('scripts/checks/release.sh', [], { SIGN_IDENTITY: undefined, ...env })

test('the check of the hosted Mac passes without a tag and leaves none', t => {
  const repo = repository(t, { tag: null })
  const before = state(repo)
  const result = check(repo)
  assert.equal(result.status, 0, result.output)
  assert.match(result.output, new RegExp(`${archive}: OK`))
  assert.deepEqual(state(repo), before)
})

test('the check leaves a tag and an archive of an earlier release as they were', t => {
  const repo = repository(t, { tag: null })
  repo.git('tag', '-a', '-m', 'released', `v${version}`)
  repo.git('commit', '--quiet', '--allow-empty', '-m', 'second')
  mkdirSync(join(repo.repo, 'dist'))
  writeFileSync(join(repo.repo, 'dist', archive), 'the released archive')
  const before = state(repo)
  // The check reads no secret, also if the shell of the owner has the identity.
  const result = check(repo, { SIGN_IDENTITY: identity })
  assert.equal(result.status, 0, result.output)
  assert.ok(!repo.calls('codesign').some(line => line.includes(identity)))
  assert.deepEqual(state(repo), before)
})

test('the check never pushes', t => {
  const repo = repository(t, { tag: null })
  const remote = join(repo.repo, '../remote')
  repo.git('init', '--quiet', '--bare', remote)
  repo.git('remote', 'add', 'origin', remote)
  repo.git('config', 'push.followTags', 'true')
  assert.equal(check(repo).status, 0)
  assert.equal(repo.git('ls-remote', 'origin'), '')
})

test('a failed check also leaves the tags and the files as they were', t => {
  for (const env of [
    { FAKE_UNSIGNED: 'MacOS/SwarmIsland' },        // the release script stops
    { FAKE_UNSIGNED: 'unpacked/SwarmIsland.app' }, // the app in the archive has no valid signature
    { FAKE_NO_RUNTIME: '1' },
    { FAKE_NO_ENTITLEMENTS: '1' },
  ]) {
    const repo = repository(t, { tag: null })
    const before = state(repo)
    const result = check(repo, env)
    assert.notEqual(result.status, 0, `${JSON.stringify(env)}\n${result.output}`)
    assert.match(result.output, /error: /)
    assert.deepEqual(state(repo), before)
  }
})
