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

public func cameraRect(screen: CGRect, topInset: CGFloat, left: CGRect?, right: CGRect?) -> CGRect? {
    nil
}
