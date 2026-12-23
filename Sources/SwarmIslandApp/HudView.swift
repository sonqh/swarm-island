// Implements: REQ-HOME-004
import SwarmIslandCore
import SwiftUI

struct HudView: View {
    let hud: Hud
    var body: some View {
        HStack(spacing: Layout.badgeSpacing) {
            Image(systemName: hud.symbol == .done ? "checkmark" : "exclamationmark.triangle.fill")
                .islandText(.tile)
                .foregroundStyle((hud.symbol == .done ? Theme.done : Theme.attention).color)
                .frame(width: Layout.badgeSize, height: Layout.badgeSize)
                .background(Theme.raised.color, in: Circle())
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: Layout.lineSpacing) {
                Text(hud.title)
                    .islandText(.row)
                    .foregroundStyle(Theme.text.color)
                if !hud.detail.isEmpty {
                    Text(hud.detail)
                        .islandText(.detail)
                        .foregroundStyle(Theme.secondary.color)
                        .truncationMode(.middle)  // The end of a file name matters.
                }
            }
            .lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, Layout.peekSidePadding)
        .padding(.top, Layout.peekTopPadding)
        .padding(.bottom, Layout.peekBottomPadding)
        .accessibilityElement(children: .combine)
    }
}
