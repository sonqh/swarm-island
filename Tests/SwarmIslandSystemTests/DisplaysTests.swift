import AppKit
import SwarmIslandCore
import Testing

@testable import SwarmIslandSystem

private let areas = CGSize(width: 656, height: 32)

private func screen(x: CGFloat = 0, camera: Bool, builtIn: Bool = false) -> ScreenInfo {
    ScreenInfo(
        frame: CGRect(x: x, y: 0, width: 1512, height: 982), topInset: camera ? 32 : 0,
        leftSize: camera ? areas : nil, rightSize: camera ? areas : nil, isBuiltIn: builtIn)
}

@MainActor
struct DisplaysTests {
    // Covers: REQ-UI-003
    @Test func theAreasTouchTheEdgesOfAScreenToTheLeft() {
        let info = screen(x: -1512, camera: true)

        #expect(info.left == CGRect(x: -1512, y: 950, width: 656, height: 32))
        #expect(info.right == CGRect(x: -656, y: 950, width: 656, height: 32))
        #expect(displayGeometry(of: [info])?.camera == CGRect(x: -856, y: 950, width: 200, height: 32))
    }

    // Covers: REQ-UI-003
    @Test func aScreenWithACameraWinsOverTheFirstScreen() {
        let geometry = displayGeometry(of: [screen(camera: false), screen(x: 1512, camera: true)])

        #expect(geometry?.screen.minX == 1512)
        #expect(geometry?.camera?.minX == 2168)
    }

    // Covers: REQ-UI-003
    @Test func theBuiltInScreenWinsAmongScreensWithACamera() {
        let geometry = displayGeometry(of: [
            screen(camera: true), screen(x: 1512, camera: true, builtIn: true),
        ])

        #expect(geometry?.screen.minX == 1512)
    }

    // Covers: REQ-UI-003
    @Test func withoutACameraTheFirstScreenTakesTheMenuBar() {
        let geometry = displayGeometry(of: [
            screen(x: -1512, camera: false), screen(camera: false, builtIn: true),
        ])

        #expect(
            geometry == DisplayGeometry(screen: CGRect(x: -1512, y: 0, width: 1512, height: 982), camera: nil)
        )
    }

    // Covers: SCN-UI-003-5
    @Test func aTopInsetWithOneAreaIsNotACamera() {
        let info = ScreenInfo(
            frame: CGRect(x: 0, y: 0, width: 1512, height: 982), topInset: 32, leftSize: areas,
            rightSize: nil, isBuiltIn: true)

        #expect(displayGeometry(of: [info]) == DisplayGeometry(screen: info.frame, camera: nil))
    }

    // Covers: SCN-UI-003-1
    @Test func withoutAnyScreenThereIsNoGeometry() {
        #expect(displayGeometry(of: []) == nil)
    }

    // Covers: REQ-UI-003
    @Test func theRealReaderReturnsAScreenOfThisMac() throws {
        let geometry = try #require(Displays().geometry())

        #expect(NSScreen.screens.map(\.frame).contains(geometry.screen))
    }
}
