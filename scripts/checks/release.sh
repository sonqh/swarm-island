#!/bin/bash
# The check of change 009 on the hosted Mac (009/D3). The dry run of scripts/release.sh makes an archive with
# its SHA-256, and the app in it still has a valid signature, the hardened runtime and the calendar entitlement.
# The check sets the local tag of the present version, then puts the tags and the files back. It never pushes.
set -euo pipefail
cd "$(dirname "$0")/../.."
unset SIGN_IDENTITY

fail() {
    echo "error: $*" >&2
    exit 1
}

version=$(awk '/<key>CFBundleShortVersionString<\/key>/ { getline; gsub(/.*<string>|<\/string>.*/, ""); print; exit }' Support/Info.plist)
name=SwarmIsland-$version.zip
tag=refs/tags/v$version
# A checkout of the owner can have this tag and the archive of a release.
before=$(git rev-parse -q --verify "$tag" || true)
work=$(mktemp -d)
mkdir "$work/before"
restore() {
    if [ -n "$before" ]; then git update-ref "$tag" "$before"; else git update-ref -d "$tag"; fi
    rm -f "dist/$name" "dist/$name.sha256"
    for file in "$work"/before/*; do
        [ ! -f "$file" ] || mv "$file" dist/
    done
    rm -rf "$work"
}
for file in "dist/$name" "dist/$name.sha256"; do
    [ ! -f "$file" ] || cp -p "$file" "$work/before/"
done
# Only now, so that a failed copy never ends in the removal of the file.
trap restore EXIT
git update-ref "$tag" HEAD

bash scripts/release.sh "$version" --dry-run

(cd dist && shasum -a 256 -c "$name.sha256")
ditto -x -k "dist/$name" "$work/unpacked"
app=$work/unpacked/SwarmIsland.app
codesign --verify --strict "$app" || fail "the app in the archive has no valid signature"
signature=$(codesign -dvv "$app" 2>&1)
grep -Eq 'flags=0x[0-9a-f]+\([^)]*runtime' <<<"$signature" || fail "the app in the archive has no hardened runtime"
entitlements=$(codesign --display --entitlements - --xml "$app" 2>/dev/null)
[[ "$entitlements" == *com.apple.security.personal-information.calendars* ]] ||
    fail "the app in the archive has no entitlement for the calendar"
echo "the dry run made a checked archive of version $version"
