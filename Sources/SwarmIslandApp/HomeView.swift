// Implements: REQ-UI-006
// Implements: REQ-UI-009
import SwarmIslandCore
import SwiftUI

struct HomeView: View {
    var largerText = false
    var onSettings: () -> Void = {}

    @FocusState private var settingsHasFocus: Bool

    var body: some View {
        VStack(spacing: Layout.sectionSpacing) {
            nothingNeedsYou
            Theme.hairline.color
                .frame(height: Layout.hairlineWidth)
                .accessibilityHidden(true)
            Button(action: onSettings) {
                HStack(spacing: Layout.iconSpacing) {
                    Image(systemName: "gearshape")
                        .frame(width: Layout.iconWidth)
                        .accessibilityHidden(true)
                    Text("Settings")
                }
                .font(Theme.font(.tile, largerText: largerText))
                .foregroundStyle(Theme.text.color)
            }
            .buttonStyle(TileButtonStyle(isFocused: settingsHasFocus))
            // A button takes the keyboard only with Keyboard navigation on. REQ-UI-006 has no such condition.
            .focusable(interactions: .edit)
            .focused($settingsHasFocus)
            .focusEffectDisabled()
            .onKeyPress(keys: [.space, .return], phases: .down) { _ in
                onSettings()
                return .handled
            }
            .onAppear { settingsHasFocus = true }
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
                    .font(Theme.font(.row, largerText: largerText))
                    .foregroundStyle(Theme.text.color)
                Text("Your next meeting and requests appear here")
                    .font(Theme.font(.detail, largerText: largerText))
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

/// A tile of the grid. It shows the pointer, the keyboard focus and, with Increase Contrast, a border.
private struct TileButtonStyle: ButtonStyle {
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        Tile(configuration: configuration, isFocused: isFocused)
    }

    private struct Tile: View {
        let configuration: Configuration
        let isFocused: Bool

        @Environment(\.colorSchemeContrast) private var contrast
        @State private var isHovered = false

        var body: some View {
            let shape = RoundedRectangle(cornerRadius: Layout.rowRadius)
            configuration.label
                .padding(.horizontal, Layout.rowSidePadding)
                .frame(maxWidth: .infinity, minHeight: Layout.rowMinHeight, alignment: .leading)
                .background(
                    shape.fill((isHovered || configuration.isPressed ? Theme.hover : Theme.raised).color)
                )
                .overlay {
                    if isFocused {
                        shape.strokeBorder(Theme.focusRing.color, lineWidth: Layout.focusRingWidth)
                    } else if contrast == .increased {
                        shape.strokeBorder(Theme.contrastBorder.color, lineWidth: Layout.borderWidth)
                    }
                }
                .contentShape(shape)
                .onHover { isHovered = $0 }
        }
    }
}
