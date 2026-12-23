// Implements: REQ-TIMER-001
// Implements: REQ-TIMER-002
import SwarmIslandCore
import SwiftUI

struct TimerView: View {
    let timer: FocusTimer?
    let ended: EndedTimer?
    var send: (IslandEvent) -> Void = { _ in }

    @Environment(\.clock) private var clock

    var body: some View {
        VStack(alignment: .leading, spacing: Layout.groupSpacing) {
            Text(timer?.name ?? "Timer")
                .islandText(.title)
                .accessibilityAddTraits(.isHeader)
            if let timer {
                time(of: timer)
                if case .finished = timer.phase {
                    FinishedTimerRow(timer: timer, takesFocus: true, send: send)
                        .padding(.top, Layout.noteSpacing - Layout.groupSpacing)
                } else {
                    controls(of: timer)
                        .padding(.top, Layout.actionSpacing - Layout.groupSpacing)
                }
            } else {
                // A late Undo removes the button that has the keyboard. New presets take it again.
                presets.id(ended?.isTooLate)
                if let ended {
                    note(on: ended).padding(.top, Layout.noteSpacing - Layout.groupSpacing)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .foregroundStyle(Theme.text.color)
        .padding(.horizontal, Layout.openSidePadding)
        .padding(.bottom, Layout.openBottomPadding)
    }

    private func time(of timer: FocusTimer) -> some View {
        VStack(alignment: .leading, spacing: Layout.lineSpacing) {
            RemainingTime(timer: timer)
                .islandText(.largeTime)
                .monospacedDigit()
            Text(timer.detail(clock))
                .islandText(.detail)
                .foregroundStyle(Theme.secondary.color)
        }
        .accessibilityElement(children: .combine)
    }

    private func controls(of timer: FocusTimer) -> some View {
        let isPaused = if case .paused = timer.phase { true } else { false }
        return HStack(spacing: Layout.buttonSpacing) {
            // One button for both, so that it keeps the keyboard.
            IslandButton(isPaused ? "Resume" : "Pause", look: .primary, takesFocus: true, catchesFocus: true) {
                send(.timer(isPaused ? .resume : .pause))
            }
            Spacer(minLength: 0)
            IslandButton("End timer") { send(.timer(.end)) }
        }
    }

    private var presets: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: Layout.buttonSpacing) { presetButtons }
            VStack(alignment: .leading, spacing: Layout.buttonSpacing) { presetButtons }
        }
    }

    @ViewBuilder private var presetButtons: some View {
        IslandButton(look: .primary, isLarge: true, takesFocus: true, catchesFocus: true) {
            send(.timer(.start(.focus, minutes: 25)))
        } label: {
            Label("Focus · 25 min", systemImage: "timer")
        }
        IslandButton("Break · 5 min", isLarge: true) { send(.timer(.start(.breakTime, minutes: 5))) }
        IslandButton("Custom…", isLarge: true) { send(.show(.customTimer)) }
    }

    private func note(on ended: EndedTimer) -> some View {
        IslandNote {
            Text(ended.isTooLate ? "The timer’s end time has passed" : ended.timer.endedText)
        } actions: {
            if !ended.isTooLate { IslandButton("Undo") { send(.timer(.undoEnd)) } }
        }
    }
}

/// Counts down without a timer of the app, and only while it is on screen.
private struct RemainingTime: View {
    let timer: FocusTimer

    @Environment(\.clock) private var clock

    var body: some View {
        switch timer.phase {
        case .running(let until):
            Text(
                timerInterval: until.addingTimeInterval(-timer.duration)...until, countsDown: true,
                showsHours: false)
        case .paused(let remaining):
            // With a `pauseTime` the text of SwiftUI shows the time that passed, not the time that is left.
            Text(clock.minutes(remaining))
        case .finished:
            Text("0:00")
        }
    }
}

/// Home and the Timer screen show it below their other controls, so that nothing moves.
struct FinishedTimerRow: View {
    let timer: FocusTimer
    var takesFocus = false
    var send: (IslandEvent) -> Void = { _ in }

    var body: some View {
        IslandNote {
            Label {
                Text(timer.finishedText)
            } icon: {
                Image(systemName: "checkmark.circle.fill").foregroundStyle(Theme.done.color)
            }
        } actions: {
            if timer.kind == .focus {
                IslandButton(
                    "Start break", look: .primary, takesFocus: takesFocus, catchesFocus: takesFocus
                ) {
                    send(.timer(.start(.breakTime, minutes: 5)))
                }
            }
            IslandButton(
                "Dismiss", takesFocus: takesFocus && timer.kind != .focus,
                catchesFocus: takesFocus && timer.kind != .focus
            ) {
                send(.timer(.dismiss))
            }
        }
    }
}

/// One line with its buttons on a raised background.
struct IslandNote<Message: View, Actions: View>: View {
    @ViewBuilder let message: Message
    @ViewBuilder let actions: Actions

    var body: some View {
        HStack(spacing: Layout.buttonSpacing) {
            message
                .islandText(.note)
                .foregroundStyle(Theme.text.color)
                .fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 0)
            actions
        }
        .padding(.leading, Layout.noteLeadingPadding)
        .padding([.vertical, .trailing], Layout.notePadding)
        .frame(minHeight: Layout.noteMinHeight)
        .background(Theme.raised.color, in: RoundedRectangle(cornerRadius: Layout.rowRadius))
    }
}
