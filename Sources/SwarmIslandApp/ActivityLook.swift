// Implements: REQ-HOME-003
import SwarmIslandCore
import SwiftUI

/// The symbol and the texts of an activity, for the closed island and for Peek.
struct ActivityLook: Equatable {
    var symbol: String
    var color: ColorToken
    /// Short, because it stands beside the camera.
    var value: String
    var title: String
    var detail: String
}

extension Activity {
    func look(_ clock: ClockFormat, isPrivate: Bool) -> ActivityLook {
        switch self {
        case .timer(let timer): timer.look(clock)
        case .meeting(let meeting):
            ActivityLook(
                symbol: "calendar", color: Theme.meeting, value: clock.shortTime(meeting.start),
                title: PrivateText.title(of: meeting, isPrivate: isPrivate),
                detail: meeting.detail(clock, isPrivate: isPrivate))
        }
    }
}

extension FocusTimer {
    fileprivate func look(_ clock: ClockFormat) -> ActivityLook {
        switch phase {
        case .running(let until):
            ActivityLook(
                symbol: "timer", color: Theme.attention, value: clock.shortTime(until),
                title: "\(name) until \(clock.time(until))", detail: "\(Int(duration / 60)) min session")
        case .paused(let remaining):
            ActivityLook(
                symbol: "pause.fill", color: Theme.attention, value: clock.minutes(remaining),
                title: "\(name) paused", detail: "\(clock.minutes(remaining)) left")
        case .finished:
            ActivityLook(
                symbol: "checkmark", color: Theme.done, value: "Done", title: "\(name) finished",
                detail: kind == .focus ? "Start a break or dismiss" : "Dismiss when you are ready")
        }
    }

    /// The line on the tile of Home.
    func tileDetail(_ clock: ClockFormat) -> String {
        switch phase {
        case .running(let until): "Until \(clock.time(until))"
        case .paused: "Paused"
        case .finished: "Finished"
        }
    }
}

extension Meeting {
    func detail(_ clock: ClockFormat, isPrivate: Bool) -> String {
        [day(clock.time(start)), join?.service ?? PrivateText.place(of: self, isPrivate: isPrivate)]
            .compactMap(\.self).joined(separator: " · ")
    }

    /// The line in the row on Home.
    func detail(_ clock: ClockFormat, stage: MeetingStage, isPrivate: Bool) -> String {
        let place =
            join?.service ?? PrivateText.place(of: self, isPrivate: isPrivate) ?? "No meeting link"
        return switch stage {
        case .ended: "Ended"
        case .joined: "In meeting · \(place)"
        case .started: "Started \(clock.time(start)) · \(place)"
        case .upcoming: "\(day(clock.time(start))) · \(place)"
        }
    }

    private func day(_ time: String) -> String { isTomorrow ? "Tomorrow \(time)" : time }
}

/// One symbol on the left and one short value on the right of the camera.
struct CompactView: View {
    let activity: Activity
    let camera: CGSize

    @Environment(\.clock) private var clock
    @Environment(\.isPrivate) private var isPrivate

    var body: some View {
        let look = activity.look(clock, isPrivate: isPrivate)
        HStack(spacing: 0) {
            Image(systemName: look.symbol)
                .foregroundStyle(look.color.color)
                .frame(maxWidth: .infinity)
            Color.clear.frame(width: camera.width)
            Text(look.value)
                .monospacedDigit()
                .lineLimit(1)
                .minimumScaleFactor(Layout.compactMinimumScale)
                .foregroundStyle(Theme.text.color)
                .frame(maxWidth: .infinity)
        }
        .islandText(.tile)
        .frame(height: camera.height)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("SwarmIsland, \(look.title)")
    }
}
