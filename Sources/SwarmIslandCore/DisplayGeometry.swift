// Implements: REQ-UI-003
import CoreGraphics
import Foundation

public struct DisplayGeometry: Equatable, Sendable {
    public var screen: CGRect
    public var camera: CGRect?

    public init(screen: CGRect, camera: CGRect?) {
        self.screen = screen
        self.camera = camera
    }
}

/// The camera housing between the two free areas at the top of a screen, or nil when the geometry does not show one.
/// The screen and the areas use the same coordinates, with the origin at the bottom left.
public func cameraRect(screen: CGRect, topInset: CGFloat, left: CGRect?, right: CGRect?) -> CGRect? {
    guard topInset > 0, let left, let right, right.minX > left.maxX else { return nil }
    return CGRect(x: left.maxX, y: screen.maxY - topInset, width: right.minX - left.maxX, height: topInset)
}
