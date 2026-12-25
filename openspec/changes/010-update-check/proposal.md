# Ask for a new version from the menu

## Why

The app comes from GitHub and does not update itself. A person needs a simple way to see if a newer version exists. This is one part of the [release epic](../006-direct-release/proposal.md).

## What Changes

- The menu bar menu gets "Check for Updates…".
- One request goes to GitHub after the click, and a small alert shows the result.

## Capabilities

### New Capabilities

- `release` gets the update check.

### Modified Capabilities

- `panel` gets the new entry in the list of the menu.

## Success

Each of the three results shows the right alert. Without a click the app opens no network connection.

## Out of scope

The app never downloads or installs a file. It does not check by itself.
