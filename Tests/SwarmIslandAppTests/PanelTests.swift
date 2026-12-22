import AppKit
import SwarmIslandCore
import SwarmIslandSystem
import SwarmIslandTestSupport
import SwiftUI
import Testing

@testable import SwarmIslandApp

// The virtual screen of the hosted Mac, with a camera that it does not have.
private let display = CGRect(x: 0, y: 0, width: 1024, height: 768)
private let notched = DisplayGeometry(screen: display, camera: CGRect(x: 412, y: 736, width: 200, height: 32))
private let idleFrame = CGRect(x: 412, y: 736, width: 200, height: 32)

@MainActor
private final class FakeDisplays: DisplayReading {
    var value: DisplayGeometry?

    init(_ value: DisplayGeometry?) { self.value = value }

    func geometry() -> DisplayGeometry? { value }
}

/// After the question for the calendar, so that the first tile is the first control of Home.
private let withCalendar: IslandState = {
    var state = IslandState()
    state.calendarAccess = .granted
    return state
}()

@MainActor
private final class Harness {
    let time = FakeTime()
    let displays: FakeDisplays
    let panel: IslandPanel
    let reducesMotion: Bool?
    var pointer = CGPoint(x: 512, y: 750)

    /// The state at the start.
    let state: IslandState
    private(set) lazy var store: IslandStore = IslandStore(state: state, time: time, scheduler: time) {
        [unowned self] in
        presenter.perform($0)
    }

    private(set) lazy var presenter: PanelPresenter = PanelPresenter(
        store: store, panel: panel, displays: displays, pointer: { [unowned self] in pointer },
        reducesMotion: reducesMotion)

    init(
        _ geometry: DisplayGeometry? = notched, state: IslandState = IslandState(), reducesMotion: Bool? = nil
    ) {
        self.state = state
        _ = NSApplication.shared  // CI has no running app.
        NSApp.setActivationPolicy(.accessory)
        displays = FakeDisplays(geometry)
        panel = IslandPanel()
        self.reducesMotion = reducesMotion
        _ = presenter
    }

    /// Sends the event and draws it at once, without waiting for the observation.
    func send(_ event: IslandEvent) {
        store.send(event)
        presenter.update()
    }

    func stop() {
        presenter.stop()
    }
}

/// Gives SwiftUI the time to draw, when a test has nothing to observe.
@MainActor
private func settle() async {
    await wait(until: { false }, turns: 30)
}

/// Calls `change` for each new size of the window, while `setFrame` still runs.
@MainActor
private func onResize(of window: NSWindow, _ change: @escaping @MainActor () -> Void) -> NSObjectProtocol {
    NotificationCenter.default.addObserver(
        forName: NSWindow.didResizeNotification, object: window, queue: nil
    ) { _ in
        MainActor.assumeIsolated(change)
    }
}

@MainActor
private func keyDown(_ characters: String, code: UInt16, flags: NSEvent.ModifierFlags = []) throws -> NSEvent
{
    try #require(
        NSEvent.keyEvent(
            with: .keyDown, location: .zero, modifierFlags: flags, timestamp: 0, windowNumber: 0,
            context: nil, characters: characters, charactersIgnoringModifiers: characters,
            isARepeat: false, keyCode: code))
}

@MainActor
private func pointerEvent(_ type: NSEvent.EventType) throws -> NSEvent {
    try #require(
        NSEvent.enterExitEvent(
            with: type, location: .zero, modifierFlags: [], timestamp: 0, windowNumber: 0, context: nil,
            eventNumber: 0, trackingNumber: 0, userData: nil))
}

extension WindowTests {
    @MainActor @Suite(.serialized)
    struct PanelTests {
        // Covers: REQ-UI-001
        @Test func thePanelHasTheStyleAndTheLevelOfD8() {
            let harness = Harness()
            defer { harness.stop() }
            let panel = harness.panel

            #expect(panel.styleMask == [.borderless, .nonactivatingPanel])
            #expect(panel.isFloatingPanel)
            #expect(!panel.hidesOnDeactivate)
            #expect(!panel.isOpaque)
            #expect(panel.backgroundColor == .clear)
            #expect(!panel.hasShadow)
            #expect(!panel.isMovable)
            #expect(!panel.ignoresMouseEvents)
            // The zoom of macOS would shake the island each time it gives the keyboard back.
            #expect(panel.animationBehavior == .none)
            #expect(panel.level.rawValue == NSWindow.Level.mainMenu.rawValue + 1)
            #expect(
                panel.collectionBehavior == [
                    .canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenAuxiliary,
                ])
        }

        // Covers: REQ-UI-001
        @Test func thePanelStaysAtTheTopEdge() {
            let harness = Harness()
            defer { harness.stop() }

            #expect(harness.panel.constrainFrameRect(idleFrame, to: NSScreen.main) == idleFrame)
            #expect(harness.panel.frame == idleFrame)
            #expect(harness.panel.isVisible)
        }

        // Covers: REQ-HOME-004
        @Test func aShortMessageHangsAtTheCameraAndGoes() async {
            var state = IslandState()
            state.hud = Hud(
                symbol: .done, title: "Added to Shelf", detail: "Plan.pdf",
                until: FakeTime().now.addingTimeInterval(2.4))
            let harness = Harness(state: state)
            defer { harness.stop() }

            let frame = harness.panel.frame
            #expect([frame.minX, frame.width, frame.maxY] == [322, 380, 768])
            #expect(frame.height > 60)
            #expect(!harness.panel.isKeyWindow)

            harness.store.send(.unlocked)  // The first event sets the deadline.
            harness.time.advance(by: .milliseconds(2400))
            await wait { harness.panel.frame == idleFrame }

            #expect(harness.panel.frame == idleFrame)
        }

        // Covers: REQ-UI-001
        @Test func theContentTakesTheFirstClickAndKeepsItsSize() throws {
            let harness = Harness()
            defer { harness.stop() }

            let view = try #require(harness.panel.contentView as? IslandHostingView<PanelContent>)

            #expect(view.acceptsFirstMouse(for: nil))
            #expect(view.sizingOptions == [])
            #expect(view.safeAreaRegions == [])
        }

        // Covers: SCN-UI-001-4
        @Test func thePanelCanBecomeKeyOnlyWhileTheIslandIsOpen() {
            let harness = Harness()
            defer { harness.stop() }
            #expect(!harness.panel.canBecomeKey)

            harness.send(.pointerEntered)
            harness.time.advance(by: .milliseconds(180))
            harness.presenter.update()
            #expect(harness.store.state.presentation == .peek)
            #expect(!harness.panel.canBecomeKey)

            harness.send(.clicked)
            #expect(harness.panel.canBecomeKey)

            harness.send(.escape)
            #expect(!harness.panel.canBecomeKey)
            #expect(harness.panel.isVisible)
        }

        // Covers: SCN-UI-001-1
        @Test func theTrackingAreaSendsThePointerEvents() throws {
            let harness = Harness()
            defer { harness.stop() }
            let view = try #require(harness.panel.contentView)
            let area = try #require(view.trackingAreas.first { $0.options.contains(.activeAlways) })
            #expect(area.options.contains(.mouseEnteredAndExited))
            let owner = try #require(area.owner as? NSResponder)

            owner.mouseEntered(with: try pointerEvent(.mouseEntered))
            #expect(harness.store.state.pointerInside)
            harness.time.advance(by: .milliseconds(179))
            harness.pointer = CGPoint(x: 512, y: 500)
            owner.mouseExited(with: try pointerEvent(.mouseExited))
            harness.time.advance(by: .seconds(1))

            #expect(!harness.store.state.pointerInside)
            #expect(harness.store.state.presentation == .closed)
        }

        // Covers: REQ-UI-001
        @Test func thePresenterDrawsAChangeThatItObserves() async {
            let harness = Harness()
            defer { harness.stop() }

            harness.store.send(.clicked)
            await wait { harness.panel.frame.width == 540 }

            #expect(harness.presenter.island.state.presentation == .open(.home))
            #expect(harness.panel.frame.width == 540)

            harness.store.send(.escape)
            await wait { harness.panel.frame == idleFrame }

            #expect(harness.panel.frame == idleFrame)
        }

        // The sizes of D6, centered on the camera and at the top edge.
        // Covers: REQ-UI-001
        @Test func peekAndHomeAreAsHighAsTheirContent() {
            let harness = Harness()
            defer { harness.stop() }

            harness.send(.pointerEntered)
            harness.time.advance(by: .milliseconds(180))
            harness.presenter.update()
            let peek = harness.panel.frame
            harness.send(.clicked)
            let open = harness.panel.frame

            #expect([peek.minX, peek.width, peek.maxY] == [322, 380, 768])
            #expect([open.minX, open.width, open.maxY] == [242, 540, 768])
            #expect(peek.height > 32)
            #expect(open.height > peek.height)
        }

        // Covers: REQ-UI-001
        @Test func theWindowGrowsBeforeTheShape() {
            let harness = Harness()
            defer { harness.stop() }
            var drawn: [Presentation] = []
            let observer = onResize(of: harness.panel) {
                drawn.append(harness.presenter.island.state.presentation)
            }
            defer { NotificationCenter.default.removeObserver(observer) }

            harness.send(.clicked)

            #expect(drawn == [.closed])
            #expect(harness.presenter.island.state.presentation == .open(.home))
        }

        // Covers: REQ-UI-001
        @Test func theWindowHasRoomForTheConcaveCorners() async {
            let harness = Harness()
            defer { harness.stop() }

            harness.send(.clicked)
            await settle()

            #expect(harness.panel.frame.width == 540)
            #expect(harness.panel.frame.midX == idleFrame.midX)
        }

        // Covers: REQ-UI-001
        @Test func theShapeShrinksBeforeTheWindow() async {
            let harness = Harness()
            defer { harness.stop() }
            harness.send(.clicked)
            await settle()
            let open = harness.panel.frame
            var drawn: [Presentation] = []
            let observer = onResize(of: harness.panel) {
                drawn.append(harness.presenter.island.state.presentation)
            }
            defer { NotificationCenter.default.removeObserver(observer) }

            harness.send(.escape)
            #expect(harness.presenter.island.state.presentation == .closed)
            #expect(harness.panel.frame == open)
            await wait { harness.panel.frame == idleFrame }

            #expect(harness.panel.frame == idleFrame)
            #expect(drawn == [.closed])
        }

        // Covers: REQ-UI-001
        @Test func aLateEndOfTheClosingMotionDoesNotShrinkAnOpenIsland() {
            let harness = Harness()
            defer { harness.stop() }
            harness.send(.clicked)
            let open = harness.panel.frame
            harness.send(.escape)
            let endOfClosing = harness.presenter.island.onSettled
            harness.send(.clicked)

            endOfClosing()

            #expect(harness.panel.frame == open)
        }

        // The state can be newer than the drawing, because the observation draws in a later turn.
        // Covers: REQ-UI-001
        @Test func theEndOfAMotionSizesTheWindowForTheDrawnShape() {
            let harness = Harness()
            defer { harness.stop() }
            harness.send(.clicked)
            let open = harness.panel.frame
            let endOfOpening = harness.presenter.island.onSettled
            harness.store.send(.escape)  // No `update()`, so the shape still shows Home.

            endOfOpening()

            #expect(harness.panel.frame == open)
        }

        // Covers: SCN-UI-003-3
        @Test func withReduceMotionTheWindowStillShrinks() async {
            let harness = Harness(reducesMotion: true)
            defer { harness.stop() }
            harness.send(.clicked)
            await settle()

            harness.send(.escape)
            await wait { harness.panel.frame == idleFrame }

            #expect(harness.panel.frame == idleFrame)
        }

        // Covers: SCN-UI-001-5
        @Test func aPointerThatTheSmallerWindowLeftBehindHasExited() async {
            let harness = Harness()
            defer { harness.stop() }
            harness.send(.pointerEntered)
            harness.send(.clicked)
            harness.pointer = CGPoint(x: 300, y: 700)  // Inside the open island, outside the closed one.

            harness.send(.escape)
            #expect(harness.store.state.pointerInside)
            await wait { !harness.store.state.pointerInside }

            #expect(!harness.store.state.pointerInside)
            #expect(!harness.store.state.ignoresHoverUntilExit)
        }

        // The top row of the screen is still on the island.
        // Covers: SCN-UI-001-5
        @Test func aPointerThatRestsOnTheClosedIslandStaysInside() async {
            let harness = Harness()
            defer { harness.stop() }
            harness.send(.pointerEntered)
            harness.send(.clicked)
            harness.pointer = CGPoint(x: 512, y: 768)

            harness.send(.escape)
            await wait { harness.panel.frame == idleFrame }

            #expect(harness.store.state.pointerInside)
            #expect(harness.store.state.ignoresHoverUntilExit)
        }

        // The panel leaves the screen for a moment to return the keyboard, so AppKit sends both events.
        // Covers: SCN-UI-001-5
        @Test func aRestingPointerDoesNotOpenPeekAfterEscape() async throws {
            let harness = Harness()
            defer { harness.stop() }
            let area = try #require(
                harness.panel.contentView?.trackingAreas.first { $0.options.contains(.activeAlways) })
            let owner = try #require(area.owner as? NSResponder)
            owner.mouseEntered(with: try pointerEvent(.mouseEntered))
            harness.send(.clicked)

            harness.send(.escape)
            owner.mouseExited(with: try pointerEvent(.mouseExited))
            owner.mouseEntered(with: try pointerEvent(.mouseEntered))
            await wait { harness.panel.frame == idleFrame }
            harness.time.advance(by: .seconds(1))
            #expect(harness.store.state.presentation == .closed)

            harness.pointer = CGPoint(x: 512, y: 500)
            owner.mouseExited(with: try pointerEvent(.mouseExited))
            harness.pointer = CGPoint(x: 512, y: 750)
            owner.mouseEntered(with: try pointerEvent(.mouseEntered))
            harness.time.advance(by: .milliseconds(180))
            #expect(harness.store.state.presentation == .peek)
        }

        // The first point beside the island is outside, or Peek would stay open.
        // Covers: REQ-UI-001
        @Test(arguments: [CGPoint(x: 612, y: 750), CGPoint(x: 512, y: 736)])
        func aPointerOnTheOuterEdgeHasExited(point: CGPoint) throws {
            let harness = Harness()
            defer { harness.stop() }
            let area = try #require(
                harness.panel.contentView?.trackingAreas.first { $0.options.contains(.activeAlways) })
            let owner = try #require(area.owner as? NSResponder)
            owner.mouseEntered(with: try pointerEvent(.mouseEntered))

            harness.pointer = point
            owner.mouseExited(with: try pointerEvent(.mouseExited))

            #expect(!harness.store.state.pointerInside)
        }

        // Covers: SCN-UI-006-1
        @Test func escapeClosesTheOpenIsland() throws {
            let harness = Harness()
            defer { harness.stop() }
            harness.send(.clicked)

            harness.panel.sendEvent(try keyDown("\u{1b}", code: 53))

            #expect(harness.store.state.presentation == .closed)
            #expect(!harness.panel.canBecomeKey)
        }

        // `NSApp.isActive` is true while the panel is key, also when another app is in front. So ask macOS
        // which app is active. It answers in a later turn of the run loop.
        // Covers: SCN-UI-006-1
        @Test func thePanelGivesTheKeyboardUpOnEscape() async throws {
            let harness = Harness()
            defer { harness.stop() }
            let app = NSRunningApplication.current

            harness.send(.clicked)
            #expect(harness.panel.isKeyWindow)
            await settle()
            #expect(!app.isActive)
            #expect(NSWorkspace.shared.frontmostApplication?.processIdentifier != app.processIdentifier)

            harness.panel.sendEvent(try keyDown("\u{1b}", code: 53))
            #expect(!harness.panel.isKeyWindow)
            #expect(harness.panel.isVisible)
            await settle()
            #expect(!app.isActive)
            #expect(NSWorkspace.shared.frontmostApplication?.processIdentifier != app.processIdentifier)
        }

        // Covers: REQ-UI-006
        @Test func commandLeftBracketSendsBack() throws {
            _ = NSApplication.shared
            let panel = IslandPanel()
            var events: [IslandEvent] = []
            panel.send = { events.append($0) }

            #expect(panel.performKeyEquivalent(with: try keyDown("[", code: 33, flags: .command)))
            panel.sendEvent(try keyDown("[", code: 33, flags: .command))

            #expect(events == [.back, .back])
        }

        // macOS gives a button the keyboard only with Keyboard navigation on. REQ-UI-006 has no such condition.
        // Covers: REQ-UI-006
        @Test(arguments: [(" ", UInt16(49)), ("\r", UInt16(36))])
        func theFirstControlTakesTheKeyboardOnOpen(characters: String, code: UInt16) async throws {
            let harness = Harness(state: withCalendar)
            defer { harness.stop() }
            harness.send(.clicked)
            await settle()

            harness.panel.sendEvent(try keyDown(characters, code: code))
            await wait { harness.store.state.presentation == .open(.shelf) }

            #expect(harness.store.state.presentation == .open(.shelf))
        }

        // A closing view can still exist when the island opens again.
        // Covers: REQ-UI-006
        @Test(arguments: [true, false])
        func theFirstControlTakesTheKeyboardAgain(afterTheEndOfClosing: Bool) async throws {
            let harness = Harness(state: withCalendar)
            defer { harness.stop() }
            harness.send(.clicked)
            await settle()
            harness.send(.escape)
            await wait { !afterTheEndOfClosing || harness.panel.frame == idleFrame }

            harness.send(.clicked)
            await settle()
            harness.panel.sendEvent(try keyDown(" ", code: 49))
            await wait { harness.store.state.presentation == .open(.shelf) }

            #expect(harness.store.state.presentation == .open(.shelf))
        }

        // Covers: SCN-UI-006-2
        @Test func aPanelThatLosesTheKeyboardClosesTheIsland() {
            let harness = Harness()
            defer { harness.stop() }
            harness.send(.clicked)

            harness.panel.resignKey()

            #expect(harness.store.state.presentation == .closed)
            #expect(!harness.panel.canBecomeKey)
        }

        // Covers: SCN-UI-003-5
        @Test func withoutACameraTheClosedIslandIsInvisible() {
            let harness = Harness(DisplayGeometry(screen: display, camera: nil))
            defer { harness.stop() }

            #expect(!harness.panel.isVisible)
        }

        // Covers: SCN-UI-003-1
        @Test func withoutAScreenThePanelStaysHidden() {
            let harness = Harness(nil)
            defer { harness.stop() }
            #expect(!harness.panel.isVisible)

            harness.send(.clicked)
            #expect(!harness.panel.isVisible)
            #expect(!harness.panel.canBecomeKey)
            harness.send(.escape)

            #expect(!harness.panel.isVisible)
        }

        // Covers: SCN-UI-003-1
        @Test func aLostScreenDuringAHoverLeavesNoPanel() {
            let harness = Harness()
            defer { harness.stop() }
            harness.send(.pointerEntered)

            harness.displays.value = DisplayGeometry(screen: display, camera: nil)
            harness.presenter.displaysChanged()
            harness.time.advance(by: .seconds(1))
            harness.presenter.update()

            #expect(!harness.panel.isVisible)
            #expect(harness.store.state.presentation == .closed)
        }

        // Covers: SCN-UI-003-1
        @Test func aLostScreenWhileOpenReturnsTheKeyboard() {
            let harness = Harness()
            defer { harness.stop() }
            harness.send(.clicked)

            harness.displays.value = nil
            harness.presenter.displaysChanged()

            #expect(!harness.panel.isVisible)
            #expect(!harness.panel.canBecomeKey)
        }

        // Covers: REQ-UI-003
        @Test func thePlacementMenuBarHidesTheClosedIslandAtTheCamera() {
            let harness = Harness()
            defer { harness.stop() }
            var settings = IslandSettings()
            settings.placement = .menuBar

            harness.send(.settingsChanged(settings))
            #expect(!harness.panel.isVisible)

            harness.send(.settingsChanged(IslandSettings()))
            #expect(harness.panel.frame == idleFrame)
            #expect(harness.panel.isVisible)
        }

        // Covers: REQ-UI-003
        @Test func aScreenChangePlacesThePanelOnce() {
            let harness = Harness()
            defer { harness.stop() }
            var sizes = 0
            let observer = onResize(of: harness.panel) { sizes += 1 }
            defer { NotificationCenter.default.removeObserver(observer) }

            harness.displays.value = DisplayGeometry(
                screen: display, camera: CGRect(x: 422, y: 736, width: 180, height: 32))
            harness.presenter.displaysChanged()

            #expect(sizes == 1)
            #expect(harness.panel.frame == CGRect(x: 422, y: 736, width: 180, height: 32))
            #expect(harness.panel.isVisible)
        }

        // Covers: SCN-RES-001-2
        // Stopped: PanelPresenter
        @Test func aStoppedPresenterNoLongerAnswers() async {
            let harness = Harness()
            harness.presenter.stop()

            harness.store.send(.clicked)
            await settle()

            #expect(!harness.panel.isVisible)
            #expect(harness.panel.frame == idleFrame)
        }

        // Covers: SCN-RES-001-2
        @Test func aStoppedPresenterIgnoresAScreenChange() {
            let harness = Harness()
            harness.presenter.stop()

            harness.presenter.displaysChanged()

            #expect(!harness.panel.isVisible)
        }

        // Covers: SCN-RES-001-2
        @Test func aStopDuringAHoverNeverOpensPeek() {
            let harness = Harness()
            harness.send(.pointerEntered)

            harness.presenter.stop()

            #expect(harness.store.state.hoverDeadline == nil)
            harness.time.advance(by: .milliseconds(180))
            #expect(harness.store.state.presentation == .closed)
        }
    }
}
