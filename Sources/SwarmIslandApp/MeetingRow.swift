// Implements: REQ-MEET-001
// Implements: REQ-MEET-003
// Implements: REQ-HOME-002
import SwarmIslandCore
import SwiftUI

/// One row of Next: a symbol, a title that may wrap, one detail line and at most one button.
struct NextRow<Actions: View>: View {
    let symbol: String
    let color: ColorToken
    let title: String
    var detail: String?
    /// The first item of Next stands out.
    var isRaised = false
    @ViewBuilder let actions: Actions

    var body: some View {
        HStack(spacing: Layout.iconSpacing) {
            Image(systemName: symbol)
                .foregroundStyle(color.color)
                .frame(width: Layout.iconWidth)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: Layout.lineSpacing) {
                Text(title)
                    .islandText(.row)
                    .foregroundStyle(Theme.text.color)
                if let detail {
                    Text(detail)
                        .islandText(.detail)
                        .foregroundStyle(Theme.secondary.color)
                }
            }
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityElement(children: .combine)
            Spacer(minLength: 0)
            actions
        }
        .padding(.horizontal, Layout.rowSidePadding)
        .padding(.vertical, Layout.rowVerticalPadding)
        .frame(minHeight: Layout.rowMinHeight)
        .background {
            if isRaised {
                let shape = RoundedRectangle(cornerRadius: Layout.rowRadius)
                shape.fill(Theme.raised.color)
                    .strokeBorder(Theme.rowBorder.color, lineWidth: Layout.borderWidth)
            }
        }
    }
}

/// The next meeting on Home. Without `meeting` it is no longer in the calendar.
struct MeetingRow: View {
    let meeting: Meeting?
    let stage: MeetingStage
    var isFirst = false
    var takesFocus = false
    var send: (IslandEvent) -> Void = { _ in }

    @Environment(\.clock) private var clock
    @Environment(\.isPrivate) private var isPrivate

    var body: some View {
        let title = meeting.map { PrivateText.title(of: $0, isPrivate: isPrivate) } ?? "Meeting"
        NextRow(
            symbol: "calendar", color: Theme.meeting, title: title,
            detail: meeting?.detail(clock, stage: stage, isPrivate: isPrivate) ?? "Ended", isRaised: isFirst
        ) {
            if let meeting, stage != .ended {
                if meeting.join != nil {
                    JoinButton(meeting: meeting, stage: stage, takesFocus: takesFocus, send: send)
                } else {
                    IslandButton("View event", takesFocus: takesFocus) {
                        send(.meetings(.view(meeting.id)))
                    }
                    .accessibilityLabel("View event \(title)")
                }
            }
        }
        .opacity(meeting == nil || stage == .ended ? Theme.pastOpacity : 1)
    }
}

struct JoinButton: View {
    let meeting: Meeting
    let stage: MeetingStage
    var takesFocus = false
    let send: (IslandEvent) -> Void

    @Environment(\.isPrivate) private var isPrivate

    var body: some View {
        // The app cannot see that the user left the meeting, so a joined one keeps a button.
        let title = stage == .joined ? "Rejoin" : "Join"
        IslandButton(title, look: stage == .joined ? .bordered : .primary, takesFocus: takesFocus) {
            send(.meetings(.join(meeting.id)))
        }
        .accessibilityLabel("\(title) \(PrivateText.title(of: meeting, isPrivate: isPrivate))")
    }
}

/// Asks for the calendar, or says how to turn it on after a refusal. With access it is empty.
struct CalendarAccessRow: View {
    let access: CalendarAccess
    var takesFocus = false
    var send: (IslandEvent) -> Void = { _ in }

    var body: some View {
        switch access {
        case .granted:
            EmptyView()
        case .undecided:
            NextRow(
                symbol: "calendar", color: Theme.meeting, title: "Meetings",
                detail: "See your next meeting here"
            ) {
                IslandButton("Show meetings", takesFocus: takesFocus) { send(.meetings(.ask)) }
            }
        case .refused:
            NextRow(
                symbol: "calendar", color: Theme.secondary, title: "Calendar access is off",
                detail: "Turn it on in System Settings › Privacy & Security › Calendars."
            ) {}
        }
    }
}
