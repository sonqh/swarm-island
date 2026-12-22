// Implements: REQ-UI-001
// Implements: REQ-UI-006
// Implements: REQ-UI-007
// Implements: REQ-HOME-002
// Implements: REQ-HOME-003
// Implements: REQ-HOME-004
// Implements: REQ-TIMER-002
// Implements: REQ-SHELF-002
// Implements: REQ-MEET-001
// Implements: REQ-MEET-004
import Foundation

public enum IslandReducer {
    private static let hoverDelay: TimeInterval = 0.180

    public static func reduce(_ state: inout IslandState, _ event: IslandEvent, now: Date) -> [IslandEffect] {
        let wasHome = state.presentation == .open(.home)
        settle(&state, now: now)
        var effects = state.settleTimer(now: now)
        effects += handle(&state, event, now: now)
        if state.calendarReads.start(now: now) { effects.append(.readCalendar) }
        settleJoined(&state, now: now)
        if state.presentation != .open(.home) || !wasHome { state.next = [] }
        state.glance = Glance(state, now: now)
        if state.presentation == .open(.home) {
            let items = candidates(state)
            state.next = wasHome ? NextList.extended(state.next, with: items) : NextList.pick(items)
        }
        state.meetingDeadline = Meetings.nextChange(state.meetings, now: now)
        if state.presentation != .open(.today) { state.viewedMeeting = nil }
        if state.presentation != .open(.shelf) { state.shelf.endVisit() }
        return effects
    }

    /// What each feature offers to Next. The first feature with an item is Meetings.
    private static func candidates(_ state: IslandState) -> [NextItem] {
        guard let meeting = state.glance.next else { return [] }
        return [
            NextItem(
                id: Meetings.itemID(meeting),
                rank: state.glance.isUrgent(meeting) ? .meetingSoon : .nextMeeting,
                order: meeting.start.timeIntervalSinceReferenceDate)
        ]
    }

    private static func handle(_ state: inout IslandState, _ event: IslandEvent, now: Date) -> [IslandEffect]
    {
        switch event {
        case .pointerEntered:
            state.pointerInside = true
            if state.presentation == .closed, !state.isLocked, !state.ignoresHoverUntilExit, state.hud == nil,
                !state.isDropTarget
            {
                state.hoverDeadline = now.addingTimeInterval(hoverDelay)
            }
        case .pointerExited:
            state.pointerInside = false
            // Closing clears the deadline and, with the pointer outside, `ignoresHoverUntilExit`.
            if !isOpen(state) {
                return close(&state)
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
            // The form is a step of its screen, so the first Escape leaves only the form.
            if state.presentation == .open(.customTimer) {
                state.presentation = .open(.timer)
            } else if state.presentation != .closed {
                return close(&state)
            }
        case .back:
            if case .open(let screen) = state.presentation, let parent = screen.parent {
                state.presentation = .open(parent)
            }
        case .show(let screen):
            if isOpen(state) { state.presentation = .open(screen) }
        case .lostKeyboard:
            if isOpen(state), !state.awaitingSystemPrompt {
                return close(&state)
            }
        case .locked:
            let effects = close(&state)
            state.isLocked = true
            state.hud = nil
            state.draggedFiles = nil
            return effects
        case .unlocked:
            state.isLocked = false
        case .displayChanged:
            return close(&state)
        case .settingsChanged(let settings):
            if settings != state.settings {
                if settings.privateMode { state.hud = nil }  // It can have a file name.
                state.settings = settings
                return [.saveSettings(settings)]
            }
        case .timer(let event):
            state.handle(event, now: now)
        case .meetings(.ask):
            guard isOpen(state), !state.awaitingSystemPrompt, state.calendarAccess == .undecided else {
                break
            }
            state.awaitingSystemPrompt = true
            return [.askForCalendar]
        case .meetings(.changed):
            state.calendarReads.isWanted = true
        case .meetings(.read(let access, let meetings)):
            state.calendarReads.isRunning = false
            state.calendarAccess = access
            state.meetings = meetings
        case .meetings(.join(let id)):
            // A meeting that ended or lost its link while its row was visible opens nothing.
            guard let meeting = Meetings.ahead(state.meetings, now: now).first(where: { $0.id == id }),
                let link = meeting.join
            else { break }
            state.joinedMeeting = id
            return close(&state) + [.open(link.url)]
        case .meetings(.view(let id)):
            guard isOpen(state) else { break }
            state.presentation = .open(.today)
            state.viewedMeeting = id
        case .shelf(let event):
            state.handle(event, now: now)
        case .promptOpened:
            state.awaitingSystemPrompt = isOpen(state)
        case .promptClosed(let returnsKeyboard):
            // A prompt that was cancelled has no say in a later visit.
            guard state.awaitingSystemPrompt else { break }
            state.awaitingSystemPrompt = false
            if isOpen(state) { return returnsKeyboard ? [.takeKeyboard] : close(&state) }
        case .dragEntered(let files):
            if !state.isLocked {
                state.draggedFiles = files
                state.hoverDeadline = nil
            }
        case .dragExited:
            state.draggedFiles = nil
        case .clockChanged:
            // Also a wake. Before the first question there is nothing to read.
            if state.calendarAccess != .undecided { state.calendarReads.isWanted = true }
        case .deadline:
            break  // It only settles.
        }
        return []
    }

    public static func nextDeadline(_ state: IslandState) -> Date? {
        [
            state.hoverDeadline, state.hud?.until, state.timerDeadline, state.meetingDeadline,
            state.calendarReads.deadline,
        ]
        .compactMap(\.self).min()
    }

    private static func settle(_ state: inout IslandState, now: Date) {
        if state.presentation == .closed, let deadline = state.hoverDeadline, now >= deadline {
            state.presentation = .peek
            state.hoverDeadline = nil
        }
        // More time than a message gets means that the user set the clock back.
        if let hud = state.hud, hud.until <= now || hud.until > now.addingTimeInterval(Hud.duration) {
            state.hud = nil
        }
    }

    /// Joined ends with the meeting, also when the meeting is no longer in the calendar.
    private static func settleJoined(_ state: inout IslandState, now: Date) {
        if let joined = state.joinedMeeting,
            !Meetings.ahead(state.meetings, now: now).contains(where: { $0.id == joined })
        {
            state.joinedMeeting = nil
        }
    }

    private static func isOpen(_ state: IslandState) -> Bool {
        if case .open = state.presentation { true } else { false }
    }

    /// Clears the hover deadline, or a date in the past would stay pending while the island is open.
    private static func openHome(_ state: inout IslandState) -> [IslandEffect] {
        state.presentation = .open(.home)
        state.hoverDeadline = nil
        state.hud = nil
        // macOS does not say when the user turns the access on in System Settings.
        if state.calendarAccess == .refused { state.calendarReads.isWanted = true }
        return [.takeKeyboard]
    }

    private static func close(_ state: inout IslandState) -> [IslandEffect] {
        var effects: [IslandEffect] = state.awaitingSystemPrompt ? [.cancelPrompt] : []
        if isOpen(state) { effects.append(.returnKeyboard) }
        state.presentation = .closed
        state.awaitingSystemPrompt = false
        state.hoverDeadline = nil
        state.ignoresHoverUntilExit = state.pointerInside
        return effects
    }
}
