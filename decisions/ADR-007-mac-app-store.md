# ADR-007 Design for the Mac App Store

Status: proposed. Date: 2026-12-22.

The owner wants SwarmIsland in the Mac App Store. The current plan cannot pass review. It writes hooks into another app's settings and ships a helper that other tools run.

## What the store requires

These points come from the [review guidelines](https://developer.apple.com/app-store/review/guidelines/), read on 2026-12-22.

- 2.4.5(i): the app runs in the sandbox.
- 2.4.5(ii): the app cannot install code in shared locations.
- 2.4.5(iii): the app starts at login only with consent. No process stays after the user quits.
- 2.5.1: the app uses public APIs only.
- 2.5.2: the app cannot read or write data outside its container. It cannot install code that changes other apps.

Apple also [rules out a Unix socket](https://developer.apple.com/forums/thread/788364) between a sandboxed app and code from another team.

## Effect on the current plan

| Part | Current plan | App Store edition |
| --- | --- | --- |
| Hook setup | The app edits the provider settings | The user installs a SwarmIsland plugin inside Claude Code or Codex |
| Transport | Private Unix socket and a Swift helper | A listener on `127.0.0.1` with a token for each source |
| Claude and Codex state | Full | Full, if the trial passes |
| Open the app or a Codex thread | Yes | Yes |
| Open an exact terminal tab or tmux pane | Yes | No. The island opens the terminal app and gives the location. |
| Allow and Deny from the island | Later, under ADR-002 | Possible through the same channel. Expect questions in review. |
| Music | Browser extension | Browser extension |

[Claude Code](https://code.claude.com/docs/en/plugins-reference) and [Codex](https://learn.chatgpt.com/docs/hooks.md) both let a plugin carry hooks. Claude Code also keeps a plugin token in its credential store. The provider then owns installation and removal, and SwarmIsland never opens those files.

## Proposal

1. Build one codebase. Turn on the sandbox from the first commit, so a forbidden call fails early.
2. Ship to the App Store first. Add a direct download later only if users miss exact terminal tabs.
3. Use one local listener for provider hooks and the browser extension. Accept loopback connections only. Check the token before reading the body. Keep the frame and slot limits from the architecture.
4. Keep the plugins and the extension in the public repository. The app links to them and never downloads them.
5. Remove "Dynamic Island" from our text. It is now the name of an Apple feature on the Mac. Use plain names, without logos, for Claude and Codex.

A loopback port gives weaker protection than a Unix socket, because it cannot check which user connects. A token reduces this risk. Any program that reads the token can send false events, so an event stays a hint.

## Trial before M0

Spend two days on a sandboxed app that has no design. It passes if all of these work on the owner's Mac.

1. A Claude Code plugin reports a question and a final answer to the app.
2. A Codex plugin does the same.
3. The app draws its panel at the notch and answers the ⌥Space shortcut.
4. The extension pauses and resumes a YouTube video in Edge and in Chrome.
5. The app opens Claude, Codex and Terminal.

If 1 or 2 fails, choose between a direct download and a smaller App Store app. App Review can still reject an app that passes this trial. A "Meet with Apple" session before M1 is the cheapest way to ask.

## Consequences

The store needs a paid developer account and review for each update. Users install a plugin and an extension by themselves. In return, updates, signing and trust come from the store.

After the trial, update the architecture, the wire proposal, requirements REQ-INT-003 and REQ-INT-004, and the M0 plan together. Until then those documents describe the old transport.
