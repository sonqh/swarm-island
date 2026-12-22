// Implements: REQ-UI-003
import CoreGraphics
import Foundation

public enum IslandMode: Equatable, Sendable {
    case idle, compact, peek, open
}

public enum Layout {
    public static func mode(for presentation: Presentation) -> IslandMode { .idle }

    /// `contentHeight` counts for Peek and the open island. The closed modes are as high as the camera.
    public static func size(
        for mode: IslandMode, camera: CGSize, screen: CGSize, contentHeight: CGFloat, largerText: Bool
    ) -> CGSize {
        .zero
    }

    public static func bottomCornerRadius(for mode: IslandMode) -> CGFloat { 0 }

    public static func panelFrame(size: CGSize, camera: CGRect, screen: CGRect) -> CGRect { .zero }

    /// The camera to draw at, or nil when the menu bar takes over.
    public static func usableCamera(_ geometry: DisplayGeometry) -> CGRect? { nil }
}
