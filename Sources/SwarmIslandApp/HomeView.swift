// Implements: REQ-UI-006
// Implements: REQ-UI-009
// Implements: REQ-HOME-001
import SwarmIslandCore
import SwiftUI

struct HomeView: View {
    var shelfCount = 0
    var timer: FocusTimer?
    var send: (IslandEvent) -> Void = { _ in }
    var onSettings: () -> Void = {}

    @Environment(\.clock) private var clock
    @Environment(\.largerText) private var largerText

    var body: some View {
        VStack(spacing: Layout.sectionSpacing) {
            nothingNeedsYou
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
            Tile(title: "Settings", symbol: "gearshape", action: onSettings),
        ]
    }

    private var shelfDetail: String {
        switch shelfCount {
        case 0: "Empty"
        case 1: "1 file"
        default: "\(shelfCount) files"
        }
    }

    private var tileGrid: some View {
        let tiles = tiles
        let columns = Layout.tileColumns(count: tiles.count, largerText: largerText)
        return VStack(spacing: Layout.sectionSpacing) {
            ForEach(Array(stride(from: 0, to: tiles.count, by: columns)), id: \.self) { start in
                HStack(spacing: Layout.sectionSpacing) {
                    ForEach(tiles[start..<min(start + columns, tiles.count)]) { tile in
                        button(for: tile, isFirst: tile.id == tiles.first?.id)
                    }
                }
            }
        }
    }

    private func button(for tile: Tile, isFirst: Bool) -> some View {
        IslandButton(look: .tile, takesFocus: isFirst, action: tile.action) {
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

    private var nothingNeedsYou: some View {
        HStack(spacing: Layout.iconSpacing) {
            Image(systemName: "checkmark.circle.fill")
                .foregroundStyle(Theme.done.color)
                .frame(width: Layout.iconWidth)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: Layout.lineSpacing) {
                Text("Nothing needs you")
                    .islandText(.row)
                    .foregroundStyle(Theme.text.color)
                Text("Your next meeting and requests appear here")
                    .islandText(.detail)
                    .foregroundStyle(Theme.secondary.color)
            }
            Spacer(minLength: 0)
        }
        .padding(.horizontal, Layout.rowSidePadding)
        .padding(.vertical, Layout.rowVerticalPadding)
        .frame(minHeight: Layout.rowMinHeight)
        .accessibilityElement(children: .combine)
    }
}
