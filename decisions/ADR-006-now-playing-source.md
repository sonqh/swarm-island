# ADR-006 Read Now Playing for web players

Status: proposed. Date: 2026-12-22.

The owner listens to YouTube in Edge and Chrome. Music in the first release must work there. Support for Apple Music and Spotify alone would miss this use.

Apple's public Now Playing framework lets an app publish its own playback. We found no public way to read playback from another app. Since macOS 15.4, an app cannot load the private MediaRemote framework directly.

## Options

| Option | YouTube in Edge and Chrome | Cost and risk |
| --- | --- | --- |
| [mediaremote-adapter](https://github.com/ungive/mediaremote-adapter) | Expected for any player that macOS lists. Not tested here. | Runs one `/usr/bin/perl` process while music is on. A macOS update can break it. |
| Browser extension with [native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging) | Yes, after an install in each browser | Uses public APIs. Needs access to the page, a second codebase and one host process per connected browser. |
| Apple Events that run JavaScript in the page | Partial | Needs a browser setting and an automation permission. The app would have to poll. |

## Proposal

Use the adapter. Keep it behind the music switch and apply these limits:

1. Start one process only while music is on. Stop it when the user turns music off, on lock or when the app quits.
2. Read the stream. Never poll.
3. If the process fails, start it once more. After a second failure, hide music and say why in Settings. Everything else keeps working.
4. Use only the controls the player reports. Hide a missing Previous or Next.
5. Name the browser. Offer to open that app. Do not promise the exact tab.
6. Hide the title and the channel of a web video in Private mode. Keep titles in memory only.
7. Include the BSD 3-Clause notice.

The adapter uses private system access, so this choice rules out the Mac App Store. If that store becomes a goal, use the extension.

## Test before acceptance

Run this trial on the owner's Mac with macOS 27.3. Play YouTube in Edge, then in Chrome, then in both.

- Record the title, the channel, the browser and each control the player reports.
- Pause, resume and skip from the terminal. Confirm that the right browser reacts.
- Leave a paused video for 30 minutes. Measure the CPU and memory of the process.

Accept if both browsers work and the app with this process stays within the [idle budget](../docs/performance.md). Otherwise test the extension.
