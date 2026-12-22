import Foundation
import SwarmIslandCore
import Testing

/// Drives the reducer with events at times in milliseconds, as a store would.
private struct Island {
    var state = IslandState()

    static func date(_ milliseconds: Int) -> Date {
        Date(timeIntervalSinceReferenceDate: Double(milliseconds) / 1000)
    }

    @discardableResult
    mutating func send(_ event: IslandEvent, at milliseconds: Int = 0) -> [IslandEffect] {
        IslandReducer.reduce(&state, event, now: Self.date(milliseconds))
    }

    var deadline: Date? { IslandReducer.nextDeadline(state) }

    static var hovering: Island {
        var island = Island()
        island.send(.pointerEntered)
        return island
    }

    static var peeking: Island {
        var island = hovering
        island.send(.deadline, at: 180)
        return island
    }

    static var open: Island {
        var island = Island()
        island.send(.clicked)
        return island
    }
}

struct ReducerTests {
    // Covers: REQ-UI-001
    @Test func aPointerOnTheClosedIslandStartsAHoverDeadline() {
        var island = Island()

        let effects = island.send(.pointerEntered)

        #expect(island.state.pointerInside)
        #expect(island.state.presentation == .closed)
        #expect(island.deadline == Island.date(180))
        #expect(effects.isEmpty)
    }

    // Covers: SCN-UI-001-1
    @Test func leavingAfter179MillisecondsKeepsTheIslandClosed() {
        var island = Island.hovering

        island.send(.pointerExited, at: 179)

        #expect(!island.state.pointerInside)
        #expect(island.state.presentation == .closed)
        #expect(island.deadline == nil)
        island.send(.deadline, at: 500)
        #expect(island.state.presentation == .closed)
    }

    // Covers: SCN-UI-001-4
    @Test func restingFor180MillisecondsOpensPeekWithoutTheKeyboard() {
        var island = Island.hovering

        island.send(.deadline, at: 179)
        #expect(island.state.presentation == .closed)
        let effects = island.send(.deadline, at: 180)

        #expect(island.state.presentation == .peek)
        #expect(island.deadline == nil)
        #expect(effects.isEmpty)
    }

    // Covers: REQ-UI-001
    @Test func leavingPeekClosesIt() {
        var island = Island.peeking

        let effects = island.send(.pointerExited, at: 300)

        #expect(island.state.presentation == .closed)
        #expect(!island.state.ignoresHoverUntilExit)
        #expect(effects.isEmpty)
    }

    // Covers: REQ-UI-001
    @Test(arguments: [IslandEvent.clicked, .shortcut])
    func aClickOrTheShortcutOpensHomeAndTakesTheKeyboard(event: IslandEvent) {
        for var island in [Island(), Island.hovering, Island.peeking] {
            let effects = island.send(event, at: 10)

            #expect(island.state.presentation == .open(.home))
            #expect(effects == [.takeKeyboard])
            #expect(island.deadline == nil)
        }
    }

    // Covers: REQ-UI-006
    @Test func theShortcutClosesAnOpenIslandAndReturnsTheKeyboard() {
        var island = Island.open

        let effects = island.send(.shortcut)

        #expect(island.state.presentation == .closed)
        #expect(effects == [.returnKeyboard])
    }

    // Covers: REQ-UI-001
    @Test func aClickInTheOpenIslandChangesNothing() {
        var island = Island.open
        let before = island.state

        let effects = island.send(.clicked)

        #expect(island.state == before)
        #expect(effects.isEmpty)
    }

    // Covers: REQ-UI-001
    @Test func escapeClosesPeekAndTheOpenIsland() {
        var peek = Island.peeking
        var open = Island.open

        #expect(peek.send(.escape, at: 200).isEmpty)
        #expect(open.send(.escape) == [.returnKeyboard])

        #expect(peek.state.presentation == .closed)
        #expect(open.state.presentation == .closed)
    }

    // Covers: SCN-UI-001-5
    @Test func aRestingPointerDoesNotOpenPeekAgainUntilItLeaves() {
        var island = Island.peeking
        island.send(.escape, at: 200)

        island.send(.pointerEntered, at: 300)
        island.send(.deadline, at: 900)
        #expect(island.state.presentation == .closed)
        #expect(island.deadline == nil)

        island.send(.pointerExited, at: 1000)
        island.send(.pointerEntered, at: 1100)
        island.send(.deadline, at: 1280)
        #expect(island.state.presentation == .peek)
    }

    // Home is the only screen of this change, so the row can only show that Back keeps it.
    // Covers: REQ-UI-006
    @Test func backOnHomeKeepsHomeOpen() {
        var island = Island.open

        let effects = island.send(.back)

        #expect(island.state.presentation == .open(.home))
        #expect(effects.isEmpty)
    }

    // Covers: REQ-UI-006
    @Test func losingTheKeyboardClosesTheOpenIsland() {
        var island = Island.open

        let effects = island.send(.lostKeyboard)

        #expect(island.state.presentation == .closed)
        #expect(effects == [.returnKeyboard])
    }

    // Covers: REQ-UI-006
    @Test func losingTheKeyboardToASystemPromptKeepsTheIslandOpen() {
        var island = Island.open
        island.state.awaitingSystemPrompt = true

        let effects = island.send(.lostKeyboard)

        #expect(island.state.presentation == .open(.home))
        #expect(effects.isEmpty)
    }

    // Covers: SCN-UI-007-1
    @Test func lockClosesTheIslandAndUnlockLeavesItClosed() {
        var island = Island.open

        #expect(island.send(.locked) == [.returnKeyboard])
        #expect(island.state.isLocked)
        #expect(island.state.presentation == .closed)

        #expect(island.send(.unlocked).isEmpty)
        #expect(!island.state.isLocked)
        #expect(island.state.presentation == .closed)
    }

    // Covers: REQ-UI-007
    @Test func aLockedIslandIgnoresThePointerTheClickAndTheShortcut() {
        var island = Island()
        island.send(.locked)

        island.send(.pointerEntered)
        #expect(island.deadline == nil)
        #expect(island.send(.clicked).isEmpty)
        #expect(island.send(.shortcut).isEmpty)
        #expect(island.state.presentation == .closed)
    }

    // Covers: REQ-UI-001
    @Test func aScreenChangeClosesTheIslandAndCancelsTheHover() {
        var hovering = Island.hovering
        var open = Island.open

        #expect(hovering.send(.displayChanged, at: 100).isEmpty)
        #expect(open.send(.displayChanged) == [.returnKeyboard])

        #expect(hovering.deadline == nil)
        #expect(hovering.state.ignoresHoverUntilExit)
        #expect(open.state.presentation == .closed)
    }

    // Covers: REQ-UI-001
    @Test func aClockChangeOnlySettlesWhatIsDue() {
        var early = Island.hovering
        var due = Island.hovering

        early.send(.clockChanged, at: 100)
        due.send(.clockChanged, at: 5000)

        #expect(early.state.presentation == .closed)
        #expect(early.deadline == Island.date(180))
        #expect(due.state.presentation == .peek)
    }

    // What is due happens before the event, also when the deadline event comes late.
    // Covers: REQ-UI-001
    @Test func anEventAfterTheDeadlineFindsPeekOpen() {
        var island = Island.hovering

        island.send(.escape, at: 200)

        #expect(island.state.presentation == .closed)
        #expect(island.state.ignoresHoverUntilExit)
    }

    // The next four tests send a row's event to a state that the row leaves out.
    // Covers: REQ-UI-001
    @Test func theOpenIslandIgnoresThePointer() {
        var island = Island.open

        #expect(island.send(.pointerExited).isEmpty)
        island.send(.pointerEntered)

        #expect(island.state.presentation == .open(.home))
        #expect(island.deadline == nil)
    }

    // Covers: SCN-UI-007-1
    @Test func lockCancelsAPendingHover() {
        var island = Island.hovering

        island.send(.locked, at: 50)
        island.send(.deadline, at: 180)

        #expect(island.state.presentation == .closed)
        #expect(island.deadline == nil)
    }

    // Covers: REQ-UI-001
    @Test func escapeDuringTheHoverDoesNotCancelIt() {
        var island = Island.hovering

        island.send(.escape, at: 50)
        island.send(.deadline, at: 180)

        #expect(island.state.presentation == .peek)
    }

    // Covers: REQ-UI-006
    @Test func peekIgnoresALostKeyboard() {
        var island = Island.peeking

        #expect(island.send(.lostKeyboard, at: 200).isEmpty)
        #expect(island.state.presentation == .peek)
    }

    // Covers: REQ-UI-010
    @Test func newSettingsTakeEffectAndAreSaved() {
        var settings = IslandSettings()
        settings.privateMode = true
        for var island in [Island(), Island.peeking, Island.open] {
            let before = island.state.presentation

            #expect(island.send(.settingsChanged(settings), at: 200) == [.saveSettings(settings)])
            #expect(island.state.settings == settings)
            #expect(island.state.presentation == before)
        }
    }

    // Covers: REQ-UI-001
    @Test func settingsThatStayTheSameChangeNothing() {
        for var island in [Island(), Island.open] {
            let before = island.state

            #expect(island.send(.settingsChanged(IslandSettings())).isEmpty)
            #expect(island.state == before)
        }
    }

    // Only a control of the open island can choose a screen.
    // Covers: REQ-UI-001
    @Test func showChangesTheScreenOfAnOpenIslandOnly() {
        for var island in [Island(), Island.peeking] {
            let before = island.state
            #expect(island.send(.show(.timer), at: 200).isEmpty)
            #expect(island.state == before)
        }

        var island = Island.open
        #expect(island.send(.show(.timer)).isEmpty)
        #expect(island.state.presentation == .open(.timer))
    }

    // Covers: REQ-UI-006
    @Test func backGoesOneScreenUp() {
        var island = Island.open
        island.send(.show(.customTimer))

        island.send(.back)
        #expect(island.state.presentation == .open(.timer))
        island.send(.back)
        #expect(island.state.presentation == .open(.home))
        island.send(.back)
        #expect(island.state.presentation == .open(.home))
    }

    // Covers: REQ-TIMER-003
    @Test func escapeLeavesTheFormFirstAndThenTheIsland() {
        var island = Island.open
        island.send(.show(.customTimer))

        #expect(island.send(.escape).isEmpty)
        #expect(island.state.presentation == .open(.timer))
        #expect(island.send(.escape) == [.returnKeyboard])
        #expect(island.state.presentation == .closed)
    }

    // Covers: REQ-TIMER-003
    @Test func aStartedCustomTimerLeavesTheForm() {
        var island = Island.open
        island.send(.show(.customTimer))

        island.send(.timer(.start(.custom, minutes: 40)))

        #expect(island.state.presentation == .open(.timer))
    }

    // Covers: SCN-SHELF-002-1
    @Test func aDragThatLeavesReturnsToThePreviousState() {
        for var island in [Island(), Island.peeking, Island.open] {
            let before = island.state

            #expect(island.send(.dragEntered(files: 2), at: 200).isEmpty)
            #expect(island.state.isDropTarget)
            #expect(Layout.mode(for: island.state) == .drop)
            #expect(island.send(.dragExited, at: 300).isEmpty)

            #expect(island.state == before)
        }
    }

    // Covers: REQ-SHELF-002
    @Test func aDragNeverOpensPeek() {
        var island = Island.hovering
        island.send(.dragEntered(files: 1), at: 100)
        #expect(island.deadline == nil)
        island.send(.pointerEntered, at: 110)
        #expect(island.deadline == nil)
        island.send(.dragExited, at: 400)

        #expect(island.state.presentation == .closed)
    }

    // Covers: REQ-SHELF-002
    @Test func aLockedScreenHasNoDropTarget() {
        var island = Island()
        island.send(.dragEntered(files: 1))
        island.send(.locked)
        #expect(!island.state.isDropTarget)
        island.send(.dragEntered(files: 1))

        #expect(!island.state.isDropTarget)
    }

    // Covers: REQ-SHELF-004
    @Test func aSystemPanelKeepsTheIslandOpenAndReturnsTheKeyboard() {
        var island = Island.open

        #expect(island.send(.promptOpened).isEmpty)
        #expect(island.send(.lostKeyboard).isEmpty)
        #expect(island.state.presentation == .open(.home))

        #expect(island.send(.promptClosed(returnsKeyboard: true)) == [.takeKeyboard])
        #expect(island.send(.lostKeyboard) == [.returnKeyboard])
        #expect(island.state.presentation == .closed)
    }

    // A chosen service, such as AirDrop, has its own window.
    // Covers: REQ-SHELF-004
    @Test func aChosenServiceClosesTheIsland() {
        var island = Island.open
        island.send(.promptOpened)

        island.send(.promptClosed(returnsKeyboard: false))

        #expect(island.state.presentation == .closed)
        #expect(!island.state.awaitingSystemPrompt)
    }

    // Covers: REQ-SHELF-004
    @Test func aLockDuringASystemPanelLeavesNothingWaiting() {
        var island = Island.open
        island.send(.promptOpened)
        #expect(island.send(.locked) == [.cancelPrompt, .returnKeyboard])
        #expect(!island.state.awaitingSystemPrompt)

        #expect(island.send(.promptClosed(returnsKeyboard: true)).isEmpty)
        island.send(.unlocked)
        island.send(.clicked)
        // The late answer of the old panel does not close the new visit.
        #expect(island.send(.promptClosed(returnsKeyboard: false)).isEmpty)
        #expect(island.state.presentation == .open(.home))
        island.send(.escape)
        #expect(island.state.presentation == .closed)
    }
}
