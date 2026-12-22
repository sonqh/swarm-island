# Run in the App Sandbox

## Context

The [review guidelines](https://developer.apple.com/app-store/review/guidelines/), read on 2026-12-22, set these limits.

- 2.4.5(i): the app runs in the sandbox.
- 2.4.5(ii): the app cannot install code in shared locations.
- 2.4.5(iii): the app starts at login only with consent. No process stays after the user quits.
- 2.5.1: the app uses public APIs only.
- 2.5.2: the app cannot read or write data outside its container.

Apple also [rules out a Unix socket](https://developer.apple.com/forums/thread/788364) between a sandboxed app and code from another team.

## Decisions

| Part | Direct download | App Store edition |
| --- | --- | --- |
| Hook setup | The app edits provider settings after a preview | The user installs a plugin in [Claude Code](https://code.claude.com/docs/en/plugins-reference) or [Codex](https://learn.chatgpt.com/docs/hooks.md) |
| Transport | Private Unix socket and a Swift helper | Loopback listener and a token for each source |
| Exact terminal tab or tmux pane | Yes | No |
| Music | Now Playing adapter | Browser extension for Edge and Chrome |
| Updates | Our own channel | App Store |

Keep one codebase and two build configurations. The core, the reducer and the views stay the same. Only the transport, the setup screen, the terminal routes and the music source differ.

## First trial

Build a sandboxed app without a design. Allow two days. Check each point on the owner's Mac.

1. A Claude Code plugin reports a question and a final answer.
2. A Codex plugin does the same.
3. The panel appears at the notch and ⌥Space opens it.
4. The extension pauses and resumes a YouTube video in Edge and in Chrome.
5. The app opens Claude, Codex and Terminal.

If 1 or 2 fails, close this change.

## Risks / Trade-offs

- A loopback port cannot check which user connects. A program that reads the token can send false events, so an event stays a hint.
- A browser stops an idle extension after about 30 seconds. An open connection may need a message [every 20 seconds](https://developer.chrome.com/docs/extensions/how-to/web-platform/websockets), which breaks our rule against heartbeats.
- App Review can reject an app that follows every written rule.
