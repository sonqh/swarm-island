// Implements: REQ-UI-001
// Implements: REQ-HOME-003
import SwarmIslandCore
import SwiftUI

struct PeekView: View {
    let glance: Glance

    @Environment(\.clock) private var clock

    var body: some View {
        let look = glance.activity?.look(clock)
        VStack(alignment: .leading, spacing: Layout.lineSpacing) {
            Text(look?.title ?? "SwarmIsland")
                .islandText(.row)
                .foregroundStyle(Theme.text.color)
            Group {
                if let look { Text(look.detail) }
                if let meeting { Text(meeting) }
                Text("Click to open Home")
            }
            .islandText(.detail)
            .foregroundStyle(Theme.secondary.color)
        }
        .lineLimit(1)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, Layout.peekSidePadding)
        .padding(.top, Layout.peekTopPadding)
        .padding(.bottom, Layout.peekBottomPadding)
    }

    /// The meeting that is not the activity.
    private var meeting: String? {
        if let also = glance.also { return "Also: \(also.title)" }
        guard let next = glance.next, glance.activity != .meeting(next) else { return nil }
        return "\(next.title)\(next.isTomorrow ? " tomorrow" : "") at \(clock.time(next.start))"
    }
}
