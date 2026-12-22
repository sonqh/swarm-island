// Implements: REQ-UI-006
// Implements: REQ-UI-009
import SwarmIslandCore
import SwiftUI

struct HomeView: View {
    var onSettings: () -> Void = {}

    var body: some View {
        VStack(spacing: Layout.sectionSpacing) {
            nothingNeedsYou
            Theme.hairline.color
                .frame(height: Layout.hairlineWidth)
                .accessibilityHidden(true)
            IslandButton(look: .tile, takesFocus: true, action: onSettings) {
                HStack(spacing: Layout.iconSpacing) {
                    Image(systemName: "gearshape")
                        .frame(width: Layout.iconWidth)
                        .accessibilityHidden(true)
                    Text("Settings")
                }
            }
        }
        .padding(.horizontal, Layout.openSidePadding)
        .padding(.bottom, Layout.openBottomPadding)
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
