# Install SwarmIsland without a warning

## Why

An app that is not notarized shows a macOS warning and many people stop there. The everyday features are useful alone, so they can reach users before the assistant work starts. A signed build also keeps its calendar permission between versions.

## What Changes

- One script that builds, signs, notarizes and packs the app for a GitHub release.
- A menu item that checks for a new version when the user selects it.
- Measurements of the Release build and five workdays of use by the owner.

## Capabilities

### New Capabilities

- `release` defines the download, its signature and the update check.

### Modified Capabilities

- `resident-runtime` gets the acceptance limits for the device.

## Success

A Mac that never had the app downloads the archive, opens it without a warning, and starts it. The owner uses it for five workdays and records no crash, no lost file and no late timer.

## Needs the owner

A paid Apple Developer account, a Developer ID Application certificate and a stored notarization login. Tasks 1.2 and 2.3 wait for them. The other tasks do not.

## Out of scope

The Mac App Store ([change 090](../090-mac-app-store/proposal.md)), an automatic updater, a Homebrew cask, telemetry and crash reports.
