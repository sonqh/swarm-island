// Implements: REQ-UI-006
// Implements: REQ-UI-009
// Implements: REQ-HOME-001
// Implements: REQ-HOME-002
import SwarmIslandCore
import SwiftUI

struct HomeView: View {
    let state: IslandState
    var send: (IslandEvent) -> Void = { _ in }
    var onSettings: () -> Void = {}

    @Environment(\.clock) private var clock
    @Environment(\.largerText) private var largerText
    /// The control that had the keyboard when Home opened. A meeting that comes later does not take it.
    @State private var firstControl: String?

    private var timer: FocusTimer? { state.timer }

    var body: some View {
        VStack(spacing: Layout.sectionSpacing) {
            next
            Theme.hairline.color
                .frame(height: Layout.hairlineWidth)
                .accessibilityHidden(true)
            tileGrid
            if let timer, case .finished = timer.phase {
                FinishedTimerRow(timer: timer, send: send)
                    .padding(.top, Layout.noteSpacing - Layout.sectionSpacing)
            }
        }
        .padding(.horizontal, Layout.openSidePadding)
        .padding(.bottom, Layout.openBottomPadding)
        .onAppear { firstControl = controls.first ?? tiles[0].id }
        .onChange(of: controls) { _, controls in
            // The button that had the keyboard is gone.
            if let firstControl, !controls.contains(firstControl) { self.firstControl = tiles[0].id }
        }
    }

    private static let accessID = "calendar"

    /// The controls above the tiles.
    private var controls: [String] {
        let rows = state.next.filter { item in
            meeting(of: item).map { state.glance.stage(of: $0) != .ended } ?? false
        }
        return rows.map(\.id) + (state.calendarAccess == .undecided ? [Self.accessID] : [])
    }

    private func meeting(of item: NextItem) -> Meeting? {
        state.meetings.first { Meetings.itemID($0) == item.id }
    }

    private var next: some View {
        VStack(spacing: Layout.listSpacing) {
            ForEach(state.next) { item in
                let meeting = meeting(of: item)
                MeetingRow(
                    meeting: meeting, stage: meeting.map { state.glance.stage(of: $0) } ?? .ended,
                    isFirst: item.id == state.next.first?.id, takesFocus: item.id == firstControl, send: send)
            }
            if state.next.isEmpty {
                NextRow(
                    symbol: "checkmark.circle.fill", color: Theme.done, title: "Nothing needs you",
                    detail: state.calendarAccess == .granted ? "No meetings today or tomorrow" : nil
                ) {}
            }
            CalendarAccessRow(
                access: state.calendarAccess, takesFocus: firstControl == Self.accessID, send: send)
        }
    }

    private struct Tile: Identifiable {
        var title: String
        var symbol: String
        var detail: String?
        var action: () -> Void

        var id: String { title }
    }

    private var tiles: [Tile] {
        [
            Tile(title: "Shelf", symbol: "tray", detail: shelfDetail) { send(.show(.shelf)) },
            Tile(title: "Timer", symbol: "timer", detail: timer?.tileDetail(clock) ?? "Off") {
                send(.show(.timer))
            },
            Tile(title: "Today", symbol: "calendar", detail: todayDetail) { send(.show(.today)) },
            Tile(title: "Settings", symbol: "gearshape", action: onSettings),
        ]
    }

    private var shelfDetail: String {
        switch state.shelf.items.count {
        case 0: "Empty"
        case 1: "1 file"
        case let count: "\(count) files"
        }
    }

    /// Counts the meetings of today that are not over, without the next one.
    private var todayDetail: String {
        guard state.calendarAccess == .granted else { return "Off" }
        let count = state.meetings.count { !$0.isTomorrow && state.glance.ahead.contains($0.id) }
        return count == 0 ? "No meetings" : count == 1 ? "No more" : "\(count - 1) more"
    }

    private var tileGrid: some View {
        let tiles = tiles
        let columns = Layout.tileColumns(count: tiles.count, largerText: largerText)
        return VStack(spacing: Layout.sectionSpacing) {
            ForEach(Array(stride(from: 0, to: tiles.count, by: columns)), id: \.self) { start in
                HStack(spacing: Layout.sectionSpacing) {
                    ForEach(tiles[start..<min(start + columns, tiles.count)]) { tile in
                        button(for: tile, takesFocus: tile.id == firstControl)
                    }
                }
            }
        }
    }

    private func button(for tile: Tile, takesFocus: Bool) -> some View {
        IslandButton(look: .tile, takesFocus: takesFocus, action: tile.action) {
            HStack(spacing: Layout.tileIconSpacing) {
                Image(systemName: tile.symbol)
                    .frame(width: Layout.iconWidth)
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 0) {
                    Text(tile.title)
                    if let detail = tile.detail {
                        Text(detail)
                            .islandText(.caption)
                            .foregroundStyle(Theme.secondary.color)
                    }
                }
                .lineLimit(1)
            }
        }
    }
}
