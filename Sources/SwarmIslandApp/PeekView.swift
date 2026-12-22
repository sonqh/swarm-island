// Implements: REQ-UI-001
import SwarmIslandCore
import SwiftUI

struct PeekView: View {
    var largerText = false

    var body: some View {
        VStack(alignment: .leading, spacing: Layout.lineSpacing) {
            Text("SwarmIsland")
                .font(Theme.font(.row, largerText: largerText))
                .foregroundStyle(Theme.text.color)
            Text("Click to open Home")
                .font(Theme.font(.detail, largerText: largerText))
                .foregroundStyle(Theme.secondary.color)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, Layout.peekSidePadding)
        .padding(.top, Layout.peekTopPadding)
        .padding(.bottom, Layout.peekBottomPadding)
    }
}
