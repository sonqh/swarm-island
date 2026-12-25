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
    var answer = NSApplication.ModalResponse.alertSecondButtonReturn
    var whileOpen: @MainActor () -> Void = {}
    /// Set by a task that a test starts while the alert is open.
    var otherTaskRan = false

    func show(_ alert: NSAlert) -> NSApplication.ModalResponse {
        messages.append(alert.messageText)
        buttons.append(alert.buttons.map(\.title))
        whileOpen()
        return answer
    }
}

/// The whole app, without the network, a real alert or a browser.
@MainActor
private final class Harness {
    private let name = "UpdateAlertTests.\(UUID().uuidString)"
    private let defaults: UserDefaults
    let release = FakeRelease()
    let alerts = FakeAlerts()
    let notifications = NotificationCenter()
    let app: AppDelegate
    var opened: [URL] = []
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
            frontApp: { 1 }, notifications: notifications,
            checkForUpdates: { [release] in await release.check() },
            showAlert: { [alerts] in alerts.show($0) })
        app.presenter.openURL = { [weak self] in self?.opened.append($0) }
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

    /// Chooses the menu item, answers the request and waits for the alert.
    func check(answering result: UpdateResult) async throws {
        let (checks, shown) = (release.checks, alerts.messages.count)
        try chooseCheck()
        await wait { self.release.checks > checks }
        release.answer(result)
        await wait { self.alerts.messages.count > shown }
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
            let other = try #require(
                NSWorkspace.shared.runningApplications.first {
                    $0 != .current && $0.bundleIdentifier != "com.apple.loginwindow"
                })
            NSWorkspace.shared.notificationCenter.post(
                name: NSWorkspace.didActivateApplicationNotification, object: nil,
                userInfo: [NSWorkspace.applicationUserInfoKey: other])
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
            let other = try #require(
                NSWorkspace.shared.runningApplications.first {
                    $0 != .current && $0.bundleIdentifier != "com.apple.loginwindow"
                })
            NSWorkspace.shared.notificationCenter.post(
                name: NSWorkspace.didActivateApplicationNotification, object: nil,
                userInfo: [NSWorkspace.applicationUserInfoKey: other])
            harness.alerts.answer = .alertFirstButtonReturn
            harness.alerts.whileOpen = { harness.isActive = true }

            try await harness.check(answering: newer)
            await harness.rest()

            #expect(harness.opened == [page])
            #expect(harness.givenBack.isEmpty)
        }

        // A real alert holds its caller. A task that holds it would also hold the timer and the island.
        // Covers: REQ-REL-002
        @Test func otherTasksRunWhileTheAlertIsOpen() async throws {
            let harness = try Harness()
            defer { harness.stop() }
            let alerts = harness.alerts
            // Read while the alert is open. A queued task also runs after it closes.
            var ranWhileOpen = false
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

            #expect(alerts.messages.count == 1)
            #expect(ranWhileOpen)
        }
    }
}

@MainActor
private final class Probe: NSObject {
    var ran = false
    var done = false
    var name = ""

    func schedule() {
        performSelector(onMainThread: #selector(look), with: nil, waitUntilDone: false)
    }

    @objc func look() {
        for line in Thread.callStackSymbols.prefix(40) { print("PROBE \(name) | \(line)") }
        ran = false
        Task { self.ran = true }
        var results: [Int32] = []
        let start = ContinuousClock.now
        for _ in 0..<50 where !ran {
            results.append(CFRunLoopRunInMode(.defaultMode, 0.01, false).rawValue)
        }
        print("PROBE \(name) ran=\(ran) time=\(ContinuousClock.now - start) results=\(Set(results))")
        done = true
    }
}

extension WindowTests {
    @MainActor @Suite(.serialized)
    struct ProbeTests {
        @Test func probe() async {
            _ = NSApplication.shared
            let probe = Probe()
            probe.name = "direct"
            probe.look()

            probe.name = "perform"
            probe.done = false
            RunLoop.main.perform { MainActor.assumeIsolated { probe.look() } }
            CFRunLoopWakeUp(CFRunLoopGetMain())
            await wait { probe.done }

            probe.name = "selector"
            probe.done = false
            probe.schedule()
            await wait { probe.done }

            probe.name = "afterDelay"
            probe.done = false
            probe.perform(#selector(Probe.look), with: nil, afterDelay: 0.01)
            await wait { probe.done }
            #expect(probe.done)
        }
    }
}
