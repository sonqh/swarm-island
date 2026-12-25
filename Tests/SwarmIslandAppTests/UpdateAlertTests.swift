import AppKit
import SwarmIslandCore
import SwarmIslandTestSupport
import Testing

@testable import SwarmIslandApp
@testable import SwarmIslandSystem

private let page = URL(filePath: "/made-up/releases/tag/v0.10.0")
private let newer = UpdateResult.available(version: "0.10.0", page: page)

@MainActor
private struct NoScreen: DisplayReading {
    func geometry() -> DisplayGeometry? { nil }
}

@MainActor
private final class NoHotKeys: HotKeyRegistering {
    func register(_ key: HotKey, pressed: @escaping @MainActor () -> Void) -> OSStatus { noErr }
    func unregister() {}
}

@MainActor
private final class NoLoginItem: LoginItemService {
    let state = LoginItemState.off
    func register() throws {}
    func unregister() throws {}
    func openSystemSettings() {}
}

private final class NoCalendar: CalendarSource, Sendable {
    func access() -> CalendarAccess { .undecided }
    func requestAccess(completion: @escaping @Sendable () -> Void) { completion() }
    func entries(in range: DateInterval) -> [CalendarEntry] { [] }
}

/// The answer of GitHub comes when the test says so.
@MainActor
private final class FakeRelease {
    private(set) var checks = 0
    private(set) var wasCancelled = false
    private var waiting: [CheckedContinuation<UpdateResult, Never>] = []

    func check() async -> UpdateResult {
        checks += 1
        let result = await withCheckedContinuation { waiting.append($0) }
        wasCancelled = Task.isCancelled
        return result
    }

    func answer(_ result: UpdateResult) {
        let open = waiting
        waiting = []
        for one in open { one.resume(returning: result) }
    }
}

/// Stands in for the real alert. It is open while `show` runs.
@MainActor
private final class FakeAlerts {
    private(set) var messages: [String] = []
    private(set) var buttons: [[String]] = []
    private(set) var tookKeyboard: [Bool] = []
    var answer = NSApplication.ModalResponse.alertSecondButtonReturn
    var whileOpen: @MainActor () -> Void = {}
    /// Set by a task that a test starts while the alert is open.
    var otherTaskRan = false

    func show(_ alert: NSAlert, takesKeyboard: Bool) -> NSApplication.ModalResponse {
        tookKeyboard.append(takesKeyboard)
        messages.append(alert.messageText)
        buttons.append(alert.buttons.map(\.title))
        whileOpen()
        return answer
    }
}

/// What the app asks of macOS.
@MainActor
private final class FakeMac {
    var front: pid_t? = 1
    var pageOpens = true
    var opened: [URL] = []

    func open(_ page: URL) -> Bool {
        opened.append(page)
        return pageOpens
    }
}

/// The whole app, without the network, a real alert or a browser.
@MainActor
private final class Harness {
    private let name = "UpdateAlertTests.\(UUID().uuidString)"
    private let defaults: UserDefaults
    let release = FakeRelease()
    let alerts = FakeAlerts()
    let mac = FakeMac()
    let notifications = NotificationCenter()
    let app: AppDelegate
    var opened: [URL] { mac.opened }
    /// The apps that got the front place back.
    var givenBack: [NSRunningApplication] = []
    var isActive = false

    init() throws {
        _ = NSApplication.shared  // CI has no running app.
        NSApp.setActivationPolicy(.accessory)
        defaults = try #require(UserDefaults(suiteName: name))
        app = AppDelegate(
            settingsStore: SettingsStore(defaults: defaults), displays: NoScreen(), hotKeys: NoHotKeys(),
            loginItem: NoLoginItem(), calendar: CalendarReader(source: NoCalendar(), calendar: .current),
            frontApp: { [mac] in mac.front }, notifications: notifications,
            checkForUpdates: { [release] in await release.check() },
            showAlert: { [alerts] in alerts.show($0, takesKeyboard: $1) },
            openPage: { [mac] in mac.open($0) })
        app.activation.current = { nil }
        app.activation.isActive = { [weak self] in self?.isActive ?? false }
        app.activation.activate = { [weak self] in self?.givenBack.append($0) }
        app.start()
    }

    func stop() {
        app.stop()
        release.answer(.failed)
        defaults.removePersistentDomain(forName: name)
    }

    func chooseCheck() throws {
        let menu = app.menuBarItem.menu()
        let index = menu.indexOfItem(withTitle: "Check for Updates…")
        try #require(index >= 0)
        menu.performActionForItem(at: index)
    }

    /// Chooses the menu item, answers the request and waits for the alert. `meanwhile` runs between the click
    /// and the answer.
    func check(answering result: UpdateResult, meanwhile: () -> Void = {}) async throws {
        let (checks, shown) = (release.checks, alerts.messages.count)
        try chooseCheck()
        await wait { self.release.checks > checks }
        meanwhile()
        release.answer(result)
        await wait { self.alerts.messages.count > shown }
    }

    /// Another app of the user becomes the last active one.
    func userWorksInAnotherApp() throws -> NSRunningApplication {
        let other = try #require(
            NSWorkspace.shared.runningApplications.first {
                $0 != .current && $0.bundleIdentifier != "com.apple.loginwindow"
            })
        NSWorkspace.shared.notificationCenter.post(
            name: NSWorkspace.didActivateApplicationNotification, object: nil,
            userInfo: [NSWorkspace.applicationUserInfoKey: other])
        return other
    }

    /// Time for something that must not happen.
    func rest() async { await wait(until: { false }, turns: 20) }
}

extension WindowTests {
    @MainActor @Suite(.serialized)
    struct UpdateAlertTests {
        // Covers: SCN-REL-002-1, SCN-REL-002-2
        @Test(arguments: [
            (UpdateResult.latest, "You have the latest version", ["OK"]),
            (newer, "Version 0.10.0 is available", ["Open Page", "Cancel"]),
            (UpdateResult.failed, "Could not check for updates", ["OK"]),
        ])
        func eachResultHasItsAlert(result: UpdateResult, message: String, buttons: [String]) async throws {
            let harness = try Harness()
            defer { harness.stop() }

            try await harness.check(answering: result)
            await harness.rest()

            #expect(harness.alerts.messages == [message])
            #expect(harness.alerts.buttons == [buttons])
            // No second try.
            #expect(harness.release.checks == 1)
        }

        // Covers: REQ-REL-002
        @Test(arguments: [NSApplication.ModalResponse.alertFirstButtonReturn, .alertSecondButtonReturn])
        func onlyOpenPageOpensThePage(answer: NSApplication.ModalResponse) async throws {
            let harness = try Harness()
            defer { harness.stop() }
            harness.alerts.answer = answer

            try await harness.check(answering: newer)

            #expect(harness.opened == (answer == .alertFirstButtonReturn ? [page] : []))
        }

        // The only button of this alert is OK.
        // Covers: REQ-REL-002
        @Test(arguments: [UpdateResult.latest, .failed])
        func anAlertWithoutANewVersionOpensNothing(result: UpdateResult) async throws {
            let harness = try Harness()
            defer { harness.stop() }
            harness.alerts.answer = .alertFirstButtonReturn

            try await harness.check(answering: result)

            #expect(harness.alerts.messages.count == 1)
            #expect(harness.opened.isEmpty)
        }

        // Covers: REQ-REL-002
        @Test func aSecondClickDoesNothingUntilTheAlertIsClosed() async throws {
            let harness = try Harness()
            defer { harness.stop() }
            harness.alerts.whileOpen = { try? harness.chooseCheck() }

            try harness.chooseCheck()
            try harness.chooseCheck()
            await wait { harness.release.checks > 0 }
            await harness.rest()
            #expect(harness.release.checks == 1)

            harness.release.answer(.latest)
            await wait { !harness.alerts.messages.isEmpty }
            await harness.rest()
            #expect(harness.release.checks == 1)
            #expect(harness.alerts.messages.count == 1)

            harness.alerts.whileOpen = {}
            try await harness.check(answering: .latest)
            #expect(harness.release.checks == 2)
            #expect(harness.alerts.messages.count == 2)
        }

        // Covers: REQ-REL-002
        @Test func quitCancelsTheRequestAndShowsNothing() async throws {
            let harness = try Harness()
            defer { harness.stop() }
            try harness.chooseCheck()
            await wait { harness.release.checks == 1 }

            harness.app.applicationWillTerminate(
                Notification(name: NSApplication.willTerminateNotification))
            harness.release.answer(newer)
            await wait { harness.release.wasCancelled }
            await harness.rest()

            #expect(harness.release.wasCancelled)
            #expect(harness.alerts.messages.isEmpty)
            #expect(harness.opened.isEmpty)
        }

        // Covers: SCN-REL-002-3
        @Test func onlyAClickStartsARequest() async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let workspace = NSWorkspace.shared.notificationCenter

            workspace.post(name: NSWorkspace.sessionDidResignActiveNotification, object: nil)
            #expect(harness.app.store.state.isLocked)
            workspace.post(name: NSWorkspace.sessionDidBecomeActiveNotification, object: nil)
            #expect(!harness.app.store.state.isLocked)
            workspace.post(name: NSWorkspace.didWakeNotification, object: nil)
            harness.app.menuBarItem.click(nil)
            _ = harness.app.menuBarItem.menu()
            await harness.rest()
            harness.app.stop()
            await harness.rest()

            #expect(harness.release.checks == 0)

            // The control: the same app does count a click.
            let other = try Harness()
            defer { other.stop() }
            try await other.check(answering: .latest)
            #expect(other.release.checks == 1)
        }

        // Covers: REQ-REL-002, REQ-UI-006
        @Test(arguments: [true, false])
        func theAlertKeepsTheKeyboardAndThenGivesItBack(wasActive: Bool) async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let other = try harness.userWorksInAnotherApp()
            harness.isActive = wasActive
            var givenBackWhileOpen: Int?
            harness.alerts.whileOpen = {
                harness.isActive = true
                harness.notifications.post(
                    name: NSApplication.didBecomeActiveNotification, object: nil)
                givenBackWhileOpen = harness.givenBack.count
            }

            try await harness.check(answering: .latest)
            await harness.rest()

            #expect(givenBackWhileOpen == 0)
            #expect(harness.givenBack == (wasActive ? [] : [other]))
        }

        // The browser comes to the front by itself, and the app of the user must not come over it.
        // Covers: REQ-REL-002
        @Test func openPageLeavesTheFrontPlaceToTheBrowser() async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let other = try harness.userWorksInAnotherApp()
            harness.alerts.answer = .alertFirstButtonReturn
            harness.alerts.whileOpen = { harness.isActive = true }

            try await harness.check(answering: newer)
            await harness.rest()

            #expect(harness.opened == [page])
            #expect(harness.givenBack.isEmpty)
        }

        // The answer can come 10 seconds after the click, while the user types in another app.
        // Covers: REQ-REL-002, REQ-UI-006
        @Test(arguments: [
            (pid_t(1), true), (pid_t(2), false), (ProcessInfo.processInfo.processIdentifier, true),
        ])
        func theAlertTakesTheKeyboardOnlyWithoutAnotherApp(front: pid_t, takesKeyboard: Bool) async throws {
            let harness = try Harness()
            defer { harness.stop() }

            try await harness.check(answering: .latest) { harness.mac.front = front }

            #expect(harness.alerts.tookKeyboard == [takesKeyboard])
        }

        // A click on the alert makes this app active, and it has no other window.
        // Covers: REQ-REL-002, REQ-UI-006
        @Test(arguments: [true, false])
        func aQuietAlertGivesTheKeyboardBackOnlyAfterAClick(wasClicked: Bool) async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let other = try harness.userWorksInAnotherApp()
            harness.alerts.whileOpen = { harness.isActive = wasClicked }

            try await harness.check(answering: .latest) { harness.mac.front = 2 }
            await harness.rest()

            #expect(harness.alerts.tookKeyboard == [false])
            #expect(harness.givenBack == (wasClicked ? [other] : []))
        }

        // Covers: REQ-REL-002, REQ-UI-006
        @Test(arguments: [true, false])
        func onlyAnAlertThatTakesTheKeyboardMakesTheAppActive(takesKeyboard: Bool) {
            _ = NSApplication.shared  // CI has no running app.
            var activations = 0
            var floats: Bool?
            var hides: Bool?

            _ = UpdateAlert.run(
                UpdateAlert.alert(for: .latest), takesKeyboard: takesKeyboard,
                activate: { activations += 1 },
                modal: {
                    floats = $0.window.level == .floating
                    hides = $0.window.hidesOnDeactivate
                    return .alertFirstButtonReturn
                })

            #expect(activations == (takesKeyboard ? 1 : 0))
            // Without the keyboard it stays above the windows of the other app.
            if !takesKeyboard {
                #expect(floats == true)
                #expect(hides == false)
            }
        }

        // An alert must not hold back Quit or a logout.
        // Covers: REQ-REL-002
        @Test(arguments: [UpdateResult.latest, newer, .failed])
        func anOpenAlertDoesNotStopTheEndOfTheApp(result: UpdateResult) {
            _ = NSApplication.shared  // CI has no running app.

            #expect(!UpdateAlert.alert(for: result).window.preventsApplicationTerminationWhenModal)
        }

        // Covers: SCN-RES-001-2
        @Test(arguments: [newer, .latest])
        func anAlertThatEndsAfterStopDoesNothing(result: UpdateResult) async throws {
            let harness = try Harness()
            defer { harness.stop() }
            _ = try harness.userWorksInAnotherApp()
            harness.alerts.answer = .alertFirstButtonReturn
            harness.alerts.whileOpen = {
                harness.isActive = true
                harness.app.stop()
            }

            try await harness.check(answering: result)
            await harness.rest()

            #expect(harness.opened.isEmpty)
            #expect(harness.givenBack.isEmpty)
        }

        // Without a browser no window comes, and nobody would hear the keys. Settings can still need them.
        // Covers: REQ-REL-002, REQ-UI-006
        @Test(arguments: [true, false])
        func aPageThatDoesNotOpenGivesTheKeyboardBack(wasActive: Bool) async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let other = try harness.userWorksInAnotherApp()
            harness.mac.pageOpens = false
            harness.isActive = wasActive
            harness.alerts.answer = .alertFirstButtonReturn
            harness.alerts.whileOpen = { harness.isActive = true }

            try await harness.check(answering: newer)
            await harness.rest()

            #expect(harness.opened == [page])
            #expect(harness.givenBack == (wasActive ? [] : [other]))
        }

        // A real alert holds its caller. A task that holds it would also hold the timer and the island.
        // Covers: REQ-REL-002
        @Test func otherTasksRunWhileTheAlertIsOpen() async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let alerts = harness.alerts
            // Read while the alert is open, because a queued task also runs after it closes. This test can also
            // go on before the alert closes, so it waits for the value.
            var ranWhileOpen: Bool?
            alerts.whileOpen = {
                Task { alerts.otherTaskRan = true }
                var turns = 0
                while !alerts.otherTaskRan, turns < 100 {
                    turns += 1
                    RunLoop.current.run(until: Date(timeIntervalSinceNow: 0.01))
                }
                ranWhileOpen = alerts.otherTaskRan
            }

            try await harness.check(answering: .latest)
            await wait { ranWhileOpen != nil }

            #expect(ranWhileOpen == true)
        }
    }
}
