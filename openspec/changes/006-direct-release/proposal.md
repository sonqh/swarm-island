# Install SwarmIsland without a warning

## Why

An app that is not notarized shows a macOS warning and many people stop there. The everyday features are useful alone, so they can reach users before the assistant work starts. A signed build also keeps its calendar permission between versions.

## What Changes

This change is the last part of an epic. Four smaller changes come first, and each one has its own branch and pull request.

| Change | The user or the owner can | After | Agent |
| --- | --- | --- | --- |
| [008 Hosted checks](../008-hosted-checks/proposal.md) | See the checks of the epic on a hosted Mac | Nothing | Lead |
| [009 Release script](../009-release-script/proposal.md) | Turn a tag into a checked archive with one command | 008 | 1 |
| [010 Update check](../010-update-check/proposal.md) | Ask for a new version from the menu | Nothing | 2 |
| [011 Everyday suite](../011-everyday-suite/proposal.md) | Measure the release build and see what is missing | 008 | 3 |
| 006, this change | Download, install and use the app | 009, 010, 011 | Lead, then the owner |

The changes 009, 010 and 011 can run at the same time, and 010 can start together with 008. No file of the product is in two of them.

## Capabilities

### New Capabilities

- `release` gets the signed download. Changes 009 and 010 add the script and the update check.

## Success

A Mac that never had the app downloads the archive, opens it without a warning, and starts it. The owner uses it for five workdays and records no crash, no lost file and no late timer.

The parallel work has its own target. Add the times of all agents. The time from the first start to the last merge is at most 70 percent of that sum. The merges have no conflict, and nobody edits a file in `.ctx/` by hand. If the time is above 70 percent, the next epic goes back to one agent.

## Needs the owner

- One approval for this page and the four changes in the table.
- The merge of each pull request into `main`.
- A paid Apple Developer account, a Developer ID Application certificate and a stored notarization login. Tasks 2.1 and 2.3 wait for them. The other tasks do not.

## Choices for the owner

- **Start before change 005.** The roadmap puts music first, but music waits for a trial on the owner's Mac. Nothing in this epic needs the music code. The release script checks each binary that it finds, and the suite takes the names of the helpers as input. Recommended: start now.
- **One network request.** The update check asks GitHub after a click on Check for Updates. This was in the earlier plan too. Recommended: keep it.

## Out of scope

The Mac App Store ([change 090](../090-mac-app-store/proposal.md)), an automatic updater, a Homebrew cask, telemetry and crash reports.
