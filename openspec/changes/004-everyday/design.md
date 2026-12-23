# Everyday features on one state

## Context

Change 003 gives one store, one reducer, one deadline and one panel. Each feature here adds a value type and a reducer file in Core and one screen in App. A feature that needs macOS also adds an adapter in System. The [prototype](../../../prototype/README.md) shows the approved look. Open it at the starting points Everyday and Busy day.

The rules of the code blocks in [change 003](../archive/2026-12-22-003-app-shell/design.md) apply: keep names and behavior, change a detail that does not compile.

## Goals / Non-Goals

**Goals:** each feature works alone, and Home works with any subset of them.

**Non-Goals:** several timers, a file manager, a calendar app, a history of anything.

## Decisions

- D1 **Next list.** `Sources/SwarmIslandCore/NextList.swift` is a pure function over ranked candidates. A feature only creates candidates. It never sorts or cuts the list. All ranks exist from the start, although the ranks for tasks have no producer before change 007. Test them with made up candidates. Refs: REQ-HOME-001
  ```swift
  public enum NextRank: Int, Comparable, Sendable { case meetingSoon, request, possibleRequest, failedTask, nextMeeting, result }
  public struct NextItem: Equatable, Sendable, Identifiable {
      public var id: String        // "meeting:<id>" or "task:<id>"
      public var rank: NextRank
      public var order: Double     // smaller comes first inside a rank
  }
  public enum NextList {
      public static let limit = 3
      /// Sorts by rank, order, id. Cuts at `limit`. If a meeting exists but was cut, it takes the last place.
      public static func pick(_ items: [NextItem]) -> [NextItem]
  }
  ```
  For a request `order` is its start time. For a failed task or a result it is the negative end time, so that the newest comes first.
- D2 **Pinned list.** `IslandState.next: [NextItem]` is filled when `presentation` becomes `open(.home)` and emptied when it is anything else. A return from another screen to Home fills it again. While it is filled, only one change is allowed. If the list has no meeting and fewer than three items, append the next meeting. The view finds the current data by ID. A missing or ended item shows "Ended" in `secondary` and no button. Refs: REQ-HOME-002
- D3 **Home.** `HomeView.swift` draws, from top to bottom: the rows of Next, the music line of change 005, the tile grid, and a row for a finished timer. The first row has the `raised` background and a border. Every row has one symbol, a title that may wrap, one detail line and at most one button. The tiles are Shelf ("Empty", "1 file", "3 files"), Timer ("Off", "Until 10:50", "Paused", "Finished"), Today ("No meetings", "2 more") and Settings. Use one row of tiles when each tile has at least 98 points, or 132 with Larger text. Otherwise use two columns. While access is not decided, one row says "Meetings", "See your next meeting here" and has the button Show meetings. Refs: REQ-HOME-001, REQ-HOME-002, REQ-MEET-001
- D4 **Closed island.** `Sources/SwarmIslandCore/Activity.swift` picks one activity. The left side holds a symbol, the right side a short value. Never put text under the camera. `IslandSettings.closedIsland` has the cases `automatic`, `music`, `meeting`, `timer`. A choice other than `automatic` wins while that activity exists. If a meeting is urgent at that moment, Peek adds the line "Also: Team catch-up". Refs: REQ-HOME-003
  | Activity | Left symbol | Right | Peek title | Peek detail |
  | --- | --- | --- | --- | --- |
  | finished timer | `checkmark` in `done` | Done | Focus finished | Start a break or dismiss |
  | meeting | `calendar` in `meeting` | 10:30 | the title | 10:30 · Zoom |
  | running timer | `timer` in `attention` | 10:50 | Focus until 10:50 | 25 min session |
  | paused timer | `pause.fill` in `attention` | 12:04 | Focus paused | 12:04 left |
  Peek adds one line with the next meeting, for example "Team catch-up at 10:30", when the activity is not that meeting. The last line is "Click to open Home".
- D5 **Short message.** `IslandState.hud: Hud?` has a symbol, a title, a detail and `until`. Its deadline takes part in `nextDeadline`. `IslandMode.hud` has a width of 360 and comes after `drop`, `open` and `peek` and before `compact`. Set it only from an action of the user. Drop it on lock and on open. Refs: REQ-HOME-004
- D6 **Mode order.** `drop` (380 wide), `open`, `peek`, `hud`, `compact` when an activity exists, `idle`. Extend `Layout.swift` of 003/D6 and its tests. Refs: REQ-HOME-003, REQ-HOME-004, REQ-SHELF-002
- D7 **Timer.** `Sources/SwarmIslandCore/FocusTimer.swift`. The end is a wall clock date, so sleep needs no special case. A changed system clock moves the end with it. This is accepted, because the user reads the same clock. Settle rule: when `phase` is `running(until)` and `until <= now`, the phase becomes `finished(at: until)` and the effect `announce("Focus timer finished")` runs once. `end` moves the timer to `ended`, and `undoEnd` restores it only when its end is still ahead or it was paused. A new start clears `ended`. The timer is in memory only and a restart of the app loses it. Refs: REQ-TIMER-001, REQ-TIMER-002
  ```swift
  public struct FocusTimer: Equatable, Sendable {
      public enum Kind: Equatable, Sendable { case focus, breakTime, custom }
      public enum Phase: Equatable, Sendable { case running(until: Date), paused(remaining: TimeInterval), finished(at: Date) }
      public var kind: Kind
      public var duration: TimeInterval
      public var phase: Phase
  }
  public enum TimerEvent: Equatable, Sendable { case start(FocusTimer.Kind, minutes: Int), pause, resume, end, undoEnd, dismiss }
  ```
- D8 **Timer screen.** `TimerView.swift`. Without a timer: the buttons "Focus · 25 min" (primary), "Break · 5 min" and "Custom…". Custom opens a form in the same screen with a field, minus and plus buttons for steps of 5, Cancel and "Start 15 min". The field starts with 15. Return starts, Escape goes back to the presets first. With a timer: the kind, the remaining time with 44 points, "Ends at 10:50", Pause or Resume, and End timer. Use `Text(timerInterval:pauseTime:countsDown:showsHours:)` for the running time, so that the app needs no timer of its own. After End timer show "Focus timer ended" with Undo. Format each clock time with `Date.FormatStyle` and the hour cycle of the user. Refs: REQ-TIMER-001, REQ-TIMER-002, REQ-TIMER-003
- D9 **Shelf state.** `Sources/SwarmIslandCore/Shelf.swift` has the items, the selection and the last removal. `Sources/SwarmIslandSystem/FileReferences.swift` turns a URL into a bookmark and back. Create the bookmark with `.minimalBookmark`. Resolve with `.withoutUI` and `.withoutMounting`. A bookmark follows a rename or a move on the same volume. Compare two files by `fileResourceIdentifierKey` and the volume identifier, not by path. The state keeps only the bookmark, the name, the kind and the size. Resolve all items when the Shelf screen opens and the selected ones before each use. Refs: REQ-SHELF-001, REQ-SHELF-003
  ```swift
  public struct ShelfItem: Equatable, Sendable, Identifiable {
      public enum Status: Equatable, Sendable { case available, missing, denied }
      public var id: UUID
      public var bookmark: Data
      public var name: String
      public var kindLabel: String   // "PDF", "Folder"
      public var byteCount: Int64?
      public var status: Status
  }
  public enum ShelfEvent: Equatable, Sendable {
      case dropped([ShelfItem], duplicates: Int, rejected: Int), refreshed([ShelfItem]), toggled(UUID), remove(Set<UUID>), undoRemove
  }
  ```
  A drop is one decision: if the new items do not all fit, add none.
- D10 **Drag in.** The panel content view registers for `.fileURL` and `NSFilePromiseReceiver.readableDraggedTypes`. Text and web links do not open the target. `draggingEntered` sends `dragEntered` when the source is not our own view. `draggingExited`, `draggingEnded` and the drop send `dragExited`. Return `.link` if the source allows it, else `.copy`, and never `.move`, so that the original stays where it is. On a drop without a file URL, show the message of D12 and return false. Never call `receivePromisedFiles`, because it writes a file. A drag never opens Peek. Refs: REQ-SHELF-002, REQ-SHELF-001
- D11 **Shelf screen.** `ShelfView.swift` has the title "Shelf" with "SwarmIsland keeps a reference, never a copy." and one row for each item with a checkbox, the icon from `NSWorkspace.shared.icon(forFile:)`, the name and "PDF · 1.2 MB". Private mode shows "PDF file" as the name. Below the list: Copy, Share…, Show in Finder and Remove, which act on the selection. The icon starts a drag. If its row is selected, all selected files join the drag. Use `NSDraggingSource` with the operations `.copy` and `.link`, never `.move`. Copy writes the file URLs to `NSPasteboard.general`. Share uses `NSSharingServicePicker`, which includes AirDrop. After Remove show "Removed “Plan.pdf”. The original is unchanged." with Undo. An empty Shelf says "Drop a file on the notch to keep it here" and has the button Choose files…, which opens `NSOpenPanel`. While a system panel or the share picker is open, `awaitingSystemPrompt` is true. Refs: REQ-SHELF-003, REQ-SHELF-004
- D12 **Messages of a drop.** Added to Shelf: "Added to Shelf" with the name or "2 files", plus "1 already there". Only duplicates: "Already on Shelf". Too many: "Shelf is full" with "It holds 4 files. Nothing was added." Not a file: "Not a file on this Mac" with "Nothing was added." Refs: REQ-SHELF-001
- D13 **Calendar access.** `Sources/SwarmIslandSystem/CalendarReader.swift` is an actor that owns one `EKEventStore`, created only when access is granted or requested. Read `EKEventStore.authorizationStatus(for: .event)`. Only `.fullAccess` counts as granted. Request with `requestFullAccessToEvents()` after the click on Show meetings, with `awaitingSystemPrompt` set. Add `NSCalendarsFullAccessUsageDescription` to `Support/Info.plist`: "SwarmIsland shows your next meeting and its Join button. It never changes your calendar." The app has the hardened runtime, so `scripts/app.sh` signs it with `Support/SwarmIsland.entitlements`. That file has only `com.apple.security.personal-information.calendars`. With `.denied` or `.restricted`, show "Calendar access is off" and "Turn it on in System Settings › Privacy & Security › Calendars." Refs: REQ-MEET-001
- D14 **Reading events.** Read from the start of today to the end of tomorrow in the calendar of the user. Map each `EKEvent` to `Meeting` inside the actor, because `EKEvent` is not `Sendable`. Drop all-day events, events with the status `.canceled` and events where the current user has the participant status `.declined`. Treat events with the same title, start and end as one, and keep the one with a join link. Keep at most 50, sorted by start and ID. The ID is the event identifier plus the start date, because repeated events share an identifier. Triggers: access granted, `EKEventStoreChanged`, `clockChanged`, `.NSCalendarDayChanged`. During a read, one more trigger sets a flag for a single repeat. Refs: REQ-MEET-002, REQ-MEET-004
  ```swift
  public struct Meeting: Equatable, Sendable, Identifiable {
      public var id: String
      public var title: String
      public var start: Date
      public var end: Date
      public var place: String?      // location text, never a URL
      public var join: JoinLink?
  }
  public struct JoinLink: Equatable, Sendable { public var service: String; public var url: URL }
  ```
- D15 **Which meeting.** `Sources/SwarmIslandCore/Meetings.swift`. Let `ahead` be the meetings with `end > now`, sorted by start and ID. `urgent` is the first one with `start - now <= 120` and `now - start < 300` that is not joined. `next` is the first match of: the meeting pinned when Home opened, `urgent`, the joined one, the first with `now - start < 300`, the first of `ahead`. The deadlines are start − 120 s, start, start + 300 s and end of each meeting. Test the exact limits: 121 s, 120 s, 299 s and 300 s. Refs: REQ-MEET-002, REQ-MEET-004
- D16 **Join link.** `Sources/SwarmIslandCore/JoinLinks.swift` searches the URL field, then the location, then the notes with `NSDataDetector` for links. The first match wins. Require `https` and compare the host in lowercase: it is equal to the entry or ends with "." plus the entry. Never use `contains`. Refs: REQ-MEET-003
  | Service | Host | Path starts with |
  | --- | --- | --- |
  | Zoom | `zoom.us`, `zoomgov.com` | `/j/`, `/my/`, `/w/`, `/s/` |
  | Google Meet | `meet.google.com` | `/` plus at least one character |
  | Teams | `teams.microsoft.com`, `teams.live.com` | `/l/meetup-join/`, `/meet/` |
  | Webex | `webex.com` | any path that is not empty |
  | FaceTime | `facetime.apple.com` | `/join` |
- D17 **Join and Today.** Join sends `meetings(.join(id))`. The reducer marks the meeting as joined, closes the island and returns the effect `open(URL)`, which `NSWorkspace.shared.open` runs. The row of a joined meeting says "In meeting · Zoom" and its button is Rejoin. The app cannot see that the user left. Joined ends at the end time. `TodayView.swift` lists the meetings of today with time, title, service or place and Join. A past meeting has half opacity. View event opens Today and shows the time, the place and the text "No meeting link" for that event. Refs: REQ-MEET-003, REQ-MEET-005
- D18 **Private mode.** `PrivateText.swift` in Core has one function for each personal text: meeting title and place, file name, and later media and task text. Views call these functions and never read the raw title. Its test renders each scene in Private mode and searches the accessibility tree for the sample titles. Refs: REQ-MEET-005, REQ-SHELF-004

## Risks / Trade-offs

- A person in a video call who presents the screen shows the island too. Private mode is a manual switch in this release.
- `EKEventStoreChanged` arrives for every change in any calendar. The single repeat flag keeps the cost low.
- Shelf is empty after a restart. If the owner misses files, propose storage of the bookmarks with a decision record.
