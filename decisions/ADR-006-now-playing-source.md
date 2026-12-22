# ADR-006 Read web players through a browser extension

Status: proposed. Date: 2026-12-22.

The owner listens to YouTube in Edge and Chrome, and wants SwarmIsland in the Mac App Store. Music in the first release must meet both needs.

Apple's public Now Playing framework lets an app publish its own playback. We found no public way to read playback from another app.

## Options

| Option | Mac App Store | YouTube in Edge and Chrome | Cost |
| --- | --- | --- | --- |
| Browser extension | Fits the public rules. Review can still reject it. | Reads and controls the video in the page | One install in each browser and a second small codebase |
| [mediaremote-adapter](https://github.com/ungive/mediaremote-adapter) | No. It uses private system access. | Two shipping notch apps use it for Edge | One Perl process. A macOS update can break it. |
| Apple Events that run JavaScript in the page | Needs an exception for each browser | One notch app uses it for Chrome only | A browser setting, an automation permission and polling |

We read the adapter at commit `9e9dcbe` and the two apps on 2026-12-22. Neither app runs in the App Store sandbox. One of them reports that system commands do not control Chrome tabs reliably.

## Proposal

Build one extension for Edge and Chrome. Use it in every edition, so music has one source and one set of tests.

1. Ask for access to YouTube pages only. Add another site only when a user needs it.
2. Send the title, the channel, the state and the available controls when they change. Never send the address of the page or the browsing history.
3. Control the video element in the page. Report the result, so the island shows the real state.
4. Pair the extension with the app once, with a random token. Refuse every message without it.
5. Without the extension, hide music and offer the install steps in Settings.
6. In Private mode, hide the title and the channel. Keep titles in memory only.

This choice drops Apple Music and Spotify from the first release. macOS 27.3 already has its own Now Playing control in the menu bar.

## Open problem

A browser stops an idle extension after about 30 seconds. An open connection then needs a message [every 20 seconds](https://developer.chrome.com/docs/extensions/how-to/web-platform/websockets). That breaks our rule against heartbeats. Test a connection that the video page opens only while a video exists. If it still needs a heartbeat, bring the cost to the owner before any change to the rule.

## Test before acceptance

Run this trial on the owner's Mac with macOS 27.3, in Edge and then in Chrome.

- Pause, resume and skip 10 times in each browser. Record each failure.
- Play in both browsers at once. Confirm which one the island controls.
- Leave a paused video for 30 minutes. Then resume it from the island and count the messages in between.
- Repeat with the sandboxed build from [ADR-007](ADR-007-mac-app-store.md).
