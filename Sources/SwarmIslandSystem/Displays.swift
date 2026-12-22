// Implements: REQ-UI-003
import AppKit
import SwarmIslandCore

/// What the choice of a screen needs from one `NSScreen`.
public struct ScreenInfo: Equatable, Sendable {
    public var frame: CGRect
    public var topInset: CGFloat
    public var left: CGRect?
    public var right: CGRect?
    public var isBuiltIn: Bool

    /// The areas beside the camera touch the top corners of the screen. So their sizes and `frame` give
    /// their place, whatever coordinates AppKit uses for them.
    public init(frame: CGRect, topInset: CGFloat, leftSize: CGSize?, rightSize: CGSize?, isBuiltIn: Bool) {
        self.frame = frame
        self.topInset = topInset
        left = leftSize.map {
            CGRect(x: frame.minX, y: frame.maxY - $0.height, width: $0.width, height: $0.height)
        }
        right = rightSize.map {
            CGRect(x: frame.maxX - $0.width, y: frame.maxY - $0.height, width: $0.width, height: $0.height)
        }
        self.isBuiltIn = isBuiltIn
    }
}

/// A screen with a camera, the built-in one first. Else the first screen, which has the menu bar.
public func displayGeometry(of screens: [ScreenInfo]) -> DisplayGeometry? {
    let withCamera = screens.compactMap { screen -> (isBuiltIn: Bool, geometry: DisplayGeometry)? in
        let camera = cameraRect(
            screen: screen.frame, topInset: screen.topInset, left: screen.left, right: screen.right)
        return camera.map { (screen.isBuiltIn, DisplayGeometry(screen: screen.frame, camera: $0)) }
    }
    if let found = withCamera.first(where: \.isBuiltIn) ?? withCamera.first {
        return found.geometry
    }
    return screens.first.map { DisplayGeometry(screen: $0.frame, camera: nil) }
}

@MainActor
public protocol DisplayReading {
    /// Nil without any screen.
    func geometry() -> DisplayGeometry?
}

public struct Displays: DisplayReading {
    public init() {}

    public func geometry() -> DisplayGeometry? {
        displayGeometry(of: NSScreen.screens.map(Self.info))
    }

    private static func info(of screen: NSScreen) -> ScreenInfo {
        let number =
            screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? CGDirectDisplayID
        return ScreenInfo(
            frame: screen.frame, topInset: screen.safeAreaInsets.top,
            leftSize: screen.auxiliaryTopLeftArea?.size, rightSize: screen.auxiliaryTopRightArea?.size,
            isBuiltIn: number.map { CGDisplayIsBuiltin($0) != 0 } ?? false)
    }
}
