// Implements: REQ-UI-003
import CoreGraphics
import Foundation

public enum IslandMode: Equatable, Sendable {
    case idle, compact, hud, peek, open, drop
}

public enum Layout {
    public static let openSidePadding: CGFloat = 18
    public static let openBottomPadding: CGFloat = 16
    public static let peekSidePadding: CGFloat = 22
    public static let peekTopPadding: CGFloat = 4
    public static let peekBottomPadding: CGFloat = 14
    public static let sectionSpacing: CGFloat = 8
    public static let lineSpacing: CGFloat = 1
    public static let rowMinHeight: CGFloat = 48
    public static let rowRadius: CGFloat = 14
    public static let rowSidePadding: CGFloat = 10
    public static let rowVerticalPadding: CGFloat = 8
    public static let iconWidth: CGFloat = 24
    public static let tileIconSpacing: CGFloat = 8
    public static let iconSpacing: CGFloat = 12
    public static let groupSpacing: CGFloat = 10
    public static let buttonHeight: CGFloat = 32
    public static let largeButtonHeight: CGFloat = 40
    public static let buttonSidePadding: CGFloat = 14
    public static let plainButtonSidePadding: CGFloat = 8
    public static let largeButtonSidePadding: CGFloat = 16
    public static let buttonSpacing: CGFloat = 8
    /// Above a row of buttons or a note, and above the last row of a form.
    public static let noteSpacing: CGFloat = 12
    public static let actionSpacing: CGFloat = 14
    public static let unitSpacing: CGFloat = 6
    public static let minutesFieldWidth: CGFloat = 70
    public static let listHeight: CGFloat = 300
    public static let fieldRadius: CGFloat = 10
    public static let noteMinHeight: CGFloat = 44
    public static let noteLeadingPadding: CGFloat = 12
    public static let notePadding: CGFloat = 6
    public static let dropRadius: CGFloat = 16
    public static let dropBorderWidth: CGFloat = 1.5
    public static let dropMargin: CGFloat = 14
    public static let dropTopMargin: CGFloat = 2
    public static let dropSidePadding: CGFloat = 16
    public static let dropVerticalPadding: CGFloat = 14
    public static let listSpacing: CGFloat = 2
    public static let checkboxWidth: CGFloat = 18
    public static let fileIconSize: CGFloat = 32
    /// After the checkbox of the row.
    public static let fileIconLeading: CGFloat = checkboxWidth + badgeSpacing
    public static let badgeSize: CGFloat = 28
    public static let badgeSpacing: CGFloat = 10
    public static let borderWidth: CGFloat = 1
    public static let focusRingWidth: CGFloat = 2

    public static let settingsWidth: CGFloat = 480

    /// Between the camera and the first row of an open screen.
    public static let openTopPadding: CGFloat = 10
    public static let hairlineWidth: CGFloat = 1

    public static let menuBarHeight: CGFloat = 24
    /// Above the content when no camera keeps it away from the top edge.
    public static let freeTopPadding: CGFloat = 16

    public static let compactMinimumScale: CGFloat = 0.8

    private static let tileWidth: CGFloat = 98
    private static let largeTileWidth: CGFloat = 132
    private static let menuBarGap: CGFloat = 4
    private static let compactSide: CGFloat = 52
    private static let largeCompactSide: CGFloat = 64
    private static let peekWidth: CGFloat = 360
    private static let dropWidth: CGFloat = 380
    private static let openWidth: CGFloat = 520
    private static let screenMargin: CGFloat = 24
    private static let openBottomMargin: CGFloat = 46
    private static let concaveRadius: CGFloat = 10
    private static let minimumBesideCamera: CGFloat = 300

    public static func mode(for state: IslandState) -> IslandMode {
        if state.isDropTarget { return .drop }
        return switch state.presentation {
        case .open: .open
        case .peek: .peek
        case .closed: state.hud != nil ? .hud : state.glance.activity != nil ? .compact : .idle
        }
    }

    /// One row when each tile has the room for its texts, otherwise two columns.
    public static func tileColumns(count: Int, largerText: Bool) -> Int {
        let room = openWidth - 2 * openSidePadding - CGFloat(count - 1) * sectionSpacing
        return room / CGFloat(count) >= (largerText ? largeTileWidth : tileWidth) ? count : 2
    }

    /// The column of the times on Today.
    public static func timeWidth(hasPeriod: Bool, largerText: Bool) -> CGFloat {
        (hasPeriod ? 60 : 40) * (largerText ? 1.2 : 1)
    }

    /// The room for the Back button on one side of the camera.
    public static func backWidth(camera: CGSize) -> CGFloat {
        (openWidth - camera.width) / 2 - openSidePadding
    }

    /// `contentHeight` counts for the modes with content below the camera. The others are as high as the camera.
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
            case .hud, .peek: CGSize(width: peekWidth, height: contentHeight)
            case .drop: CGSize(width: dropWidth, height: contentHeight)
            case .open: CGSize(width: openWidth, height: min(contentHeight, screen.height - openBottomMargin))
            }
        return CGSize(width: min(size.width, screen.width - screenMargin), height: size.height)
    }

    public static func bottomCornerRadius(for mode: IslandMode) -> CGFloat {
        switch mode {
        case .idle, .compact: 10
        case .hud, .peek, .drop: 22
        case .open: 26
        }
    }

    /// The radius of the concave corners at the top edge. The shape needs this much more room on each side.
    public static func concaveTopRadius(for mode: IslandMode) -> CGFloat {
        switch mode {
        case .idle, .compact: 0
        case .hud, .peek, .open, .drop: concaveRadius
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

    /// Centered, and a little above the middle, as macOS places a new window.
    public static func settingsOrigin(size: CGSize, screen: CGRect) -> CGPoint {
        CGPoint(x: screen.midX - size.width / 2, y: screen.minY + (screen.height - size.height) * 2 / 3)
    }

    /// Below the menu bar and centered on the entry, but inside the screen.
    public static func menuBarPanelFrame(size: CGSize, entry: CGRect, screen: CGRect) -> CGRect {
        let margin = screenMargin / 2
        let x = min(max(entry.midX - size.width / 2, screen.minX + margin), screen.maxX - margin - size.width)
        return CGRect(
            x: x, y: entry.minY - menuBarGap - size.height, width: size.width, height: size.height)
    }
}
