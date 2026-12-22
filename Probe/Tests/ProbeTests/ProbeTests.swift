import AppKit
import Carbon
import SwiftUI
import Testing
@testable import Probe

@MainActor @Suite struct ProbeTests {
    @Test func rendersView() throws {
        _ = NSApplication.shared
        let host = NSHostingView(rootView: Sample())
        host.frame = CGRect(x: 0, y: 0, width: 520, height: 120)
        host.layoutSubtreeIfNeeded()
        let image = try #require(host.bitmapImageRepForCachingDisplay(in: host.bounds))
        host.cacheDisplay(in: host.bounds, to: image)
        let data = try #require(image.representation(using: .png, properties: [:]))
        let folder = URL(filePath: #filePath).deletingLastPathComponent().appending(path: "../../out")
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        try data.write(to: folder.appending(path: "view.png"))
        print("PROBE image \(image.pixelsWide)x\(image.pixelsHigh)")
    }

    @Test func showsPanel() {
        _ = NSApplication.shared
        for screen in NSScreen.screens {
            print("PROBE screen \(screen.frame) inset \(screen.safeAreaInsets.top) left \(String(describing: screen.auxiliaryTopLeftArea))")
        }
        let panel = SamplePanel(contentRect: CGRect(x: 100, y: 100, width: 520, height: 120),
            styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        panel.makeKeyAndOrderFront(nil)
        print("PROBE panel visible \(panel.isVisible) key \(panel.isKeyWindow) active \(NSApp.isActive)")
        #expect(panel.isVisible)
        panel.orderOut(nil)
    }

    @Test func registersShortcut() {
        var reference: EventHotKeyRef?
        let status = RegisterEventHotKey(49, UInt32(optionKey), EventHotKeyID(signature: 1, id: 1),
            GetEventDispatcherTarget(), 0, &reference)
        print("PROBE hotkey status \(status)")
        #expect(status == noErr)
    }
}
