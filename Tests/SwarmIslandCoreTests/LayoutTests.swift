import CoreGraphics
import Foundation
import SwarmIslandCore
import Testing

/// A screen with a camera housing in the middle, as AppKit describes it: the origin is at the bottom left.
private struct Notched {
    let screen: CGRect
    let inset: CGFloat
    let left: CGRect
    let right: CGRect

    init(
        origin: CGPoint = .zero, width: CGFloat = 1512, height: CGFloat = 982, camera: CGFloat,
        inset: CGFloat = 32
    ) {
        let side = (width - camera) / 2
        let top = origin.y + height - inset
        screen = CGRect(origin: origin, size: CGSize(width: width, height: height))
        self.inset = inset
        left = CGRect(x: origin.x, y: top, width: side, height: inset)
        right = CGRect(x: origin.x + side + camera, y: top, width: side, height: inset)
    }

    var camera: CGRect? { cameraRect(screen: screen, topInset: inset, left: left, right: right) }
}

struct LayoutTests {
    // Covers: REQ-UI-003
    @Test(arguments: [(CGFloat(180), CGFloat(666)), (CGFloat(200), CGFloat(656))])
    func theCameraLiesBetweenTheTwoAreas(width: CGFloat, x: CGFloat) {
        #expect(Notched(camera: width).camera == CGRect(x: x, y: 950, width: width, height: 32))
    }

    // Covers: REQ-UI-003
    @Test func aScaledResolutionMovesTheCameraWithTheScreen() {
        let notched = Notched(width: 1800, height: 1169, camera: 220, inset: 38)

        #expect(notched.camera == CGRect(x: 790, y: 1131, width: 220, height: 38))
    }

    // Covers: REQ-UI-003
    @Test func aScreenToTheLeftKeepsItsNegativeOrigin() {
        let notched = Notched(origin: CGPoint(x: -1512, y: -200), camera: 200)

        #expect(notched.camera == CGRect(x: -856, y: 750, width: 200, height: 32))
    }

    // Covers: SCN-UI-003-5
    @Test func oneMissingAreaMeansNoCamera() {
        let notched = Notched(camera: 200)

        #expect(cameraRect(screen: notched.screen, topInset: 32, left: nil, right: notched.right) == nil)
        #expect(cameraRect(screen: notched.screen, topInset: 32, left: notched.left, right: nil) == nil)
        #expect(cameraRect(screen: notched.screen, topInset: 32, left: nil, right: nil) == nil)
    }

    // Covers: REQ-UI-003
    @Test func aScreenWithoutATopInsetOrAGapHasNoCamera() {
        let notched = Notched(camera: 200)
        let touching = Notched(camera: 0)

        #expect(
            cameraRect(screen: notched.screen, topInset: 0, left: notched.left, right: notched.right) == nil)
        #expect(touching.camera == nil)
    }

    // Covers: REQ-UI-003
    @Test(arguments: [
        (Presentation.closed, IslandMode.idle),
        (Presentation.peek, IslandMode.peek),
        (Presentation.open(.home), IslandMode.open),
    ])
    func thePresentationSelectsTheMode(presentation: Presentation, mode: IslandMode) {
        var state = IslandState()
        state.presentation = presentation

        #expect(Layout.mode(for: state) == mode)
    }

    // Each mode wins over all later ones.
    // Covers: REQ-HOME-004
    @Test func theModesHaveTheOrderOfD6() {
        var state = IslandState()
        state.hud = Hud(symbol: .done, title: "", detail: "", until: Date(timeIntervalSinceReferenceDate: 0))
        #expect(Layout.mode(for: state) == .hud)

        state.presentation = .peek
        #expect(Layout.mode(for: state) == .peek)

        state.presentation = .open(.home)
        #expect(Layout.mode(for: state) == .open)

        state.isDropTarget = true
        #expect(Layout.mode(for: state) == .drop)
    }

    // One case for each row of the size table of D6, with a camera of 200 by 32 points.
    // Covers: REQ-UI-003
    @Test(arguments: [
        (IslandMode.idle, false, CGSize(width: 200, height: 32), CGFloat(10)),
        (IslandMode.compact, false, CGSize(width: 304, height: 32), CGFloat(10)),
        (IslandMode.compact, true, CGSize(width: 328, height: 32), CGFloat(10)),
        (IslandMode.peek, false, CGSize(width: 360, height: 90), CGFloat(22)),
        (IslandMode.open, false, CGSize(width: 520, height: 90), CGFloat(26)),
        (IslandMode.hud, false, CGSize(width: 360, height: 90), CGFloat(22)),
        (IslandMode.drop, false, CGSize(width: 380, height: 90), CGFloat(22)),
    ])
    func eachModeHasItsSizeAndCorner(mode: IslandMode, largerText: Bool, size: CGSize, radius: CGFloat) {
        let result = Layout.size(
            for: mode, camera: CGSize(width: 200, height: 32), screen: CGSize(width: 1512, height: 982),
            contentHeight: 90, largerText: largerText)

        #expect(result == size)
        #expect(Layout.bottomCornerRadius(for: mode) == radius)
    }

    // The closed island keeps the shape of the camera housing.
    // Covers: REQ-UI-001
    @Test(arguments: [
        (IslandMode.idle, CGFloat(0)), (IslandMode.compact, CGFloat(0)), (IslandMode.peek, CGFloat(10)),
        (IslandMode.open, CGFloat(10)), (IslandMode.hud, CGFloat(10)), (IslandMode.drop, CGFloat(10)),
    ])
    func peekAndTheOpenIslandHaveConcaveCorners(mode: IslandMode, radius: CGFloat) {
        #expect(Layout.concaveTopRadius(for: mode) == radius)
    }

    // Covers: REQ-UI-003
    @Test func theSizeStaysInsideASmallScreen() {
        let size = Layout.size(
            for: .open, camera: CGSize(width: 200, height: 32), screen: CGSize(width: 500, height: 400),
            contentHeight: 900, largerText: false)

        #expect(size == CGSize(width: 476, height: 354))
    }

    // Covers: REQ-UI-003
    @Test func thePanelIsCenteredOnTheCameraAtTheTopOfTheScreen() {
        let screen = CGRect(x: -1512, y: -200, width: 1512, height: 982)
        let camera = CGRect(x: -856, y: 750, width: 200, height: 32)

        let frame = Layout.panelFrame(size: CGSize(width: 520, height: 300), camera: camera, screen: screen)

        #expect(frame == CGRect(x: -1016, y: 482, width: 520, height: 300))
    }

    // Covers: REQ-UI-003
    @Test(arguments: [(CGFloat(800), true), (CGFloat(799), false)])
    func theMenuBarTakesOverWithLessThan300PointsBesideTheCamera(width: CGFloat, fits: Bool) {
        let notched = Notched(width: width, camera: 200)
        let geometry = DisplayGeometry(screen: notched.screen, camera: notched.camera)

        #expect((Layout.usableCamera(geometry) != nil) == fits)
    }

    // Covers: SCN-UI-003-5
    @Test func aScreenWithoutACameraUsesTheMenuBar() {
        let geometry = DisplayGeometry(screen: CGRect(x: 0, y: 0, width: 1920, height: 1080), camera: nil)

        #expect(Layout.usableCamera(geometry) == nil)
    }

    // The entry is 30 points wide and 24 high. The panel starts 4 points below it.
    // Covers: SCN-UI-008-1
    @Test(arguments: [
        (CGFloat(800), CGFloat(555)),  // Centered on the entry.
        (CGFloat(1410), CGFloat(908)),  // Near the right edge.
        (CGFloat(20), CGFloat(12)),  // Near the left edge.
    ])
    func theMenuBarPanelStaysInsideTheScreen(entryX: CGFloat, x: CGFloat) {
        let screen = CGRect(x: 0, y: 0, width: 1440, height: 900)
        let entry = CGRect(x: entryX, y: 876, width: 30, height: 24)

        let frame = Layout.menuBarPanelFrame(
            size: CGSize(width: 520, height: 300), entry: entry, screen: screen)

        #expect(frame == CGRect(x: x, y: 572, width: 520, height: 300))
    }

    // Covers: SCN-UI-008-1
    @Test func theMenuBarPanelFollowsAScreenToTheLeft() {
        let screen = CGRect(x: -1440, y: 100, width: 1440, height: 900)
        let entry = CGRect(x: -20, y: 976, width: 20, height: 24)

        let frame = Layout.menuBarPanelFrame(
            size: CGSize(width: 520, height: 300), entry: entry, screen: screen)

        #expect(frame == CGRect(x: -532, y: 672, width: 520, height: 300))
    }
}
