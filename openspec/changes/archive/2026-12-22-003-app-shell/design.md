# Build the shell once for every feature

## Context

No Swift code exists. The [prototype](../../../prototype/README.md) shows the approved look and behavior. The decisions below turn it into Swift contracts. Each task names the decisions it needs, so `context <task>` prints them.

Names, constants and rules are the contract. The code blocks fix names and types, but nobody has compiled them. If the compiler rejects a detail, change the detail and keep the name and the behavior. If a rule itself cannot work on macOS, stop and ask.

## Goals / Non-Goals

**Goals:** one state owner, one deadline, one panel, and a shape that later features extend without a rewrite.

**Non-Goals:** a plugin system, a generic window manager, a design system for other apps, support for macOS 26 or Intel.

## Decisions

- D1 **Package.** Create `Package.swift` with the content below. Swift 6 language mode is on for every target. Do not declare `SwarmIslandAgents` or `SwarmIslandHook` yet. Change 007 adds them. Put tests in `Tests/<Target>Tests/`. `SwarmIslandTestSupport` holds the fakes that two test targets share. Use Swift Testing (`import Testing`, `@Test`, `#expect`). Every test suite has the name that its task uses in `--filter`. The workflow `.github/workflows/swift.yml` builds and tests on a hosted Mac as soon as `Package.swift` exists. Refs: REQ-RES-001
  ```swift
  // swift-tools-version: 6.2
  import PackageDescription
  let package = Package(
      name: "SwarmIsland",
      platforms: [.macOS("27.0")],
      targets: [
          .target(name: "SwarmIslandCore"),
          .target(name: "SwarmIslandSystem", dependencies: ["SwarmIslandCore"]),
          .executableTarget(name: "SwarmIslandApp", dependencies: ["SwarmIslandCore", "SwarmIslandSystem"]),
          .target(
              name: "SwarmIslandTestSupport", dependencies: ["SwarmIslandCore"], path: "Tests/SwarmIslandTestSupport"),
          .testTarget(name: "SwarmIslandCoreTests", dependencies: ["SwarmIslandCore", "SwarmIslandTestSupport"]),
          .testTarget(name: "SwarmIslandSystemTests", dependencies: ["SwarmIslandSystem"]),
          .testTarget(name: "SwarmIslandAppTests", dependencies: ["SwarmIslandApp", "SwarmIslandTestSupport"]),
      ],
      swiftLanguageModes: [.v6]
  )
  ```
- D2 **Time and the single deadline.** `Sources/SwarmIslandCore/Time.swift` holds the protocols. `Sources/SwarmIslandSystem/SystemTime.swift` holds the real versions. `Tests/SwarmIslandTestSupport/FakeTime.swift` holds the fake, which fires due work when the test calls `advance(by:)`. No other file may read the clock or start a timer. The only exception is a time limit for one running operation of an adapter, which ends with that operation. `WakeScheduler` holds at most one deadline. `set(nil)` cancels it. The real version runs one `Task` that sleeps on `ContinuousClock`, because that clock continues while the Mac sleeps. Use a tolerance of 20 ms for a wait below 10 s and 500 ms for a longer wait. Refs: REQ-RES-001
  ```swift
  public protocol TimeSource: Sendable { var now: Date { get } }
  @MainActor public protocol WakeScheduler: AnyObject {
      /// Replaces the pending deadline. Calls `fire` once at `date`, or at once when `date` is in the past.
      func set(_ date: Date?, fire: @escaping @MainActor () -> Void)
  }
  ```
- D3 **State, event, effect.** Core owns three types: `IslandState` (a struct, `Equatable`, `Sendable`), `IslandEvent` and `IslandEffect` (enums, `Equatable`, `Sendable`). `IslandReducer.reduce(_ state: inout IslandState, _ event: IslandEvent, now: Date) -> [IslandEffect]` is a pure function without `async`. It first settles everything that is due at `now`, then applies the event. `IslandReducer.nextDeadline(_ state: IslandState) -> Date?` returns the earliest pending date or nil. A later feature adds one nested struct to the state, one nested enum case to the event, and its own file `<Feature>Reducer.swift`. Refs: REQ-UI-001, REQ-RES-001
  ```swift
  public enum Screen: String, Equatable, Sendable { case home }
  public enum Presentation: Equatable, Sendable { case closed, peek, open(Screen) }
  public struct IslandState: Equatable, Sendable {
      public var presentation: Presentation = .closed
      public var pointerInside = false
      public var hoverDeadline: Date?
      public var ignoresHoverUntilExit = false
      public var isLocked = false
      public var awaitingSystemPrompt = false
      public var settings = IslandSettings()
  }
  public enum IslandEvent: Equatable, Sendable {
      case pointerEntered, pointerExited, clicked, shortcut, escape, back
      case lostKeyboard, show(Screen), deadline
      case locked, unlocked, displayChanged, clockChanged
      case settingsChanged(IslandSettings)
  }
  public enum IslandEffect: Equatable, Sendable {
      case takeKeyboard, returnKeyboard, saveSettings(IslandSettings), announce(String)
  }
  ```
- D4 **Rules of the reducer.** `pointerEntered` and `pointerExited` always set `pointerInside`. Then apply this table. An event that has no row for the present state changes nothing else. Closing always means: `presentation = .closed`, `hoverDeadline = nil`, `ignoresHoverUntilExit = pointerInside`, and the effect `returnKeyboard` only when the state was `open`. Refs: REQ-UI-001, REQ-UI-006, REQ-UI-007
  | Event | State | Result |
  | --- | --- | --- |
  | `pointerEntered` | closed, not locked, hover not ignored | `hoverDeadline = now + 0.180` |
  | `pointerExited` | closed or Peek | clear the deadline and `ignoresHoverUntilExit`, close Peek |
  | `deadline` at or after `hoverDeadline` | closed | Peek, clear the deadline |
  | `clicked` or `shortcut` | closed or Peek, not locked | open Home, effect `takeKeyboard` |
  | `shortcut` | open | close |
  | `escape` | Peek or open | close |
  | `back` | open, a screen other than Home | open Home |
  | `lostKeyboard` | open | close, unless `awaitingSystemPrompt` is true |
  | `locked` | any | close, then `isLocked = true` |
  | `unlocked` | any | `isLocked = false`, stay closed |
  | `displayChanged` | any | close |
  | `clockChanged` | any | settle only |
  | `settingsChanged` | any, with different settings | store them, effect `saveSettings` |
- D5 **Store.** `Sources/SwarmIslandApp/IslandStore.swift` has the only mutable copy of the state. `send` reads the time, reduces, assigns the state only if it changed, runs the effects through one injected closure and sets the one deadline from `nextDeadline`. A view reads `store.state` and calls `store.send`. It never changes the state in another way. `WorkCounter` in the same file counts deadlines set, effects run and state assignments, so that a test can prove silence. It is a plain struct with three integers and costs nothing in Release. Refs: REQ-RES-001
  ```swift
  @MainActor @Observable final class IslandStore {
      private(set) var state: IslandState
      private(set) var work = WorkCounter()
      init(state: IslandState, time: any TimeSource, scheduler: any WakeScheduler, perform: @escaping @MainActor (IslandEffect) -> Void)
      func send(_ event: IslandEvent)
  }
  ```
- D6 **Mode and size.** `Sources/SwarmIslandCore/Layout.swift` derives what the panel draws. `IslandMode` has the cases `idle`, `compact`, `peek`, `open`. Later changes add `message`, `hud` and `drop`. This change never produces `compact`, because no activity exists yet. Widths are in points. Clamp every width to the screen width minus 24. Refs: REQ-UI-001, REQ-UI-003
  | Mode | Width | Height | Bottom corner radius |
  | --- | --- | --- | --- |
  | `idle` | camera width | camera height | 10 |
  | `compact` | camera width + 2 × side, where side is 52, or 64 with Larger text | camera height | 10 |
  | `peek` | 360 | content | 22 |
  | `open` | 520 | content, at most the screen height minus 46 | 26 |
  At the camera, `peek` and `open` also have a concave corner with a radius of 10 at each end of the top edge. So their window is 10 points wider on each side than the table says. Below the menu bar they have no concave corner.
  The panel frame is centered on the camera. Its top edge is the top edge of the screen. Below 300 points of screen width beside the camera, use the menu bar.
- D7 **Screen geometry.** `Sources/SwarmIslandCore/DisplayGeometry.swift` has the value type and the pure function. `Sources/SwarmIslandSystem/Displays.swift` reads `NSScreen`. A screen has a camera housing only when `safeAreaInsets.top > 0` and both `auxiliaryTopLeftArea` and `auxiliaryTopRightArea` are present. The camera rectangle lies between these two areas and has the height of the top inset. In every other case `camera` is nil and the menu bar takes over. Pick the built-in screen when several screens have a camera. Test a camera width of 180 and 200, a scaled resolution, a second screen to the left with a negative origin, and one missing area. Refs: REQ-UI-003
  ```swift
  public struct DisplayGeometry: Equatable, Sendable {
      public var screen: CGRect
      public var camera: CGRect?
  }
  public func cameraRect(screen: CGRect, topInset: CGFloat, left: CGRect?, right: CGRect?) -> CGRect?
  ```
- D8 **Panel window.** `Sources/SwarmIslandApp/IslandPanel.swift` is one `NSPanel` for the whole life of the app. Style mask: `.borderless`, `.nonactivatingPanel`. Set `isFloatingPanel = true`, `hidesOnDeactivate = false`, `isOpaque = false`, `backgroundColor = .clear`, `hasShadow = false`, `isMovable = false`, `level = NSWindow.Level(rawValue: NSWindow.Level.mainMenu.rawValue + 1)`, `collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenAuxiliary]`. The content is one `NSHostingView`. Do not set `ignoresMouseEvents`. The window is as small as its mode, so that it never covers another app. To grow, set the larger frame first and then animate the black shape. To shrink, animate the shape and then set the smaller frame. `PanelPresenter` observes the store with `withObservationTracking` and does this work. An `NSTrackingArea` with `.activeAlways` and `.mouseEnteredAndExited` sends the pointer events. Refs: REQ-UI-001, REQ-UI-003
- D9 **Keyboard ownership.** `IslandPanel.canBecomeKey` returns `allowsKeyboard`, which is false except while the island is open. `takeKeyboard` sets it to true and calls `makeKeyAndOrderFront(nil)`. Never call `NSApp.activate()` for the island. The panel style keeps the previous app active, so that app gets the keyboard back when the panel gives it up. `returnKeyboard` sets `allowsKeyboard` to false, calls `orderOut(nil)` and `orderFrontRegardless()` inside one `CATransaction`. `windowDidResignKey` sends `lostKeyboard`. On open, focus goes to the first control of the screen. Escape sends `escape`. ⌘[ sends `back`. Tab, Shift Tab, arrows, Space and Return work as usual in macOS. If a device check shows a flicker on close, use two panels. The first one never takes the keyboard and draws the closed states. The second one draws the open state. Record that choice in the verification file. Refs: REQ-UI-006
- D10 **Shortcut.** `Sources/SwarmIslandSystem/Shortcut.swift` wraps the Carbon functions `RegisterEventHotKey` and `UnregisterEventHotKey`. They need no permission and send an event only when the user presses the keys. Do not use a global event monitor or Accessibility access. Key code 49 is Space. The two choices are ⌥Space (`optionKey`, the default) and ⌃⌥Space (`controlKey | optionKey`). Registration returns `.registered` or `.unavailable(OSStatus)`. Put the Carbon calls behind the protocol `HotKeyRegistering`, so that a test can simulate a refusal. Unregister before a new registration and on quit. Refs: REQ-UI-006
- D11 **Look.** `Sources/SwarmIslandApp/Theme.swift` holds every color, font size and duration. No other file may contain a number for them. Store each color as a hex number, so that a test can compute its contrast. The island is opaque black in light and dark mode, because it extends the camera housing. Use the system font. Larger text multiplies each size by 1.2. Refs: REQ-UI-009
  | Token | Value | Use |
  | --- | --- | --- |
  | `background` | `#000000` | island |
  | `raised`, `hover` | `#1C1C1E`, `#2C2C2E` | tiles and rows, pointer over them |
  | `border`, `hairline` | `#636366`, `#2C2C2E` | buttons, lines. With Increase Contrast, `border` is `#8E8E93` |
  | `text`, `secondary` | `#F5F5F7`, `#A8A8AE` | titles, second line |
  | `attention`, `done`, `failed` | `#FFB340`, `#63D978`, `#FF8A80` | always with a symbol or a word |
  | `meeting`, `focusRing` | `#6CB4FF`, `#4DA3FF` | calendar symbol, 2 point outline |
  | `primary` | `#0071E3` with `#FFFFFF` text | at most one button per screen |
  | `title`, `row`, `button`, `tile`, `detail`, `caption` | 15, 14.5, 13.5, 13, 12.5, 11.5 points | `title`, `row` and `tile` are semibold |
  | `openMotion`, `closeMotion` | 160 ms ease out, 120 ms ease in | no motion with Reduce Motion |
  Buttons are capsules, 32 points high, with 13 points of side padding. A row is at least 48 points high with a radius of 14. The content of an open screen has 18 points of side padding and 16 at the bottom.
- D12 **Views.** `IslandView.swift` draws the black shape and picks the content for the mode. `HomeView.swift` shows one row with a check mark, "Nothing needs you" and "Your next meeting and requests appear here", then the tile grid. This change has one tile, Settings. `PeekView.swift` shows "SwarmIsland" and "Click to open Home". A screen other than Home has a Back button in the band beside the camera, with the name of the parent screen when it fits. Each view takes values and closures. It does not import SwarmIslandSystem. Refs: REQ-UI-001, REQ-UI-009
- D13 **Images for review.** `Tests/SwarmIslandAppTests/SnapshotTests.swift` renders each scene from `Sources/SwarmIslandApp/Scenes.swift` with `NSHostingView` and `cacheDisplay(in:to:)` at scale 2. Create `NSApplication.shared` first, because CI has no running app. The test writes `.build/snapshots/<scene>.png` and checks the width from D6. It compares no pixels. Whoever changes a view opens the image and compares it with the prototype. Wrap `Scenes.swift` in `#if DEBUG`. Start with the scenes `idle`, `peek`, `home-empty` and `home-empty-large`. Refs: REQ-UI-009
- D14 **System events.** `Sources/SwarmIslandSystem/SystemEvents.swift` subscribes once and turns each notification into an `IslandEvent`. `stop()` removes every subscription. The lock names are not documented by Apple, so a missing notification must not break anything else: the two `NSWorkspace` events below also hide the content. Refs: REQ-UI-003, REQ-UI-007, REQ-RES-001
  | Source | Notification | Event |
  | --- | --- | --- |
  | `DistributedNotificationCenter` | `com.apple.screenIsLocked`, `com.apple.screenIsUnlocked` | `locked`, `unlocked` |
  | `NSWorkspace` center | `sessionDidResignActiveNotification`, `sessionDidBecomeActiveNotification` | `locked`, `unlocked` |
  | `NSWorkspace` center | `didWakeNotification` | `clockChanged` |
  | default center | `NSApplication.didChangeScreenParametersNotification` | `displayChanged` |
  | default center | `.NSSystemClockDidChange` | `clockChanged` |
- D15 **Menu bar.** `Sources/SwarmIslandApp/MenuBarItem.swift` has one `NSStatusItem` with the template symbol `rectangle.topthird.inset.filled` and the accessibility label "SwarmIsland". A left click sends `clicked`. A right click or a Control click opens an `NSMenu` with Settings…, Private mode, Quiet mode and Quit SwarmIsland. The two modes show a check mark. Without a camera housing, the same panel opens with its top edge 4 points below the menu bar. It is centered on the entry and moved inside the screen. In that case all four corners are round and nothing is visible while the island is closed. Refs: REQ-UI-008
- D16 **Settings.** `IslandSettings` is a `Codable` struct in Core. `SettingsStore` in System saves it as JSON under the key `settings.v1` in `UserDefaults`. A failed decode returns the defaults. Later changes add properties with a default value and decode a missing key as that default. `SettingsWindow.swift` is a normal window with the tabs General and Privacy. It may activate the app. Open at login uses `SMAppService.mainApp` and reads its `status` when the window opens. It is not part of the stored struct. Refs: REQ-UI-010, REQ-UI-007
  ```swift
  public struct IslandSettings: Codable, Equatable, Sendable {
      public enum ShortcutChoice: String, Codable, Sendable { case optionSpace, controlOptionSpace }
      public enum Placement: String, Codable, Sendable { case automatic, menuBar }
      public var shortcut = ShortcutChoice.optionSpace
      public var placement = Placement.automatic
      public var largerText = false
      public var privateMode = false
      public var quietMode = false
  }
  ```
- D17 **App bundle.** `Support/Info.plist` has the bundle ID `io.github.sonqh.SwarmIsland`, `LSUIElement` true, `LSMinimumSystemVersion` 27.0 and version 0.1.0. `scripts/app.sh` runs `swift build -c release --arch arm64`, builds `dist/SwarmIsland.app` from the binary and the plist, and signs it with `codesign --force --options runtime --sign "${SIGN_IDENTITY:--}"`. The binary in the bundle is named `SwarmIsland`. `--run` opens the result. `--check` runs `codesign --verify --strict` and `plutil -lint`, starts the app, waits 3 seconds, checks that it still runs and quits it. An ad hoc signature changes with every build, so macOS forgets a calendar permission each time. Set `SIGN_IDENTITY` to an Apple Development certificate to keep it. Without Swift on the machine, `--check` calls `node scripts/hosted-mac.mjs step "Check the app"`. Ignore `dist/` in Git. Refs: REQ-UI-008
- D18 **Drive the real app.** An agent needs a way to use the app as a person does. `Benchmarks/drive.swift` runs with `swift Benchmarks/drive.swift <command>` and is never part of the app. It acts only on the process whose binary lies in `dist/SwarmIsland.app` of this checkout. It needs the macOS permissions Accessibility and Screen Recording for the terminal that runs it. The owner gives them by hand, and the app itself never asks for them. Refs: REQ-UI-006, REQ-UI-009
  | Command | Effect |
  | --- | --- |
  | `doctor` | Print the process ID, the version, the visible windows of the app and both permissions. Exit 1 if one is missing. |
  | `tree` | Print role, label, value, frame and focus of each accessibility element of the app as JSON |
  | `hover`, `leave` | Move the pointer to the closed island or 200 points below it |
  | `click <label>` | Click the center of the one element with this label. Exit 1 for no match or several. |
  | `key <name>` | Press `escape`, `return`, `tab`, `up`, `down`, `back` or `shortcut` |
  | `type <text>` | Type into the front window. Refuse if the front app is not TextEdit. |
  | `shot <file>` | Save an image of the panel window only, never of the whole screen |
  A step is a real pointer or key event with `CGEvent`. It never calls an accessibility action, because that would skip the path of the user. The skill `.claude/skills/verify-app/SKILL.md` has the sections Open, Doctor, Drive, Evidence and Cleanup. Its folder `features/` has one file for each feature. The file says what the feature is, how a user reaches it and which commands drive it. It also names the state that proves it and the known traps. Evidence goes to `Benchmarks/local/verify/`, which Git ignores. Cleanup quits only the process of this run and keeps the evidence.

## Risks / Trade-offs

- A new MacBook Pro has a Dynamic Island. Until someone tests that model, Settings offers the menu bar and the geometry rule sends an unknown screen there.
- In a full screen Space the menu bar and the camera area are black. The device check records what the user sees there. If the closed island covers content, remove `.fullScreenAuxiliary` while it is closed.
- Two notifications for the lock state are undocumented. Two documented events cover user switching, but not every lock.

## Open Questions

None. A wrong assumption about macOS shows in task 3.3 and returns to the owner with the evidence.
