# Read the system player through one adapter process

## Context

[ADR-006](../../../decisions/ADR-006-now-playing-source.md) explains the choice of the adapter, its risk and the alternatives. macOS gives no public API that reads the player of another app. The adapter runs inside `/usr/bin/perl`, which macOS allows to use the private media framework.

## Goals / Non-Goals

**Goals:** a correct title and a reliable Pause for a browser. A clean way to live without the adapter.

**Non-Goals:** our own access to the private framework, a browser extension, scripts in a tab.

## Decisions

- D1 **Trial first.** Task 1.1 needs no Swift code. Clone the adapter at commit `9e9dcbe4f05e322a35e818c256b3e960c3a74f28`, build it as its README says and run `stream --no-artwork`. Play a YouTube video in Edge, then in Chrome, then one track in Music. For each player, record the reported bundle IDs, the enabled commands, and the result of ten times `send 2`. If Pause fails in Edge or in Chrome, stop and ask the owner. Do not start task 1.2. Refs: REQ-MEDIA-001, REQ-MEDIA-002
- D2 **Vendored source.** Copy `bin/mediaremote-adapter.pl`, `include/`, `src/adapter/`, `src/private/`, `src/utility/` and `LICENSE` of that commit to `Vendor/mediaremote-adapter/` without a change. Add `Vendor/mediaremote-adapter/ORIGIN.md` with the URL, the commit and the date. `scripts/build-adapter.sh` compiles the framework to `.build/adapter/MediaRemoteAdapter.framework` with `xcrun clang -arch arm64 -dynamiclib -fobjc-arc -fvisibility=default -O2 -mmacosx-version-min=27.0 -Iinclude -Isrc -framework Foundation -framework AppKit -framework UniformTypeIdentifiers`. Use the versioned bundle layout (`Versions/A`, `Versions/Current`, a link for the binary and `Resources/Info.plist`), because `codesign` needs it. `scripts/app.sh` puts the framework in `Contents/Frameworks/`, the script and the license in `Contents/Resources/mediaremote/`, and signs the framework before the app. Refs: REQ-MEDIA-003
- D3 **Process.** `Sources/SwarmIslandSystem/MediaAdapter.swift` runs `/usr/bin/perl <script> <framework> stream --no-artwork --debounce=100` with `Process`, an empty environment except `PATH=/usr/bin:/bin`, and a pipe for the output. Read the output line by line with a limit of 256 KiB per line. Send the parsed values to the main actor. Send errors to `/dev/null`. `stop()` calls `terminate()`, closes the pipe and waits at most 1 second before `kill(pid, SIGKILL)`. It is a clean stop, not a failure. Put the process behind the protocol `MediaSource`, so that tests use a shell script that prints lines. Refs: REQ-MEDIA-003, REQ-MEDIA-004
  ```swift
  public protocol MediaSource: AnyObject, Sendable {
      func start(onUpdate: @escaping @Sendable (NowPlaying?) -> Void, onExit: @escaping @Sendable () -> Void) throws
      func stop() async
      func send(_ command: MediaCommand) throws
  }
  ```
- D4 **Lines.** Each line is `{"type":"data","diff":Bool,"payload":{…}}`. Keep one dictionary. With `diff` false replace it. With `diff` true merge the keys, and remove a key whose value is null. An empty payload means that nothing plays. Ignore an unknown type or key. A line that is not valid JSON counts as a failure of the process. Then map the dictionary to `NowPlaying` and send it only if it changed. Without a `title` the value is nil. Refs: REQ-MEDIA-001
  ```swift
  public struct NowPlaying: Equatable, Sendable {
      public var title: String            // at most 200 characters
      public var artist: String?          // at most 200 characters
      public var appID: String            // parentApplicationBundleIdentifier, else bundleIdentifier
      public var isPlaying: Bool
      public var commands: Set<MediaCommand>
  }
  public enum MediaCommand: Int, Sendable { case play = 0, pause = 1, toggle = 2, next = 4, previous = 5 }
  ```
  Use only entries of `supportedCommands` with `enabled` true. If the key is missing, offer `toggle` only.
- D5 **App name.** Ask `NSWorkspace` for the name of `appID` and keep the last one. For `com.microsoft.edgemac` and `com.google.Chrome` show "Edge" and "Chrome". `isBrowser` is true for these two and for `com.apple.Safari`, `org.mozilla.firefox`, `com.brave.Browser`, `company.thebrowser.Browser`. An unknown app shows "Unknown app" and has no Open button. Refs: REQ-MEDIA-001
- D6 **Commands.** `send` runs one short process: the same script and framework with `send <id>`, and a limit of 2 seconds. The Play or Pause button sends `toggle` if it is enabled, else `pause` or `play`. The reducer stores `pendingCommand: (command, until: now + 1.5)`. While it is set, the three buttons are disabled. Any update clears it. Its deadline sets `noResponse = true`, which the next update clears. Refs: REQ-MEDIA-002
- D7 **Life of the process.** The reducer decides and returns the effects `startMedia` and `stopMedia`. Start when the feature is on and the screen is unlocked. After a failure set `restartAt` to now + 3 s for the first and now + 7 s for the second. The deadline of the store starts it. After the third failure set `mediaUnavailable`. A valid line sets the count to zero. This is the only retry in the app. It ends after two attempts, so it is not a poll. Refs: REQ-MEDIA-003, REQ-MEDIA-004
- D8 **Music line.** Add the line to Home between Next and the tiles: a symbol, "**Title** · Artist · Edge", then the enabled buttons with 32 points. One line with an ellipsis at the end. When paused, add "Paused". There is no position and no countdown. A click on the text activates the app with `NSRunningApplication`. It does not promise the tab. In Private mode a browser shows "Playing in Edge", and a music app keeps its title. In the closed island the left symbol is `waveform` or `pause.fill` in `secondary`, and the right side is empty. The symbol does not move. Refs: REQ-MEDIA-001, REQ-MEDIA-002
- D9 **Settings.** Add the switch "Show what plays" to the General tab, on by default, and the choice Music for the closed island. After three failures show "Music is not available. macOS or the player refused access." and the button Try again. Add "Licenses" to the menu of the menu bar entry. It opens the BSD notice from the bundle. Refs: REQ-MEDIA-004
- D10 **Parts for parallel work.** The logic of music is a nested value that knows nothing of `IslandState`, so that one task writes it while another writes the process. `Sources/SwarmIslandCore/Media.swift` has the types below. D6 and D7 give their rules, and `mediaUnavailable` there is `isUnavailable` here. `isAllowed` is true while the feature is on and the screen is unlocked. Without it, `handle` clears the player and returns `stopMedia` once. An event of nil only settles what is due. A changed `isAllowed` also counts without an event. The adapter always sends the first valid line after a start, also when its value is nil or the same as before. That line resets the count of failures. Task 2.4 alone touches the shared files. It adds `IslandState.media`, the settings key `showsMusic` (true by default), `IslandEvent.media(MediaEvent)` and `IslandEffect.media(MediaEffect)`. The reducer calls `handle` for each event and adds `media.deadline` to `nextDeadline`. `AppMain` owns the one `MediaSource`, runs the effects and stops it at quit. Refs: REQ-MEDIA-003, REQ-MEDIA-004
  ```swift
  public enum MediaButton: Equatable, Sendable { case previous, playPause, next }
  public enum MediaEvent: Equatable, Sendable {
      case updated(NowPlaying?, appName: String?)
      case exited
      case pressed(MediaButton)
      case tryAgain
  }
  public enum MediaEffect: Equatable, Sendable { case startMedia, stopMedia, sendMedia(MediaCommand) }
  public struct PendingCommand: Equatable, Sendable { public var command: MediaCommand; public var until: Date }
  public struct Media: Equatable, Sendable {
      public private(set) var playing: NowPlaying?
      public private(set) var appName: String?
      public private(set) var pendingCommand: PendingCommand?
      public private(set) var noResponse: Bool
      public private(set) var restartAt: Date?
      public private(set) var isUnavailable: Bool
      public var deadline: Date? { get }
      public mutating func handle(_ event: MediaEvent?, isAllowed: Bool, now: Date) -> [MediaEffect]
  }
  ```

## Risks / Trade-offs

- A macOS update can close this path without notice. Then music disappears and the rest of the app works.
- Two browsers can play at the same time. macOS decides which one is the current player.
- The helper needs about 10 MiB. This is an estimate. Task 3.3 measures it, and the sum must fit the budget.
