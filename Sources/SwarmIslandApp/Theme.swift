// Implements: REQ-UI-009
import SwiftUI

struct ColorToken: Equatable, Sendable {
    let hex: UInt32

    init(_ hex: UInt32) { self.hex = hex }
}

enum Theme {
    static let background = ColorToken(0)
    static let raised = ColorToken(0)
    static let hover = ColorToken(0)
    static let text = ColorToken(0)
    static let secondary = ColorToken(0)
    static let attention = ColorToken(0)
    static let done = ColorToken(0)
    static let failed = ColorToken(0)
    static let meeting = ColorToken(0)
    static let primary = ColorToken(0)
    static let onPrimary = ColorToken(0)
}
