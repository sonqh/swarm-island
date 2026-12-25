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
const dryArchive = `SwarmIsland-${version}-dry-run.zip`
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
    eval "\${FAKE_DURING_BUILD:-}" >/dev/null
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
    if matches "\${FAKE_SIGN_FAILS:-}" && [ "$signer" != - ]; then
      echo "Developer ID Application: Test Person (TEAM123456): no identity found" >&2; exit 1
    fi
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
  [[ " $* " == *" --keepParent "* ]] || { echo "ditto: the folder is not in the archive" >&2; exit 1; }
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
  const fake = (name, body) => {
    writeFileSync(join(root, 'bin', name), `#!/bin/bash\necho "${name} $*" >> "$FAKE_LOG"\n${body}\n`)
    chmodSync(join(root, 'bin', name), 0o755)
  }
  for (const [name, body] of Object.entries(tools)) fake(name, body)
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
    repo, git, script, fake,
    release: (args = [version], env) => script('scripts/release.sh', args, env),
    calls: tool => (existsSync(log) ? readFileSync(log, 'utf8') : '').split('\n')
      .filter(line => line && (!tool || line.startsWith(`${tool} `))),
    archives: () => existsSync(join(repo, 'dist')) ? readdirSync(join(repo, 'dist')).filter(name => name.includes('.zip')).sort() : [],
    read: name => readFileSync(join(repo, 'dist', name), 'utf8'),
    write: (name, text) => {
      mkdirSync(join(repo, 'dist'), { recursive: true })
      writeFileSync(join(repo, 'dist', name), text)
    },
    // A fake mktemp, so that a test can see a folder that stays.
    watchFolders: () => {
      fake('mktemp', 'folder="$FAKE_STATE/work-$$"\nmkdir "$folder" && echo "$folder"')
      return () => readdirSync(join(root, 'state')).filter(name => name.startsWith('work-'))
    },
  }
}

const real = name => `PATH=\${PATH#*:} exec ${name} "$@"`

function stoppedBeforeTheBuild(repo, result, message) {
  assert.equal(result.status, 1, result.output)
  assert.match(result.output, message)
  assert.deepEqual(repo.calls('swift'), [])
  assert.deepEqual(repo.archives(), [])
}

// Covers: SCN-REL-003-2
// Covers: REQ-REL-003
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
// Covers: SCN-REL-003-2
test('a tag on an older commit stops the release before the build', t => {
  const repo = repository(t)
  repo.git('commit', '--quiet', '--allow-empty', '-m', 'second')
  stoppedBeforeTheBuild(repo, repo.release(), new RegExp(`tag v${version} is not on HEAD`))
})

// Covers: SCN-REL-003-2
test('a real run that stops at the start makes no release archive and keeps an earlier one', t => {
  const repo = repository(t)
  assert.equal(repo.release([version, '--dry-run']).status, 0)
  writeFileSync(join(repo.repo, 'New.swift'), '')
  assert.equal(repo.release().status, 1)
  assert.ok(!repo.archives().includes(archive), 'an archive has the name of the release')

  repo.write(archive, 'the released archive')
  assert.equal(repo.release().status, 1)
  assert.equal(repo.read(archive), 'the released archive')
})

// Covers: SCN-REL-003-2
test('a change during the tests or the build stops the release before the signature', t => {
  const commit = 'git -c user.name=t -c user.email=t@example.com commit -q --allow-empty -m second'
  for (const [FAKE_DURING_BUILD, message] of [
    ['echo >> Support/Info.plist', /error: the working tree has a change/],
    ['touch New.swift', /error: the working tree has a change/],
    [`git tag -d v${version}`, new RegExp(`error: the tag v${version} is not on HEAD`)],
    // The tag moves with the new commit, but the tests ran on the old one.
    [`${commit} && git tag -f v${version}`, /error: HEAD moved/],
  ]) {
    const repo = repository(t)
    const result = repo.release([version], { FAKE_DURING_BUILD })
    assert.equal(result.status, 1, `${FAKE_DURING_BUILD}\n${result.output}`)
    assert.match(result.output, message)
    assert.ok(!repo.calls('codesign').some(line => line.includes(identity)))
    assert.deepEqual(repo.calls('xcrun'), [])
    assert.deepEqual(repo.archives(), [])
  }
})

// Covers: SCN-REL-003-2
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

test('a failed signature names the file and prints no text of codesign', t => {
  // codesign can print the full certificate name, also if SIGN_IDENTITY is a hash or a part of it.
  for (const [FAKE_SIGN_FAILS, SIGN_IDENTITY, file] of [
    ['Helpers/helper', 'A1B2C3D4E5F6', 'dist/SwarmIsland.app/Contents/Helpers/helper'],
    ['.app', 'Test Person', 'dist/SwarmIsland.app'],
    ['.app', identity, 'dist/SwarmIsland.app'],
  ]) {
    const repo = repository(t)
    const result = repo.release([version], { FAKE_SIGN_FAILS, SIGN_IDENTITY, FAKE_NESTED: 'Helpers/helper' })
    assert.equal(result.status, 1, result.output)
    assert.doesNotMatch(result.output, /Test Person|TEAM123456|A1B2C3|no identity found/)
    assert.match(result.output, new RegExp(`error: codesign could not sign ${file.replaceAll('.', '\\.')}\\. `))
    assert.deepEqual(repo.archives(), [])
  }
})

test('inside a nested app, the frameworks and helpers are signed before its main binary', t => {
  const repo = repository(t)
  const nested = 'Helpers/Nested.app/Contents'
  const inner = [`${nested}/Frameworks/inner.dylib`, `${nested}/Helpers/inner`]
  const main = `${nested}/MacOS/Nested`
  const result = repo.release([version], { FAKE_NESTED: [main, ...inner].join(' ') })
  assert.equal(result.status, 0, result.output)
  const signed = repo.calls('codesign').filter(line => line.includes(identity)).map(line => line.split('dist/').at(-1))
  assert.equal(signed.length, 4, signed.join('\n'))
  for (const part of inner) {
    assert.ok(signed.indexOf(`SwarmIsland.app/Contents/${part}`) < signed.indexOf(`SwarmIsland.app/Contents/${main}`), signed.join('\n'))
  }
  assert.equal(signed.at(-1), 'SwarmIsland.app')
})

test('a failed move at the end leaves no file of the release', t => {
  for (const suffix of ['.zip.sha256', '.zip']) {
    const repo = repository(t)
    repo.fake('mv', `[[ "\${@: -1}" == *${suffix} ]] && exit 1\n${real('mv')}`)
    const result = repo.release()
    assert.notEqual(result.status, 0, result.output)
    assert.deepEqual(repo.archives(), [], suffix)
  }
})

test('a failed SHA-256 stops with an error', t => {
  const repo = repository(t)
  repo.fake('shasum', 'exit 1')
  const result = repo.release()
  assert.equal(result.status, 1, result.output)
  assert.match(result.output, /error: .*SHA-256/)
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
  // The folder for temporary files can have a space in its name.
  assert.match(repo.calls('xcrun')[0], /^xcrun notarytool submit .+\/upload\.zip --keychain-profile swarm-island --wait$/)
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
  assert.deepEqual(repo.archives(), [dryArchive, `${dryArchive}.sha256`])
  assert.match(result.output, /Dry run.*Do not publish/)
  assert.doesNotMatch(result.output, /gh release create/)
  assert.ok(repo.calls('swift').every(line => line.startsWith('swift build ')))
  assert.deepEqual([...repo.calls('xcrun'), ...repo.calls('spctl'), ...repo.calls('gh')], [])

  const signs = repo.calls('codesign').filter(line => line.includes(' --sign '))
  assert.ok(signs.every(line => line.includes(' --sign - ') && !line.includes('--timestamp')))
  // app.sh signs the app once, then release.sh signs the helper and the app again.
  assert.deepEqual(signs.map(line => line.split('dist/').at(-1)),
    ['SwarmIsland.app', 'SwarmIsland.app/Contents/Helpers/helper', 'SwarmIsland.app'])
})

test('a dry run leaves the archive of a release as it was', t => {
  const repo = repository(t)
  repo.write(archive, 'the released archive')
  repo.write(`${archive}.sha256`, 'its sum')
  // The second dry run fails after it has removed its own earlier files.
  for (const [env, status] of [[{}, 0], [{ FAKE_UNSIGNED: 'MacOS/SwarmIsland' }, 1]]) {
    const result = repo.release([version, '--dry-run'], env)
    assert.equal(result.status, status, result.output)
    assert.deepEqual([repo.read(archive), repo.read(`${archive}.sha256`)], ['the released archive', 'its sum'])
  }
  assert.deepEqual(repo.archives(), [archive, `${archive}.sha256`])
})

test('a dry run adds a timestamp for a real identity', t => {
  const repo = repository(t)
  assert.equal(repo.release([version, '--dry-run']).status, 0)
  const signs = repo.calls('codesign').filter(line => line.includes(identity))
  assert.equal(signs.length, 1)
  assert.match(signs[0], /--options runtime .*--timestamp /)
})

// Covers: SCN-REL-003-1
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
  assert.match(result.output, new RegExp(`${dryArchive}: OK`))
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

test('the check stops with an error at a wrong SHA-256', t => {
  const repo = repository(t, { tag: null })
  repo.fake('shasum', `[[ " $* " == *" -c "* ]] && exit 1\n${real('shasum')}`)
  const before = state(repo)
  const result = check(repo)
  assert.equal(result.status, 1, result.output)
  assert.match(result.output, /error: .*SHA-256/)
  assert.deepEqual(state(repo), before)
})

test('a step of the restore that fails does not stop the next one', t => {
  for (const [tool, body, message, left] of [
    ['git', `[[ "$*" == "update-ref -d "* ]] && exit 1\n${real('git')}`, /error: .*tag v/, []],
    // Only when the files exist, so that the removal at the start of the release script passes.
    ['rm', `[[ "$*" == *-dry-run.zip* && -f "$2" ]] && exit 1\n${real('rm')}`, /error: .*dry run/, [dryArchive, `${dryArchive}.sha256`]],
  ]) {
    const repo = repository(t, { tag: null })
    const folders = repo.watchFolders()
    repo.fake(tool, body)
    const result = check(repo)
    assert.equal(result.status, 1, result.output)
    assert.match(result.output, message)
    assert.equal(repo.git('tag'), tool === 'git' ? `v${version}` : '')
    assert.deepEqual(repo.archives(), left)
    assert.deepEqual(folders(), [])
  }
})
