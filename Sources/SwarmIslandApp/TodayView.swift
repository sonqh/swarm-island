// Implements: REQ-MEET-001
// Implements: REQ-MEET-003
import SwarmIslandCore
import SwiftUI

/// The meetings of today. An event that the user wants to view shows its details in its row, also when it is
/// tomorrow.
struct TodayView: View {
    let state: IslandState
    var send: (IslandEvent) -> Void = { _ in }

    /// Longer lists scroll, because the island must stay inside the screen.
    private static let visibleRows = 6

    private var meetings: [Meeting] {
        state.meetings.filter { !$0.isTomorrow || $0.id == state.viewedMeeting }
    }

    /// The first meeting with a Join button. Without one the Back button has the keyboard. After View event only
    /// that event counts, or the next Return would join another meeting.
    static func firstControl(_ state: IslandState) -> Meeting.ID? {
        let meeting = state.meetings.first { meeting in
            let counts =
                if let viewed = state.viewedMeeting { meeting.id == viewed } else { !meeting.isTomorrow }
            return counts && meeting.join != nil && state.glance.stage(of: meeting) != .ended
        }
        return meeting?.id
    }

    var body: some View {
        VStack(alignment: .leading, spacing: Layout.groupSpacing) {
            Text("Today")
                .islandText(.title)
                .foregroundStyle(Theme.text.color)
                .accessibilityAddTraits(.isHeader)
            if state.calendarAccess != .granted {
                CalendarAccessRow(access: state.calendarAccess, takesFocus: true, send: send)
            } else if meetings.isEmpty {
                Text("No meetings today")
                    .islandText(.detail)
                    .foregroundStyle(Theme.secondary.color)
            } else if meetings.count > Self.visibleRows {
                ScrollViewReader { proxy in
                    ScrollView { rows }
                        .frame(height: Layout.listHeight)
                        .onAppear {
                            let first = meetings.first { state.glance.stage(of: $0) != .ended }
                            proxy.scrollTo(state.viewedMeeting ?? first?.id, anchor: .top)
                        }
                }
            } else {
                rows
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, Layout.openSidePadding)
        .padding(.bottom, Layout.openBottomPadding)
    }

    private var rows: some View {
        let first = Self.firstControl(state)
        return VStack(spacing: Layout.listSpacing) {
            ForEach(meetings) { meeting in
                TodayRow(
                    meeting: meeting, stage: state.glance.stage(of: meeting),
                    isViewed: meeting.id == state.viewedMeeting, takesFocus: meeting.id == first, send: send)
            }
        }
    }
}

private struct TodayRow: View {
    let meeting: Meeting
    let stage: MeetingStage
    let isViewed: Bool
    let takesFocus: Bool
    let send: (IslandEvent) -> Void

    @Environment(\.clock) private var clock
    @Environment(\.largerText) private var largerText
    @Environment(\.isPrivate) private var isPrivate

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: Layout.iconSpacing) {
            HStack(alignment: .firstTextBaseline, spacing: Layout.iconSpacing) {
                Text(clock.time(meeting.start))
                    .islandText(.detail)
                    .monospacedDigit()
                    .foregroundStyle(Theme.secondary.color)
                    .frame(
                        width: Layout.timeWidth(hasPeriod: clock.hasPeriod, largerText: largerText),
                        alignment: .leading)
                VStack(alignment: .leading, spacing: Layout.lineSpacing) {
                    Text(PrivateText.title(of: meeting, isPrivate: isPrivate))
                        .islandText(.row)
                        .foregroundStyle(Theme.text.color)
                    ForEach(details, id: \.self) { detail in
                        Text(detail)
                            .islandText(.detail)
                            .foregroundStyle(Theme.secondary.color)
                    }
                }
                .fixedSize(horizontal: false, vertical: true)
            }
            .accessibilityElement(children: .combine)
            Spacer(minLength: 0)
            if meeting.join != nil, stage != .ended {
                JoinButton(meeting: meeting, stage: stage, takesFocus: takesFocus, send: send)
            }
        }
        .padding(.horizontal, Layout.rowSidePadding)
        .padding(.vertical, Layout.notePadding)
        .frame(minHeight: Layout.noteMinHeight)
        .background {
            if isViewed { RoundedRectangle(cornerRadius: Layout.rowRadius).fill(Theme.raised.color) }
        }
        .opacity(stage == .ended ? Theme.pastOpacity : 1)
    }

    private var details: [String] {
        let location = PrivateText.place(of: meeting, isPrivate: isPrivate)
        let link = meeting.join?.service ?? "No meeting link"
        if isViewed {
            let times = "\(clock.time(meeting.start)) to \(clock.time(meeting.end))"
            return [meeting.isTomorrow ? "Tomorrow, \(times)" : times, location, link]
                .compactMap(\.self)
        }
        let place = meeting.join?.service ?? location ?? link
        return switch stage {
        case .ended: ["Ended · \(place)"]
        case .joined: ["In meeting · \(place)"]
        case .started, .upcoming: [place]
        }
    }
}
