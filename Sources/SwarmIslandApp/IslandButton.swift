// Implements: REQ-UI-006
// Implements: REQ-UI-009
import SwarmIslandCore
import SwiftUI

/// Every button of the open island. It shows the pointer, the keyboard focus and Increase Contrast.
struct IslandButton<Label: View>: View {
    enum Look: Equatable {
        case tile, primary, bordered, plain
        /// A circle for one symbol.
        case round
        case row(isSelected: Bool)
    }

    var look = Look.bordered
    var isLarge = false
    /// Takes the keyboard when it appears or when it becomes the first control. One control of a screen has this.
    var takesFocus = false
    /// Takes the keyboard when the button that had it is gone. Only a safe action has this.
    var catchesFocus = false
    let action: () -> Void
    @ViewBuilder let label: Label

    @Environment(\.isEnabled) private var isEnabled
    @FocusState private var isFocused: Bool

    var body: some View {
        Button(action: action) { label }
            .buttonStyle(IslandButtonStyle(look: look, isLarge: isLarge, isFocused: isFocused))
            // A button takes the keyboard only with Keyboard navigation on. REQ-UI-006 has no such condition.
            .focusable(isEnabled, interactions: .edit)
            .focused($isFocused)
            .focusEffectDisabled()
            .onKeyPress(keys: [.space, .return], phases: .down) { _ in
                action()
                return .handled
            }
            .modifier(
                TakesScreenFocus(takesFocus: takesFocus, catchesFocus: catchesFocus, isFocused: $isFocused))
    }
}

extension IslandButton where Label == Text {
    init(
        _ title: String, look: Look = .bordered, isLarge: Bool = false, takesFocus: Bool = false,
        catchesFocus: Bool = false,
        action: @escaping () -> Void
    ) {
        self.init(
            look: look, isLarge: isLarge, takesFocus: takesFocus, catchesFocus: catchesFocus, action: action
        ) { Text(title) }
    }
}

private struct IslandButtonStyle<Label: View>: ButtonStyle {
    let look: IslandButton<Label>.Look
    let isLarge: Bool
    let isFocused: Bool

    func makeBody(configuration: Configuration) -> some View {
        Face(configuration: configuration, look: look, isLarge: isLarge, isFocused: isFocused)
    }

    private struct Face: View {
        let configuration: Configuration
        let look: IslandButton<Label>.Look
        let isLarge: Bool
        let isFocused: Bool

        @Environment(\.colorSchemeContrast) private var contrast
        @Environment(\.isEnabled) private var isEnabled
        @State private var isHovered = false

        var body: some View {
            if isWide {
                face(RoundedRectangle(cornerRadius: Layout.rowRadius))
            } else {
                // A rectangle with a radius of half its height gets a vertical line at each end of its border.
                face(Capsule())
            }
        }

        private func face(_ shape: some InsettableShape) -> some View {
            configuration.label
                .islandText(text)
                .foregroundStyle((look == .primary ? Theme.onPrimary : Theme.text).color)
                .padding(.horizontal, sidePadding)
                .frame(
                    minWidth: look == .round ? height : nil, maxWidth: isWide ? .infinity : nil,
                    minHeight: height, alignment: look == .round ? .center : .leading
                )
                .background(shape.fill(fill))
                .overlay {
                    if isFocused {
                        shape.strokeBorder(Theme.focusRing.color, lineWidth: Layout.focusRingWidth)
                    } else if let border {
                        shape.strokeBorder(border.color, lineWidth: Layout.borderWidth)
                    }
                }
                .contentShape(shape)
                .opacity(isEnabled ? 1 : Theme.disabledOpacity)
                .onHover { isHovered = $0 }
        }

        private var text: TextStyle {
            if isWide { return .tile }
            if look == .primary { return isLarge ? .largePrimaryButton : .primaryButton }
            return isLarge ? .largeButton : .button
        }

        /// As wide as its place, with rows of text.
        private var isWide: Bool {
            if case .row = look { true } else { look == .tile }
        }

        private var height: CGFloat {
            isWide
                ? Layout.rowMinHeight : isLarge ? Layout.largeButtonHeight : Layout.buttonHeight
        }

        private var sidePadding: CGFloat {
            switch look {
            case .tile, .row: Layout.rowSidePadding
            case .plain: Layout.plainButtonSidePadding
            case .round: 0
            case .primary, .bordered:
                isLarge ? Layout.largeButtonSidePadding : Layout.buttonSidePadding
            }
        }

        private var fill: Color {
            let isLit = isEnabled && (isHovered || configuration.isPressed)
            return switch look {
            case .primary: (isLit ? Theme.primaryHover : Theme.primary).color
            case .plain: isLit ? Theme.raised.color : .clear
            case .row(let isSelected):
                isSelected ? Theme.selection.color : isLit ? Theme.rowHover.color : .clear
            case .tile, .bordered, .round: (isLit ? Theme.hover : Theme.raised).color
            }
        }

        private var border: ColorToken? {
            if contrast == .increased { return Theme.contrastBorder }
            if look == .row(isSelected: true) { return Theme.selectionBorder }
            return look == .bordered || look == .round ? Theme.border : nil
        }
    }
}
