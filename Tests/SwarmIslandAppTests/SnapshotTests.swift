import AppKit
import SwiftUI
import Testing

@testable import SwarmIslandApp

/// Draws a view at scale 2, writes it to `.build/snapshots/` and returns its size in points.
@MainActor
private func render(_ scene: IslandScene) throws -> (size: CGSize, pixelsWide: Int, bitmap: NSBitmapImageRep)
{
    _ = NSApplication.shared  // CI has no running app.
    let view = NSHostingView(rootView: scene.view)
    view.frame = CGRect(origin: .zero, size: view.fittingSize)
    view.layoutSubtreeIfNeeded()
    let size = view.bounds.size
    let bitmap = try #require(
        NSBitmapImageRep(
            bitmapDataPlanes: nil, pixelsWide: Int(size.width * 2), pixelsHigh: Int(size.height * 2),
            bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
            colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0))
    bitmap.size = size
    view.cacheDisplay(in: view.bounds, to: bitmap)

    let folder = URL(filePath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
        .appending(path: ".build/snapshots")
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    let png = try #require(bitmap.representation(using: .png, properties: [:]))
    try png.write(to: folder.appending(path: "\(scene.name).png"))
    return (size, bitmap.pixelsWide, bitmap)
}

@MainActor
struct SnapshotTests {
    private func scene(_ name: String) throws -> IslandScene {
        try #require(IslandScene.all.first { $0.name == name })
    }

    // The widths of D6 for a camera of 200 points. Peek and Home have 10 points more on each
    // side at the camera.
    // Covers: REQ-UI-001
    @Test(arguments: [
        ("idle", CGFloat(200)), ("peek", CGFloat(380)), ("hud", CGFloat(380)), ("drop", CGFloat(400)),
        ("drop-2", CGFloat(400)),
        ("compact-timer", CGFloat(304)), ("compact-meeting", CGFloat(304)), ("compact-large", CGFloat(328)),
        ("peek-timer", CGFloat(380)), ("peek-also", CGFloat(380)), ("home-finished", CGFloat(540)),
        ("home-empty", CGFloat(540)),
        ("home-calendar-ask", CGFloat(540)), ("home-calendar-off", CGFloat(540)),
        ("home-meeting", CGFloat(540)), ("home-meeting-joined", CGFloat(540)),
        ("home-meeting-large", CGFloat(540)), ("today", CGFloat(540)), ("home-event", CGFloat(540)),
        ("peek-event", CGFloat(380)), ("today-event", CGFloat(540)),
        ("home-empty-large", CGFloat(540)), ("home-menu-bar", CGFloat(520)),
        ("shelf-empty", CGFloat(540)), ("shelf-files", CGFloat(540)), ("shelf-removed", CGFloat(540)),
        ("shelf-large", CGFloat(540)),
        ("timer-presets", CGFloat(540)), ("timer-custom", CGFloat(540)),
        ("timer-running", CGFloat(540)), ("timer-paused", CGFloat(540)),
        ("timer-finished", CGFloat(540)), ("timer-ended", CGFloat(540)),
        ("timer-presets-large", CGFloat(540)),
        ("settings-general", CGFloat(480)),
        ("settings-shortcut-in-use", CGFloat(480)), ("settings-privacy", CGFloat(480)),
    ])
    func eachSceneRendersAtItsWidth(name: String, width: CGFloat) throws {
        let image = try render(try scene(name))

        #expect(image.size.width == width)
        #expect(image.pixelsWide == Int(width * 2))
    }

    // The black widens to the top edge of the screen, and only there.
    // Covers: REQ-UI-001
    @Test(arguments: ["peek", "hud", "home-empty"])
    func theIslandHasConcaveTopCorners(name: String) throws {
        let bitmap = try render(try scene(name)).bitmap
        func isBlack(_ x: Int, _ y: Int) throws -> Bool {
            try #require(bitmap.colorAt(x: x, y: y)).alphaComponent > 0.5
        }

        for x in [6, bitmap.pixelsWide - 7] {
            #expect(try isBlack(x, 0))
            #expect(try !isBlack(x, 16))
        }
        #expect(try isBlack(24, 40))
        #expect(try !isBlack(12, 40))
    }

    // Covers: REQ-UI-001
    @Test func theClosedIslandIsAsHighAsTheCamera() throws {
        #expect(try render(try scene("idle")).size.height == 32)
    }

    // The pictures show the conflict and the missing approval only in the second scene.
    // Covers: SCN-UI-006-3, SCN-UI-010-2
    @Test func theProblemsMakeTheSettingsHigher() throws {
        let usual = try render(try scene("settings-general")).size.height
        let problems = try render(try scene("settings-shortcut-in-use")).size.height

        #expect(problems > usual)
    }

    // Covers: SCN-UI-009-1
    @Test func largerTextMakesHomeHigher() throws {
        let usual = try render(try scene("home-empty")).size.height
        let large = try render(try scene("home-empty-large")).size.height

        #expect(large > usual)
    }
}
