# Release by script, update by hand

## Context

Change 003 builds an app bundle with a local signature. A download needs a Developer ID signature and a ticket from Apple. The secrets stay in the keychain of the owner. No secret enters the repository, CI or a log.

## Goals / Non-Goals

**Goals:** one command from a tag to an archive, and a record of the limits on real hardware.

**Non-Goals:** a release from CI, delta updates, support for Intel.

## Decisions

- D1 **Signing.** `Support/SwarmIsland.entitlements` contains only `com.apple.security.personal-information.calendars`. Change 007 may add one for Apple Events. Do not turn off library validation, because the app itself loads no foreign library. Sign from inside to outside: the adapter framework, then the app. Use `--options runtime --timestamp` and never `--deep`. Refs: REQ-REL-001
- D2 **Release script.** `scripts/release.sh <version>` runs these steps and stops at the first failure. Refs: REQ-REL-001
  1. Check a clean tree, the tag `v<version>` on `HEAD`, the version in `Support/Info.plist` and the variable `SIGN_IDENTITY`.
  2. Run `bash scripts/test.sh` and build with `scripts/app.sh`.
  3. Check each Mach-O file in the bundle with `codesign --verify --strict` and look for "Developer ID Application" in `codesign -dvv`.
  4. Pack with `ditto -c -k --keepParent` and run `xcrun notarytool submit --keychain-profile swarm-island --wait`. On a rejection print the log.
  5. Run `xcrun stapler staple`, then `spctl --assess --type execute -vv`, and pack again.
  6. Write `dist/SwarmIsland-<version>.zip` and its SHA-256. Print the `gh release create` command and do not run it.
  With `--dry-run` it accepts an ad hoc signature and skips steps 4 and 5. CI can run this form.
- D3 **Update check.** `Sources/SwarmIslandSystem/UpdateCheck.swift` sends one GET to `https://api.github.com/repos/sonqh/swarm-island/releases/latest` with an ephemeral `URLSession`, a limit of 10 seconds and the user agent `SwarmIsland`. Compare the three numbers of the version as integers. Ignore a tag that is not `v` plus three numbers. Open only the `html_url` that starts with `https://github.com/sonqh/swarm-island/releases/`. The menu bar menu has "Check for Updates…". The result is a small alert: "You have the latest version", "Version 0.10.0 is available" with Open Page, or "Could not check for updates". Refs: REQ-REL-002
- D4 **Measurements.** `Benchmarks/run.sh --suite everyday` writes `Benchmarks/local/everyday.json` and a summary. It uses `Benchmarks/measure.swift` for 30 idle minutes with all features on and music paused. For the time to open, a build with the compiler flag `BENCH` opens and closes Home 100 times for each input. It prints the time from the event to the commit of the first frame. The flag is never set in a release. Compare with the rows Idle, Open Home and Panel lifecycle of `docs/performance.md`. Refs: REQ-RES-003
- D5 **Five workdays.** The owner uses the build and notes each day: meetings joined, timers finished, files moved, and every surprise. One wrong meeting, late timer, changed original or stolen keyboard focus blocks the release. Refs: REQ-RES-003, REQ-REL-001

## Risks / Trade-offs

- Without an automatic updater some people stay on an old version. Review this after the first ten reports about a version that is already fixed.
- Notarization accepts the adapter today because the app does not link a private framework. A rejection stops the release, and music would then leave the build.
