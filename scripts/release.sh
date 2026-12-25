#!/bin/bash
# Turns the tag v<version> on HEAD into dist/SwarmIsland-<version>.zip and its SHA-256, and stops at the first
# failed check. It publishes nothing. openspec/changes/009-release-script/design.md has the steps.
# Usage: SIGN_IDENTITY="<Developer ID Application identity>" bash scripts/release.sh <version>
#        bash scripts/release.sh <version> --dry-run    Without tests and Apple, also with an ad hoc signature
# The notarization needs the keychain profile `swarm-island` of `xcrun notarytool store-credentials`.
set -euo pipefail
cd "$(dirname "$0")/.."

usage() {
    echo "usage: release.sh <version> [--dry-run]" >&2
    exit 2
}
fail() {
    echo "error: $*" >&2
    exit 1
}

dry=
if [ $# -eq 2 ] && [ "$2" = --dry-run ]; then
    dry=yes
elif [ $# -ne 1 ]; then
    usage
fi
version=$1
case "$version" in "" | -*) usage ;; esac

# Only the calls of codesign below get the identity, and no output shows it.
identity=${SIGN_IDENTITY:-}
unset SIGN_IDENTITY

app=dist/SwarmIsland.app
archive=dist/SwarmIsland-$version.zip

changes=$(git status --porcelain --untracked-files=normal)
[ -z "$changes" ] || fail "the working tree has a change:
$changes"
tagged=$(git rev-parse -q --verify "refs/tags/v$version^{commit}" || true)
[ "$tagged" = "$(git rev-parse HEAD)" ] || fail "the tag v$version is not on HEAD"
plist=$(awk '/<key>CFBundleShortVersionString<\/key>/ { getline; gsub(/.*<string>|<\/string>.*/, ""); print; exit }' Support/Info.plist)
[ "$plist" = "$version" ] || fail "Support/Info.plist has version $plist, not $version"
if [ -z "$identity" ] || [ "$identity" = - ]; then
    [ -n "$dry" ] || fail "set SIGN_IDENTITY to your Developer ID Application identity"
    identity=-
fi

# From here on, a failure leaves no archive of this version, also none of an earlier run.
rm -f "$archive" "$archive.sha256"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# The hosted Mac runs the tests before its dry run.
[ -n "$dry" ] || bash scripts/test.sh
bash scripts/app.sh

# Each Mach-O file of the bundle, the deepest first. The first four bytes tell the format.
machos() {
    find "$app" -type f | awk -F/ '{ print NF "\t" $0 }' | sort -rn | cut -f2- | while IFS= read -r file; do
        case $(head -c 4 "$file" | od -An -tx1 | tr -d ' \n') in
            cffaedfe | cefaedfe | feedface | feedfacf | cafebabe | cafebabf) printf '%s\n' "$file" ;;
        esac
    done
}
parts=$(machos)
[ -n "$parts" ] || fail "$app has no Mach-O file"

# Signs one file or the app. An error of codesign can quote the identity.
sign() {
    local output timestamp=--timestamp
    # An ad hoc signature can have no timestamp.
    [ "$identity" != - ] || timestamp=
    if ! output=$(codesign --force --options runtime $timestamp --sign "$identity" "$@" 2>&1); then
        [ "$identity" = - ] || output=${output//"$identity"/<identity>}
        echo "$output" >&2
        fail "codesign could not sign ${!#}"
    fi
}
# From inside to outside. The signature of the app covers its main binary.
while IFS= read -r part; do
    [ "$part" = "$app/Contents/MacOS/SwarmIsland" ] || sign "$part"
done <<<"$parts"
sign --entitlements Support/SwarmIsland.entitlements "$app"

check() {
    codesign --verify --strict "$1" || fail "$1 has no valid signature"
    [ -z "$dry" ] || return 0
    local details
    details=$(codesign -dvv "$1" 2>&1) || fail "$1 has no readable signature"
    [[ "$details" == *"Authority=Developer ID Application"* ]] || fail "$1 is not signed with a Developer ID Application identity"
}
while IFS= read -r part; do
    check "$part"
done <<<"$parts"
check "$app"

pack() { ditto -c -k --keepParent "$app" "$1"; }

# A function, so that a dry run can leave out each question to Apple.
notarize() {
    pack "$work/upload.zip"
    local submitted=0 status id assessed=0
    xcrun notarytool submit "$work/upload.zip" --keychain-profile swarm-island --wait 2>&1 | tee "$work/notary" || submitted=$?
    # `notarytool submit --wait` can end with 0 after a rejection, so read the status.
    status=$(sed -n 's/^ *status: //p' "$work/notary" | tail -n 1)
    if [ "$submitted" -ne 0 ] || [ "$status" != Accepted ]; then
        id=$(sed -n 's/^ *id: //p' "$work/notary" | head -n 1)
        [ -z "$id" ] || xcrun notarytool log "$id" --keychain-profile swarm-island || true
        fail "Apple did not accept the app"
    fi

    xcrun stapler staple "$app"
    # The line "origin=" of spctl names the identity.
    spctl --assess --type execute -vv "$app" >"$work/assessment" 2>&1 || assessed=$?
    grep -v '^origin=' "$work/assessment" || true
    [ "$assessed" -eq 0 ] || fail "Gatekeeper does not accept $app"
}
if [ -z "$dry" ]; then
    notarize
fi

pack "$work/${archive#dist/}"
(cd "$work" && shasum -a 256 "${archive#dist/}" >"${archive#dist/}.sha256")
mv "$work/${archive#dist/}.sha256" "$archive.sha256"
mv "$work/${archive#dist/}" "$archive"

echo "wrote $archive"
cat "$archive.sha256"
if [ -n "$dry" ]; then
    echo "Dry run: Apple did not check this app. Do not publish it. After a real run, this publishes:"
else
    echo "To publish it, push the tag v$version and run:"
fi
echo "  gh release create v$version $archive $archive.sha256 --verify-tag --title \"SwarmIsland $version\" --generate-notes"
