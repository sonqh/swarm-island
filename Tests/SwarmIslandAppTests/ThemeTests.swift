import Foundation
import SwiftUI
import Testing

@testable import SwarmIslandApp

/// The contrast ratio of WCAG 2.
private func contrast(_ first: ColorToken, _ second: ColorToken) -> Double {
    func luminance(_ token: ColorToken) -> Double {
        let channels = [16, 8, 0].map { shift -> Double in
            let value = Double(token.hex >> UInt32(shift) & 0xFF) / 255
            return value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4)
        }
        return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
    }
    let (a, b) = (luminance(first), luminance(second))
    return (max(a, b) + 0.05) / (min(a, b) + 0.05)
}

struct ThemeTests {
    @Test func theRatioOfBlackAndWhiteIs21() {
        #expect(abs(contrast(ColorToken(0x000000), ColorToken(0xFFFFFF)) - 21) < 0.001)
    }

    // Covers: SCN-UI-009-2
    @Test(arguments: [
        Theme.text, Theme.secondary, Theme.attention, Theme.done, Theme.failed, Theme.meeting,
    ])
    func everyTextColorIsLegibleOnEverySurface(text: ColorToken) {
        for surface in [Theme.background, Theme.raised, Theme.hover] {
            #expect(contrast(text, surface) >= 4.5, "\(text.hex) on \(surface.hex)")
        }
    }

    // Covers: SCN-UI-009-2
    @Test func theTextOfThePrimaryButtonIsLegible() {
        for surface in [Theme.primary, Theme.primaryHover] {
            #expect(contrast(Theme.onPrimary, surface) >= 4.5)
        }
    }

    // Covers: REQ-UI-009
    @Test func theTitlesOfRowsAndTilesAreSemibold() {
        #expect(Theme.font(.row, largerText: false) == .system(size: 14.5, weight: .semibold))
        #expect(Theme.font(.tile, largerText: false) == .system(size: 13, weight: .semibold))
        #expect(Theme.font(.detail, largerText: false) == .system(size: 12.5, weight: .regular))
    }
}
