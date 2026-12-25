# One script with a stop at each check

## Context

`scripts/app.sh` builds a bundle with a local signature. A download needs a Developer ID signature with a timestamp, and a ticket from Apple.

## Decisions

- D1 **Signing.** `Support/SwarmIsland.entitlements` already contains `com.apple.security.personal-information.calendars` and nothing else. Do not change it, and do not change `scripts/app.sh`. After the build, `release.sh` signs each nested binary and then the app, from inside to outside, with `--options runtime`. Add `--timestamp` for a real identity. Never use `--deep`, and never turn off library validation. No output shows the identity. Refs: REQ-REL-003
- D2 **Steps.** `scripts/release.sh <version>` runs these steps and stops at the first failure. Refs: REQ-REL-003
  1. Check a clean tree, the tag `v<version>` on `HEAD`, the version in `Support/Info.plist` and the variable `SIGN_IDENTITY`.
  2. Run `bash scripts/test.sh` and build with `scripts/app.sh`. Then repeat the tree, the tag and `HEAD` of step 1, because the tests take minutes.
  3. Check each Mach-O file in the bundle with `codesign --verify --strict` and look for "Developer ID Application" in `codesign -dvv`.
  4. Pack with `ditto -c -k --keepParent` and run `xcrun notarytool submit --keychain-profile swarm-island --wait`. On a rejection print the log.
  5. Run `xcrun stapler staple`, then `spctl --assess --type execute -vv`, and pack again.
  6. Write `dist/SwarmIsland-<version>.zip` and its SHA-256. Print the `gh release create` command and do not run it.
- D3 **Dry run.** With `--dry-run` the script writes `dist/SwarmIsland-<version>-dry-run.zip`, so that this archive never passes for a release, and prints no `gh` command. It accepts an ad hoc signature and a missing `SIGN_IDENTITY`. It skips the tests of step 2, because the hosted Mac already ran them, and the steps 4 and 5. `scripts/checks/release.sh` sets a local tag, starts the dry run, checks the archive and removes the tag again. It never pushes a tag. Refs: REQ-REL-003
- D4 **Tests without a Mac.** `scripts/release.test.mjs` uses a temporary Git repository and puts fake `codesign`, `ditto`, `swift` and `xcrun` first in `PATH`. So the three wrong starts also run on Linux. Refs: REQ-REL-003

## Lanes

- **What must finish first?** Change 008.
- **Which groups are independent?** There is one group.
- **Who owns a shared file?** No other change of the epic edits these files.
- **Is one group enough?** Yes. Both tasks edit the same script.

## Risks / Trade-offs

- The hosted Mac cannot prove the notarization. Task 006/2.1 does that.
