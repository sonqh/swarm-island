// Implements: REQ-UI-003
import CoreGraphics
import Foundation

public enum IslandMode: Equatable, Sendable {
    case idle, compact, peek, open
}

public enum Layout {
    private static let compactSide: CGFloat = 52
    private static let largeCompactSide: CGFloat = 64
    private static let peekWidth: CGFloat = 360
    private static let openWidth: CGFloat = 520
    private static let screenMargin: CGFloat = 24
    private static let openBottomMargin: CGFloat = 46
    private static let minimumBesideCamera: CGFloat = 300

    public static func mode(for presentation: Presentation) -> IslandMode {
        switch presentation {
        case .closed: .idle
        case .peek: .peek
        case .open: .open
        }
    }

    /// `contentHeight` counts for Peek and the open island. The closed modes are as high as the camera.
    public static func size(
        for mode: IslandMode, camera: CGSize, screen: CGSize, contentHeight: CGFloat, largerText: Bool
    ) -> CGSize {
        let size =
            switch mode {
            case .idle: camera
            case .compact:
                CGSize(
                    width: camera.width + 2 * (largerText ? largeCompactSide : compactSide),
                    height: camera.height)
            case .peek: CGSize(width: peekWidth, height: contentHeight)
            case .open: CGSize(width: openWidth, height: min(contentHeight, screen.height - openBottomMargin))
            }
        return CGSize(width: min(size.width, screen.width - screenMargin), height: size.height)
    }

    public static func bottomCornerRadius(for mode: IslandMode) -> CGFloat {
        switch mode {
        case .idle, .compact: 10
        case .peek: 22
        case .open: 26
        }
    }

    public static func panelFrame(size: CGSize, camera: CGRect, screen: CGRect) -> CGRect {
        CGRect(
            x: camera.midX - size.width / 2, y: screen.maxY - size.height, width: size.width,
            height: size.height)
    }

    /// The camera to draw at, or nil when the menu bar takes over.
    public static func usableCamera(_ geometry: DisplayGeometry) -> CGRect? {
        guard let camera = geometry.camera else { return nil }
        let beside = min(camera.minX - geometry.screen.minX, geometry.screen.maxX - camera.maxX)
        return beside >= minimumBesideCamera ? camera : nil
    }
}
