// Implements: REQ-UI-001
// Implements: REQ-UI-006
// Implements: REQ-UI-007
import Foundation

public enum IslandReducer {
    private static let hoverDelay: TimeInterval = 0.180

    public static func reduce(_ state: inout IslandState, _ event: IslandEvent, now: Date) -> [IslandEffect] {
        settle(&state, now: now)

        switch event {
        case .pointerEntered:
            state.pointerInside = true
            if state.presentation == .closed, !state.isLocked, !state.ignoresHoverUntilExit {
                state.hoverDeadline = now.addingTimeInterval(hoverDelay)
            }
        case .pointerExited:
            state.pointerInside = false
            switch state.presentation {
            case .closed, .peek:
                state.ignoresHoverUntilExit = false
                // Not open, so there is no keyboard to return. The pointer is outside, so hover stays on.
                return close(&state)
            case .open:
                break
            }
        case .clicked:
            if !state.isLocked, !isOpen(state) {
                return openHome(&state)
            }
        case .shortcut:
            if isOpen(state) {
                return close(&state)
            }
            if !state.isLocked {
                return openHome(&state)
            }
        case .escape:
            if state.presentation != .closed {
                return close(&state)
            }
        case .back:
            if case .open(let screen) = state.presentation, screen != .home {
                state.presentation = .open(.home)
            }
        case .lostKeyboard:
            if isOpen(state), !state.awaitingSystemPrompt {
                return close(&state)
            }
        case .locked:
            let effects = close(&state)
            state.isLocked = true
            return effects
        case .unlocked:
            state.isLocked = false
        case .displayChanged:
            return close(&state)
        case .deadline, .clockChanged, .show, .settingsChanged:
            // `deadline` and `clockChanged` only settle. The table has no row for the other two.
            break
        }
        return []
    }

    public static func nextDeadline(_ state: IslandState) -> Date? {
        state.hoverDeadline
    }

    private static func settle(_ state: inout IslandState, now: Date) {
        if state.presentation == .closed, let deadline = state.hoverDeadline, now >= deadline {
            state.presentation = .peek
            state.hoverDeadline = nil
        }
    }

    private static func isOpen(_ state: IslandState) -> Bool {
        if case .open = state.presentation { true } else { false }
    }

    /// Clears the hover deadline, or a date in the past would stay pending while the island is open.
    private static func openHome(_ state: inout IslandState) -> [IslandEffect] {
        state.presentation = .open(.home)
        state.hoverDeadline = nil
        return [.takeKeyboard]
    }

    private static func close(_ state: inout IslandState) -> [IslandEffect] {
        let effects: [IslandEffect] = isOpen(state) ? [.returnKeyboard] : []
        state.presentation = .closed
        state.hoverDeadline = nil
        state.ignoresHoverUntilExit = state.pointerInside
        return effects
    }
}
