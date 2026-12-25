# Turn a tag into a checked archive

## Why

A release by hand has many steps, and one forgotten check gives people an app that macOS refuses. This is one part of the [release epic](../006-direct-release/proposal.md).

## What Changes

- `scripts/release.sh <version>` builds, signs, notarizes and packs the app.
- `--dry-run` does the same without Apple, so the hosted Mac can run it.

## Capabilities

### New Capabilities

- `release` gets the rules of the script.

## Success

The dry run on the hosted Mac makes an archive with its SHA-256. Each of the three wrong starts ends with an error and no archive.

## Out of scope

The script does not publish. The run with a real certificate is task 006/2.1.
