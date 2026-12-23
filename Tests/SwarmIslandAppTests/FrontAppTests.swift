import AppKit
import Testing

@testable import SwarmIslandApp

@MainActor
private final class Harness {
    let workspace = NotificationCenter()
    let local = NotificationCenter()
    let front = FrontApp()
    var isActive = false
    /// How often macOS ignores the wish.
    var refusals = 0
    var activated: [NSRunningApplication] = []

    init() {
        front.current = { nil }
        front.isActive = { [weak self] in self?.isActive ?? false }
        front.activate = { [weak self] in
            guard let self else { return }
            activated.append($0)
            if refusals > 0 { refusals -= 1 } else { isActive = false }
        }
        front.watch(workspace: workspace, local: local)
    }

    func switchTo(_ app: NSRunningApplication) {
        workspace.post(
            name: NSWorkspace.didActivateApplicationNotification, object: nil,
            userInfo: [NSWorkspace.applicationUserInfoKey: app])
    }

    func becomeActive() {
        isActive = true
        local.post(name: NSApplication.didBecomeActiveNotification, object: nil)
    }
}

@MainActor
struct FrontAppTests {
    private let apps = NSWorkspace.shared.runningApplications.filter {
        $0 != .current && $0.bundleIdentifier != "com.apple.loginwindow"
    }

    // Covers: REQ-UI-006, REQ-SHELF-002
    @Test func theLastAppOfTheUserGetsTheFrontPlaceBack() throws {
        let harness = Harness()
        defer { harness.front.stop() }
        let (first, second) = (try #require(apps.first), try #require(apps.last))
        harness.switchTo(first)
        harness.switchTo(second)
        harness.switchTo(.current)

        harness.becomeActive()

        #expect(harness.activated == [second])
    }

    // Covers: REQ-UI-006
    @Test func theQuestionOfMacOSIsNoAppOfTheUser() throws {
        let harness = Harness()
        defer { harness.front.stop() }
        let first = try #require(apps.first)
        harness.switchTo(first)
        harness.switchTo(QuestionApp())

        #expect(harness.front.app == first)
    }

    // Covers: REQ-UI-006
    @Test func itAsksOnceMoreWhenTheFirstWishDidNothing() async throws {
        let harness = Harness()
        defer { harness.front.stop() }
        harness.switchTo(try #require(apps.first))
        harness.refusals = 1

        harness.becomeActive()
        await wait { !harness.isActive }

        #expect(harness.activated.count == 2)
    }

    // Covers: REQ-UI-006
    @Test func aWindowThatNeedsTheKeyboardKeepsIt() throws {
        let harness = Harness()
        defer { harness.front.stop() }
        harness.switchTo(try #require(apps.first))
        harness.front.keepsActivation = { true }

        harness.becomeActive()

        #expect(harness.activated.isEmpty)
    }

    // Stopped: FrontApp
    // Covers: SCN-RES-001-2
    @Test func afterStopItHearsNothing() throws {
        let harness = Harness()
        harness.switchTo(try #require(apps.first))
        harness.front.stop()

        harness.becomeActive()
        harness.switchTo(try #require(apps.last))

        #expect(harness.activated.isEmpty)
        #expect(harness.front.app == apps.first)
    }
}
