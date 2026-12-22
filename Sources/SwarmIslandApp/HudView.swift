// Implements: REQ-HOME-004
import SwarmIslandCore
import SwiftUI

struct HudView: View {
    let hud: Hud
    var largerText = false

    var body: some View {
        HStack(spacing: Layout.badgeSpacing) {
            Image(systemName: hud.symbol == .done ? "checkmark" : "exclamationmark.triangle.fill")
                .font(Theme.font(.tile, largerText: largerText))
                .foregroundStyle((hud.symbol == .done ? Theme.done : Theme.attention).color)
                .frame(width: Layout.badgeSize, height: Layout.badgeSize)
                .background(Theme.raised.color, in: Circle())
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: Layout.lineSpacing) {
                Text(hud.title)
                    .font(Theme.font(.row, largerText: largerText))
                    .foregroundStyle(Theme.text.color)
                if !hud.detail.isEmpty {
                    Text(hud.detail)
                        .font(Theme.font(.detail, largerText: largerText))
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
