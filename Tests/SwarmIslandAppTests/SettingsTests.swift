import AppKit
import Carbon.HIToolbox
import SwarmIslandCore
import Synchronization
import Testing

@testable import SwarmIslandApp
@testable import SwarmIslandSystem

@MainActor
private final class FakeDisplays: DisplayReading {
    var screen = CGRect(x: 0, y: 0, width: 1024, height: 768)
    var camera = CGRect(x: 412, y: 736, width: 200, height: 32)

    func geometry() -> DisplayGeometry? {
        DisplayGeometry(screen: screen, camera: camera)
    }
}

@MainActor
private final class FakeHotKeys: HotKeyRegistering {
    /// The keys that another app owns.
    var taken: [HotKey] = []
    var refusal = OSStatus(eventHotKeyExistsErr)
    private(set) var current: HotKey?
    private(set) var registrations = 0

    func register(_ key: HotKey, pressed: @escaping @MainActor () -> Void) -> OSStatus {
        registrations += 1
        guard !taken.contains(key) else { return refusal }
        current = key
        return noErr
    }

    func unregister() { current = nil }
}

@MainActor
private final class FakeLoginItem: LoginItemService {
    var state = LoginItemState.off
    private(set) var opened = 0

    func register() throws { state = .needsApproval }
    func unregister() throws { state = .off }
    func openSystemSettings() { opened += 1 }
}

/// The user gives the access when the app asks for it, or later with `answer()`.
private final class FakeCalendar: CalendarSource, Sendable {
    let isGranted = Mutex(false)
    let answersLater = Mutex(false)
    let requests = Mutex(0)
    private let question = Mutex<(@Sendable () -> Void)?>(nil)
    let reads = Mutex(0)

    func access() -> CalendarAccess { isGranted.withLock { $0 } ? .granted : .undecided }

    func requestAccess(completion: @escaping @Sendable () -> Void) {
        requests.withLock { $0 += 1 }
        question.withLock { $0 = completion }
        if !answersLater.withLock({ $0 }) { answer() }
    }

    func answer() {
        isGranted.withLock { $0 = true }
        question.withLock { $0 }?()
    }

    func entries(in range: DateInterval) -> [CalendarEntry] {
        reads.withLock { $0 += 1 }
        let start = Date.now
        return [CalendarEntry(id: "a", title: "Review", start: start, end: start.addingTimeInterval(1800))]
    }
}

@MainActor
private final class FrontApp {
    var id: pid_t = 1
}

/// The whole app with a Mac that the test controls.
@MainActor
private final class Harness {
    let name = "SettingsTests.\(UUID().uuidString)"
    let defaults: UserDefaults
    let displays = FakeDisplays()
    let keys = FakeHotKeys()
    let loginItem = FakeLoginItem()
    let calendar = FakeCalendar()
    let front = FrontApp()
    let notifications = NotificationCenter()
    private(set) var app: AppDelegate

    init(
        taken: [HotKey] = [], refusal: OSStatus = OSStatus(eventHotKeyExistsErr),
        isCalendarGranted: Bool = false
    ) throws {
        calendar.isGranted.withLock { $0 = isCalendarGranted }
        _ = NSApplication.shared  // CI has no running app.
        NSApp.setActivationPolicy(.accessory)
        defaults = try #require(UserDefaults(suiteName: name))
        keys.taken = taken
        keys.refusal = refusal
        app = AppDelegate(
            settingsStore: SettingsStore(defaults: defaults), displays: displays, hotKeys: keys,
            loginItem: loginItem, calendar: CalendarReader(source: calendar, calendar: .current),
            frontApp: { [front] in front.id }, notifications: notifications)
        app.start()
    }

    func restart() {
        app.stop()
        app = AppDelegate(
            settingsStore: SettingsStore(defaults: defaults), displays: displays, hotKeys: keys,
            loginItem: loginItem, calendar: CalendarReader(source: calendar, calendar: .current),
            frontApp: { [front] in front.id }, notifications: notifications)
        app.start()
    }

    func stop() {
        app.stop()
        defaults.removePersistentDomain(forName: name)
    }
}

private let lockScreen = "com.apple.loginwindow"

/// The process that shows the questions of macOS.
final class QuestionApp: NSRunningApplication {
    override var bundleIdentifier: String? { "com.apple.UserNotificationCenter" }
    override var processIdentifier: pid_t { -3 }
}

/// Tells the app that macOS made `app` active.
@MainActor
private func activated(_ app: NSRunningApplication) {
    NSWorkspace.shared.notificationCenter.post(
        name: NSWorkspace.didActivateApplicationNotification, object: nil,
        userInfo: [NSWorkspace.applicationUserInfoKey: app])
}

extension WindowTests {
    @MainActor @Suite(.serialized)
    struct SettingsTests {
        // Covers: REQ-UI-010
        @Test func aChangeTakesEffectAtOnceAndSurvivesARestart() throws {
            let harness = try Harness()
            defer { harness.stop() }
            var settings = harness.app.settingsWindow.content.settings
            settings.largerText = true
            settings.shortcut = .controlOptionSpace

            harness.app.settingsWindow.content.onChange(settings)

            #expect(harness.app.settingsWindow.content.settings == settings)
            #expect(harness.keys.current == HotKey(.controlOptionSpace))

            harness.restart()

            #expect(harness.app.store.state.settings == settings)
            #expect(harness.keys.current == HotKey(.controlOptionSpace))
        }

        // Covers: REQ-UI-010
        @Test func anotherSettingDoesNotRegisterTheShortcutAgain() throws {
            let harness = try Harness()
            defer { harness.stop() }
            var settings = IslandSettings()
            settings.quietMode = true

            harness.app.settingsWindow.content.onChange(settings)

            #expect(harness.app.store.state.settings.quietMode)
            #expect(harness.keys.registrations == 1)
        }

        // Covers: SCN-UI-006-3
        @Test func aShortcutInUseIsNamedAndTheOtherOneSolvesIt() throws {
            let harness = try Harness(taken: [HotKey(.optionSpace)])
            defer { harness.stop() }
            let window = harness.app.settingsWindow
            #expect(window.content.conflict?.title == "Another app uses ⌥ Space")

            harness.app.menuBarItem.click(nil)
            #expect(harness.app.store.state.presentation == .open(.home))

            window.content.useOtherShortcut()

            #expect(window.content.settings.shortcut == .controlOptionSpace)
            #expect(window.content.conflict == nil)
            #expect(harness.keys.current == HotKey(.controlOptionSpace))
        }

        // Covers: REQ-UI-010
        @Test func anotherErrorBlamesNoApp() throws {
            let harness = try Harness(taken: [HotKey(.optionSpace)], refusal: OSStatus(paramErr))
            defer { harness.stop() }

            #expect(harness.app.settingsWindow.content.conflict?.title == "macOS did not accept ⌥ Space")
        }

        // Covers: SCN-UI-006-3
        @Test func theMenuOpensSettingsAndTriesARefusedShortcutAgain() throws {
            let harness = try Harness(taken: [HotKey(.optionSpace)])
            defer { harness.stop() }
            harness.keys.taken = []

            let menu = harness.app.menuBarItem.menu()
            menu.performActionForItem(at: menu.indexOfItem(withTitle: "Settings…"))

            #expect(harness.app.settingsWindow.window.isVisible)
            #expect(harness.app.settingsWindow.content.conflict == nil)
            #expect(harness.keys.current == HotKey(.optionSpace))
        }

        // Covers: SCN-UI-010-2
        @Test func theWindowShowsTheLoginItemOfMacOSEachTimeItOpens() throws {
            let harness = try Harness()
            defer { harness.stop() }
            let window = harness.app.settingsWindow
            window.show()
            #expect(window.window.isVisible)
            #expect(window.content.loginItem == .off)

            window.content.onLoginItem(true)
            #expect(window.content.loginItem == .needsApproval)
            window.content.onOpenLoginItems()
            #expect(harness.loginItem.opened == 1)

            harness.loginItem.state = .on
            window.show()
            #expect(window.content.loginItem == .on)
        }

        // Covers: SCN-UI-010-2
        @Test func theDrawnWindowFollowsAnApprovalInLoginItems() async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let window = harness.app.settingsWindow
            window.show()
            let view = try #require(window.window.contentViewController?.view)
            let usual = view.fittingSize.height

            window.content.onLoginItem(true)
            await wait(until: { view.fittingSize.height > usual })
            #expect(view.fittingSize.height > usual)

            harness.loginItem.state = .on
            window.windowDidBecomeKey(Notification(name: NSWindow.didBecomeKeyNotification))
            await wait(until: { view.fittingSize.height == usual })
            #expect(view.fittingSize.height == usual)
            #expect(window.content.loginItem == .on)
        }

        // Covers: REQ-UI-010
        @Test func theLastOtherAppGetsTheKeyboardBack() throws {
            let harness = try Harness()
            defer { harness.stop() }
            let window = harness.app.settingsWindow
            window.show()
            // Closing really activates the last app, so the test ends with the first one again.
            let previous = window.previousApp
            defer { if let previous { activated(previous) } }
            let other = try #require(
                NSWorkspace.shared.runningApplications.first {
                    $0 != .current && $0 != previous && $0.activationPolicy != .prohibited
                        && $0.bundleIdentifier != lockScreen
                })

            activated(other)
            activated(.current)

            #expect(window.previousApp == other)
        }

        // The user locks the Mac while Settings is open. After the unlock the lock screen hears no keys.
        // Covers: REQ-UI-010
        @Test func theLockScreenNeverGetsTheKeyboardBack() throws {
            let harness = try Harness()
            defer { harness.stop() }
            let window = harness.app.settingsWindow
            window.show()
            let previous = window.previousApp
            let lock = try #require(
                NSRunningApplication.runningApplications(withBundleIdentifier: lockScreen).first)
            #expect(previous != lock)

            activated(lock)
            activated(.current)

            #expect(window.previousApp == previous)
        }

        // Covers: REQ-UI-010
        // Stopped: AppDelegate, SettingsWindow
        @Test func afterStopNothingRegistersOrOpens() throws {
            let harness = try Harness()
            harness.app.stop()
            defer { harness.stop() }
            var settings = IslandSettings()
            settings.shortcut = .controlOptionSpace

            harness.app.settingsWindow.content.onChange(settings)
            harness.app.presenter.onSettings()
            harness.app.settingsWindow.show()

            #expect(harness.keys.current == nil)
            #expect(!harness.app.settingsWindow.window.isVisible)
        }

        // Covers: REQ-UI-006
        @Test func settingsTakesTheKeyboardFromTheIslandAndGivesItBack() async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let previous = NSWorkspace.shared.frontmostApplication?.processIdentifier
            let own = NSRunningApplication.current.processIdentifier
            harness.app.store.send(.clicked)
            #expect(harness.app.panel.isKeyWindow)

            harness.app.presenter.onSettings()

            let window = harness.app.settingsWindow.window
            #expect(!harness.app.panel.isKeyWindow)
            // Nobody clicked, as after the shortcut and Return.
            await wait(until: { NSRunningApplication.current.isActive })
            #expect(NSRunningApplication.current.isActive)
            // Not `window.isKeyWindow`: the tests have no event loop of AppKit, so no normal window gets the
            // keyboard here. Task 003/3.3 tries it on a Mac.
            #expect(window.isVisible)
            #expect(harness.app.store.state.presentation == .closed)
            #expect(harness.app.panel.isVisible)

            window.performClose(nil)

            #expect(!window.isVisible)
            await wait(until: { NSWorkspace.shared.frontmostApplication?.processIdentifier != own })
            #expect(NSWorkspace.shared.frontmostApplication?.processIdentifier == previous)
        }

        // With two screens, the keyboard can be on the other one.
        // Covers: REQ-UI-010
        @Test func settingsOpensOnTheScreenOfTheIsland() throws {
            let harness = try Harness()
            defer { harness.stop() }
            harness.displays.screen = CGRect(x: 0, y: 0, width: 900, height: 700)
            harness.displays.camera = CGRect(x: 350, y: 668, width: 200, height: 32)
            harness.notifications.post(
                name: NSApplication.didChangeScreenParametersNotification, object: nil)
            harness.app.store.send(.clicked)

            harness.app.presenter.onSettings()

            let frame = harness.app.settingsWindow.window.frame
            #expect(frame.midX == 450)
            #expect(harness.displays.screen.contains(frame))
        }

        // The camera can be on another screen than the entry in the menu bar.
        // Covers: REQ-UI-010, REQ-UI-008
        @Test(arguments: [true, false])
        func settingsOpensOnTheScreenOfTheMenuBarEntry(fromTheMenu: Bool) throws {
            let harness = try Harness()
            defer { harness.stop() }
            harness.displays.screen = CGRect(x: 0, y: 0, width: 900, height: 700)
            harness.displays.camera = CGRect(x: 350, y: 668, width: 200, height: 32)
            harness.notifications.post(
                name: NSApplication.didChangeScreenParametersNotification, object: nil)
            var settings = IslandSettings()
            settings.placement = .menuBar
            harness.app.store.send(.settingsChanged(settings))
            harness.app.presenter.update()
            let screen = try #require(harness.app.menuBarItem.anchor?.screen)
            #expect(screen != harness.displays.screen)

            if fromTheMenu {
                let menu = harness.app.menuBarItem.menu()
                menu.performActionForItem(at: menu.indexOfItem(withTitle: "Settings…"))
            } else {
                harness.app.presenter.onSettings()
            }

            #expect(harness.app.settingsWindow.window.frame.midX == screen.midX)
        }

        // The app has no menu that could offer the key.
        // Covers: REQ-UI-010
        @Test func commandWClosesTheWindow() throws {
            let harness = try Harness()
            defer { harness.stop() }
            let window = harness.app.settingsWindow
            window.show()
            let key = try #require(
                NSEvent.keyEvent(
                    with: .keyDown, location: .zero, modifierFlags: .command, timestamp: 0,
                    windowNumber: window.window.windowNumber, context: nil, characters: "w",
                    charactersIgnoringModifiers: "w", isARepeat: false, keyCode: UInt16(kVK_ANSI_W)))

            #expect(window.window.performKeyEquivalent(with: key))

            #expect(!window.window.isVisible)
        }

        // Settings is a normal window. The panel stays the only one without the app.
        // Covers: REQ-UI-010
        @Test func theWindowIsANormalOneAndClosesWithTheApp() throws {
            let harness = try Harness()
            let window = harness.app.settingsWindow
            window.show()

            #expect(window.window.styleMask.contains([.titled, .closable]))
            #expect(window.window.level == .normal)
            #expect(!window.window.isReleasedWhenClosed)
            #expect(window.window.canBecomeKey)

            harness.stop()

            #expect(!window.window.isVisible)
        }

        // Covers: REQ-UI-003
        @Test func aScreenChangeOfMacOSClosesTheIslandAndMovesThePanel() throws {
            let harness = try Harness()
            defer { harness.stop() }
            harness.app.store.send(.clicked)

            harness.displays.camera = CGRect(x: 422, y: 736, width: 180, height: 32)
            harness.notifications.post(
                name: NSApplication.didChangeScreenParametersNotification, object: nil)

            #expect(harness.app.store.state.presentation == .closed)
            #expect(harness.app.panel.frame == CGRect(x: 422, y: 736, width: 180, height: 32))
        }
    }
}

extension WindowTests {
    @MainActor @Suite(.serialized)
    struct ActivationTests {
        private let harness: Harness
        private var app: AppDelegate { harness.app }

        init() throws {
            harness = try Harness()
            app.activation.isActive = { false }
            let other = NSWorkspace.shared.runningApplications.first {
                $0 != .current && $0.bundleIdentifier != "com.apple.loginwindow"
            }
            activated(try #require(other))
        }

        /// How often the other app gets the front place when macOS makes this app active.
        private func returns() -> Int {
            var count = 0
            app.activation.activate = { _ in count += 1 }
            harness.notifications.post(name: NSApplication.didBecomeActiveNotification, object: nil)
            return count
        }

        // A file that rests on the island for a second makes this app active, on macOS 27.0.1.
        // Covers: REQ-SHELF-002, REQ-UI-006
        @Test func onlySettingsKeepsTheFrontPlace() {
            defer { harness.stop() }
            #expect(returns() == 1)

            app.settingsWindow.show()
            #expect(returns() == 0)

            // Settings is open behind the app of the user, and the user drags a file.
            app.store.send(.dragEntered(files: 1))
            #expect(returns() == 1)
        }

        // Covers: REQ-SHELF-004, REQ-UI-006
        @Test func aPromptKeepsTheFrontPlaceUntilItCloses() {
            defer { harness.stop() }
            app.menuBarItem.click(nil)
            app.store.send(.promptOpened)
            #expect(returns() == 0)

            app.store.send(.promptClosed(returnsKeyboard: true))
            #expect(returns() == 1)
        }

        // Covers: REQ-SHELF-004, REQ-UI-006
        @Test(arguments: [true, false])
        func theWindowOfAServiceKeepsTheFrontPlaceUntilItEnds(isShared: Bool) {
            defer { harness.stop() }
            let service = NSSharingService(title: "Test", image: NSImage(), alternateImage: nil) {}
            let picker = NSSharingServicePicker(items: [])
            let files = app.presenter.shelfFiles
            files.sharingServicePicker(picker, didChoose: service)
            files.sharingServicePicker(picker, didChoose: nil)
            #expect(returns() == 0)

            var count = 0
            app.activation.activate = { _ in count += 1 }
            app.activation.isActive = { true }
            if isShared {
                files.sharingService(service, didShareItems: [])
            } else {
                files.sharingService(service, didFailToShareItems: [], error: CocoaError(.userCancelled))
            }
            #expect(count == 1)

            app.activation.isActive = { false }
            #expect(returns() == 1)
        }

        // Covers: REQ-SHELF-001, REQ-UI-006
        @Test(arguments: [true, false])
        func theOpenPanelGivesBackOnlyWhatItTook(wasActive: Bool) async {
            defer { harness.stop() }
            var count = 0
            app.activation.activate = { _ in count += 1 }
            app.activation.isActive = { wasActive }
            app.menuBarItem.click(nil)
            app.presenter.shelfFiles.chooseURLs = { [app] in
                app.activation.isActive = { true }
                return []
            }

            app.presenter.shelfFiles.choose()
            await wait { !app.store.state.awaitingSystemPrompt }

            #expect(count == (wasActive ? 0 : 1))
        }
    }
}

extension WindowTests {
    @MainActor @Suite(.serialized)
    struct CalendarReaderTests {
        // Covers: SCN-MEET-001-2, REQ-MEET-001
        @Test func theAppAsksOnlyAfterTheClickAndThenReads() async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let store = harness.app.store
            harness.app.menuBarItem.click(nil)
            await wait(until: { !store.state.calendarReads.isRunning })
            #expect(harness.calendar.requests.withLock { $0 } == 0)
            #expect(harness.calendar.reads.withLock { $0 } == 0)

            store.send(.meetings(.ask))
            // The second read waits until one second after the first one.
            await wait(until: { !store.state.meetings.isEmpty }, turns: 1000)

            #expect(store.state.meetings.map(\.title) == ["Review"])
            #expect(harness.calendar.requests.withLock { $0 } == 1)
            #expect(harness.calendar.reads.withLock { $0 } == 1)
            #expect(!store.state.awaitingSystemPrompt)
            #expect(store.state.presentation == .open(.home))
        }

        // Covers: REQ-MEET-004
        @Test func aLaterStartReadsWithoutAQuestion() async throws {
            let harness = try Harness(isCalendarGranted: true)
            defer { harness.stop() }
            let store = harness.app.store

            await wait(until: { !store.state.meetings.isEmpty })

            #expect(store.state.calendarAccess == .granted)
            #expect(harness.calendar.reads.withLock { $0 } == 1)
            #expect(harness.calendar.requests.withLock { $0 } == 0)
        }

        // Covers: REQ-UI-003
        @Test func anAnswerAfterAChangeOfTheAppTakesNoKeyboard() async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let store = harness.app.store
            harness.calendar.answersLater.withLock { $0 = true }
            harness.app.menuBarItem.click(nil)
            store.send(.meetings(.ask))
            await wait(until: { harness.calendar.requests.withLock { $0 } == 1 })

            harness.front.id = 2
            harness.calendar.answer()
            await wait(until: { !store.state.awaitingSystemPrompt })

            #expect(store.state.presentation == .closed)
        }

        // On the hosted Mac the question was still in front in 9 of 26 answers.
        // Covers: REQ-UI-003, REQ-MEET-001
        @Test(arguments: [true, false])
        func theIslandWaitsUntilTheQuestionIsGone(isSameApp: Bool) async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let store = harness.app.store
            let other = try #require(
                NSWorkspace.shared.runningApplications.first {
                    $0 != .current && $0.bundleIdentifier != lockScreen
                })
            harness.front.id = isSameApp ? other.processIdentifier : -2
            harness.calendar.answersLater.withLock { $0 = true }
            harness.app.menuBarItem.click(nil)
            store.send(.meetings(.ask))
            await wait(until: { harness.calendar.requests.withLock { $0 } == 1 })

            let question = QuestionApp()
            harness.front.id = -3
            harness.app.activation.current = { question }
            harness.calendar.answer()
            await wait(until: { store.state.calendarAccess == .granted })
            #expect(store.state.presentation == .open(.home))
            activated(question)
            #expect(store.state.awaitingSystemPrompt)

            activated(other)

            #expect(!store.state.awaitingSystemPrompt)
            #expect(store.state.presentation == (isSameApp ? .open(.home) : .closed))
        }

        // Covers: REQ-UI-003
        @Test func anOldQuestionDoesNotEndTheNextPrompt() async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let store = harness.app.store
            harness.calendar.answersLater.withLock { $0 = true }
            harness.app.menuBarItem.click(nil)
            store.send(.meetings(.ask))
            await wait(until: { harness.calendar.requests.withLock { $0 } == 1 })
            let question = QuestionApp()
            harness.app.activation.current = { question }
            harness.calendar.answer()
            await wait(until: { store.state.calendarAccess == .granted })

            store.send(.escape)
            harness.app.menuBarItem.click(nil)
            store.send(.promptOpened)
            activated(try #require(NSWorkspace.shared.runningApplications.first { $0 != .current }))

            #expect(store.state.awaitingSystemPrompt)
            #expect(store.state.presentation == .open(.home))
        }

        // Covers: REQ-MEET-001
        @Test func aLateAnswerDoesNotEndAnotherPrompt() async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let store = harness.app.store
            harness.calendar.answersLater.withLock { $0 = true }
            harness.app.menuBarItem.click(nil)
            store.send(.meetings(.ask))
            await wait(until: { harness.calendar.requests.withLock { $0 } == 1 })
            store.send(.escape)
            harness.app.menuBarItem.click(nil)
            store.send(.promptOpened)

            harness.calendar.answer()
            await wait(until: { store.state.calendarAccess == .granted })

            #expect(store.state.calendarAccess == .granted)
            #expect(store.state.awaitingSystemPrompt)
        }
    }
}
