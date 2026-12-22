import AppKit
import EventKit
import SwarmIslandCore
import Testing

@testable import SwarmIslandSystem

enum Source: CaseIterable {
    case distributed, workspace, local
}

@MainActor
private final class Harness {
    let distributed = NotificationCenter()
    let workspace = NotificationCenter()
    let local = NotificationCenter()
    var received: [IslandEvent] = []
    private(set) lazy var events = SystemEvents(
        distributed: distributed, workspace: workspace, local: local
    ) { [unowned self] in received.append($0) }

    init() { _ = events }

    func post(_ name: Notification.Name, to source: Source) {
        let center =
            switch source {
            case .distributed: distributed
            case .workspace: workspace
            case .local: local
            }
        center.post(name: name, object: nil)
    }
}

/// The table of D14 in change 003, and the triggers of D14 in change 004.
private let table: [(Source, Notification.Name, IslandEvent)] = [
    (.distributed, Notification.Name("com.apple.screenIsLocked"), .locked),
    (.distributed, Notification.Name("com.apple.screenIsUnlocked"), .unlocked),
    (.workspace, NSWorkspace.sessionDidResignActiveNotification, .locked),
    (.workspace, NSWorkspace.sessionDidBecomeActiveNotification, .unlocked),
    (.workspace, NSWorkspace.didWakeNotification, .clockChanged),
    (.local, NSApplication.didChangeScreenParametersNotification, .displayChanged),
    (.local, .NSSystemClockDidChange, .clockChanged),
    (.local, .NSCalendarDayChanged, .meetings(.changed)),
    (.local, .EKEventStoreChanged, .meetings(.changed)),
]

@MainActor
struct SystemEventsTests {
    // Covers: REQ-UI-003
    // Covers: REQ-UI-007
    @Test(arguments: table)
    func eachNotificationSendsItsEventOnce(source: Source, name: Notification.Name, event: IslandEvent) {
        let harness = Harness()
        defer { harness.events.stop() }

        harness.post(name, to: source)

        #expect(harness.received == [event])
    }

    // Covers: REQ-UI-007
    @Test(arguments: table)
    func aNotificationFromAnotherCenterCountsForNothing(
        source: Source, name: Notification.Name, event: IslandEvent
    ) {
        let harness = Harness()
        defer { harness.events.stop() }

        for other in Source.allCases where other != source { harness.post(name, to: other) }

        #expect(harness.received.isEmpty)
    }

    // `SystemEvents` has no check of its own here, so an observer that stays would send its event.
    // Covers: SCN-RES-001-2
    // Stopped: SystemEvents
    @Test func afterStopNoSubscriptionIsLeft() {
        let harness = Harness()
        harness.events.stop()

        for (source, name, _) in table { harness.post(name, to: source) }

        #expect(harness.received.isEmpty)
    }

    // macOS does not document the thread of each notification.
    // Covers: REQ-UI-003
    @Test(.timeLimit(.minutes(1))) func aNotificationFromAnotherThreadArrivesOnTheMainActor() async {
        let center = NotificationCenter()
        let (stream, continuation) = AsyncStream.makeStream(of: IslandEvent.self)
        let events = SystemEvents(
            distributed: NotificationCenter(), workspace: NotificationCenter(), local: center
        ) { continuation.yield($0) }
        defer { events.stop() }

        await Task.detached { center.post(name: .NSSystemClockDidChange, object: nil) }.value
        var iterator = stream.makeAsyncIterator()

        #expect(await iterator.next() == .clockChanged)
    }
}
