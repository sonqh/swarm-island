// Implements: REQ-SHELF-002
import SwarmIslandCore
import SwiftUI

struct DropView: View {
    let files: Int

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: Layout.dropRadius)
        HStack(spacing: Layout.iconSpacing) {
            Image(systemName: "tray.and.arrow.down")
                .islandText(.title)
                .frame(width: Layout.iconWidth)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: Layout.lineSpacing) {
                Text(files == 1 ? "Keep in Shelf" : "Keep \(files) files in Shelf")
                    .islandText(.row)
                Text("Saves a reference. Nothing is sent.")
                    .islandText(.detail)
                    .foregroundStyle(Theme.secondary.color)
            }
            Spacer(minLength: 0)
        }
        .foregroundStyle(Theme.text.color)
        .padding(.horizontal, Layout.dropSidePadding)
        .padding(.vertical, Layout.dropVerticalPadding)
        .background(Theme.primary.color.opacity(Theme.dropOpacity), in: shape)
        .overlay { shape.strokeBorder(Theme.focusRing.color, lineWidth: Layout.dropBorderWidth) }
        .padding(.horizontal, Layout.dropMargin)
        .padding(.top, Layout.dropTopMargin)
        .padding(.bottom, Layout.dropMargin)
        .accessibilityElement(children: .combine)
    }
}
