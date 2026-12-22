# ADR-006 Read Now Playing for web players

Status: proposed. Date: 2026-12-22.

The owner listens to YouTube in Edge and Chrome. Music in the first release must work there. Support for Apple Music and Spotify alone would miss this use.

Apple's public Now Playing framework lets an app publish its own playback. We found no public way to read playback from another app. Since macOS 15.4, an app cannot load the private MediaRemote framework directly.

## Options

| Option | YouTube in Edge and Chrome | Cost and risk |
| --- | --- | --- |
| [mediaremote-adapter](https://github.com/ungive/mediaremote-adapter) | Two shipping apps use it for Edge. Not tested here. | Runs one `/usr/bin/perl` process while music is on. A macOS update can break it. |
| Browser extension with [native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging) | Yes, after an install in each browser | Uses public APIs. Needs access to the page, a second codebase and one host process per connected browser. |
| Apple Events that run JavaScript in the page | Chrome only in the code we read | Needs a browser setting and an automation permission. The app would have to poll every tab. |

## Evidence from source code

We read the adapter at commit `9e9dcbe` and two shipping notch apps on 2026-12-22.

- Both apps bundle this adapter and read every player through it. Edge needs no special code. The adapter reports `com.microsoft.edgemac`.
- The adapter waits for system notifications. It does not poll. It prints a line when playback, the track or the available controls change.
- `supportedCommands` lists each control and tells you if it is enabled.
- `--no-artwork` removes the cover image. That image can add several hundred kilobytes to each update.
- One app reports that system commands do not control Chrome tabs reliably. It sends JavaScript to Chrome through Apple Events instead. It has no such path for Edge.
- One app retries a failed health check twice, because one false failure after login used to hide music for the whole session.
- Neither app runs in the Mac App Store sandbox.

This is a reading of source code. It does not prove that Edge works on macOS 27.3.

## Proposal

Use the adapter. Keep it behind the music switch and apply these limits:

1. Start one `stream --no-artwork` process only while music is on. Stop it when the user turns music off, on lock or when the app quits.
2. Read the stream. Never poll. Show no position, so that nothing has to update while a track plays.
3. Send a control with one short adapter call per click. Offer only the controls that `supportedCommands` marks as enabled.
4. Judge a click by the next stream update. If the state does not change, show that the player did not respond.
5. If the process fails, start it again after 3 seconds, then after 7 seconds. After the third failure, hide music and say why in Settings. Everything else keeps working.
6. Name the browser from the parent app when the adapter reports one. Offer to open that app. Do not promise the exact tab.
7. Hide the title and the channel of a web video in Private mode. Keep titles in memory only.
8. Pin the adapter to a reviewed commit, build it from source and include the BSD 3-Clause notice.

We reject JavaScript through Apple Events, even for Chrome. It needs a browser setting and an automation permission, and it can run code in every open tab.

The adapter uses private system access, so this choice rules out the Mac App Store. [ADR-007](ADR-007-mac-app-store.md) postpones that store. A store edition would use the extension.

## Test before acceptance

Task 1.1 of [change 005](../openspec/changes/005-now-playing/tasks.md) runs this trial on the owner's Mac with macOS 27.3. Play YouTube in Edge, then in Chrome, then in both.

- Record the title, the channel, the browser and each control the player reports.
- Pause, resume and skip from the terminal, 10 times per browser. Record each command that the browser ignores. Check Chrome with care.
- Leave a paused video for 30 minutes. Measure the CPU and memory of the process.

Accept if both browsers work and the app with this process stays within the [idle budget](../docs/performance.md). Otherwise test the extension.
