import AppKit
import SwarmIslandCore
import Testing

@testable import SwarmIslandApp

// Temporary: measures how macOS answers a request to activate the app.
extension WindowTests {
    @MainActor @Suite(.serialized)
    struct ProbeTests {
        @Test(arguments: ["direct", "after panel", "after panel, later turn", "panel stays key", "ignoring"])
        func activation(way: String) async {
            _ = NSApplication.shared
            NSApp.setActivationPolicy(.accessory)
            let panel = IslandPanel()
            panel.setFrame(CGRect(x: 100, y: 100, width: 200, height: 100), display: true)
            let window = NSWindow(
                contentRect: CGRect(x: 100, y: 300, width: 200, height: 100), styleMask: [.titled, .closable],
                backing: .buffered, defer: false)
            window.isReleasedWhenClosed = false
            var log = ["start active \(NSApp.isActive)"]
            if way.contains("panel") {
                panel.orderFrontRegardless()
                panel.takeKeyboard()
                log.append("panel key \(panel.isKeyWindow) active \(NSApp.isActive)")
                if way != "panel stays key" { panel.returnKeyboard() }
                log.append("returned, active \(NSApp.isActive)")
            }
            if way.contains("later") {
                await wait(until: { !NSApp.isActive }, turns: 100)
                log.append("later, active \(NSApp.isActive)")
            }
            if way == "ignoring" { NSApp.activate(ignoringOtherApps: true) } else { NSApp.activate() }
            window.makeKeyAndOrderFront(nil)
            log.append("at once key \(window.isKeyWindow)")
            await wait(until: { window.isKeyWindow }, turns: 100)
            log.append(
                "end key \(window.isKeyWindow) running \(NSRunningApplication.current.isActive) front \(NSWorkspace.shared.frontmostApplication?.bundleIdentifier ?? "none")"
            )
            window.close()
            panel.hide()
            await wait(until: { !NSApp.isActive }, turns: 100)
            Issue.record("PROBE \(way): \(log.joined(separator: "; "))")
        }
    }
}
