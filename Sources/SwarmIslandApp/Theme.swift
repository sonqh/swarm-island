// Implements: REQ-UI-009
import SwiftUI

struct ColorToken: Equatable, Sendable {
    let hex: UInt32

    init(_ hex: UInt32) { self.hex = hex }

    var color: Color {
        Color(
            .sRGB, red: Double(hex >> 16 & 0xFF) / 255, green: Double(hex >> 8 & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255)
    }
}

enum TextStyle: CaseIterable {
    case title, field, row, button, primaryButton, largeButton, largePrimaryButton
    case tile, note, detail, caption, largeTime
}

/// Every color, font size and duration. The island is black in light and dark mode.
enum Theme {
    static let background = ColorToken(0x000000)
    static let raised = ColorToken(0x1C1C1E)
    static let hover = ColorToken(0x2C2C2E)
    static let border = ColorToken(0x636366)
    static let contrastBorder = ColorToken(0x8E8E93)
    static let hairline = ColorToken(0x2C2C2E)
    static let text = ColorToken(0xF5F5F7)
    static let secondary = ColorToken(0xA8A8AE)
    static let attention = ColorToken(0xFFB340)
    static let done = ColorToken(0x63D978)
    static let failed = ColorToken(0xFF8A80)
    static let meeting = ColorToken(0x6CB4FF)
    static let focusRing = ColorToken(0x4DA3FF)
    static let primary = ColorToken(0x0071E3)
    static let rowHover = ColorToken(0x141416)
    static let rowBorder = ColorToken(0x3A3A3C)
    static let selection = ColorToken(0x10243A)
    static let selectionBorder = ColorToken(0x2F6FB3)
    static let primaryHover = ColorToken(0x0063C6)
    static let onPrimary = ColorToken(0xFFFFFF)

    static let disabledOpacity = 0.45
    static let pastOpacity = 0.5
    static let dropOpacity = 0.22

    private static let largerTextScale: CGFloat = 1.2

    static func font(_ style: TextStyle, largerText: Bool) -> Font {
        let size: CGFloat =
            switch style {
            case .largeTime: 44
            case .title, .field: 15
            case .row: 14.5
            case .largeButton, .largePrimaryButton: 14
            case .button, .primaryButton: 13.5
            case .tile, .note: 13
            case .detail: 12.5
            case .caption: 11.5
            }
        let weight: Font.Weight =
            switch style {
            case .largeTime, .title, .row, .primaryButton, .largePrimaryButton, .tile: .semibold
            case .button, .largeButton: .medium
            case .field, .note, .detail, .caption: .regular
            }
        return .system(size: largerText ? size * largerTextScale : size, weight: weight)
    }

    /// No motion with Reduce Motion.
    static func motion(opening: Bool, reduceMotion: Bool) -> Animation? {
        if reduceMotion { return nil }
        return opening ? .easeOut(duration: 0.160) : .easeIn(duration: 0.120)
    }
}

extension EnvironmentValues {
    /// The setting "Larger text".
    @Entry var largerText = false
    @Entry var isPrivate = false
}

extension View {
    func islandText(_ style: TextStyle) -> some View { modifier(IslandText(style: style)) }
}

private struct IslandText: ViewModifier {
    let style: TextStyle

    @Environment(\.largerText) private var largerText

    func body(content: Content) -> some View {
        content.font(Theme.font(style, largerText: largerText))
    }
}
