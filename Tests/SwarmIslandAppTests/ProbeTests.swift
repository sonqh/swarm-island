import AppKit
import SwarmIslandCore
import Testing

@testable import SwarmIslandApp

// Temporary: measures how macOS answers a request to activate the app.
extension WindowTests {
    @MainActor @Suite(.serialized)
    struct ProbeTests {
        @Test(arguments: ["once", "key again", "regular"])
        func activation(way: String) async {
            _ = NSApplication.shared
            NSApp.setActivationPolicy(way == "regular" ? .regular : .accessory)
            let front = NSWorkspace.shared.frontmostApplication
            let window = NSWindow(
                contentRect: CGRect(x: 100, y: 300, width: 200, height: 100), styleMask: [.titled, .closable],
                backing: .buffered, defer: false)
            window.isReleasedWhenClosed = false
            var log = ["front \(front?.bundleIdentifier ?? "none") finished \(NSRunningApplication.current.isFinishedLaunching) running \(NSApp.isRunning)"]
            NSApp.activate()
            window.makeKeyAndOrderFront(nil)
            window.orderFrontRegardless()
            NSApp.activate(ignoringOtherApps: true)
            await wait(until: { window.isKeyWindow }, turns: 200)
            log.append("key \(window.isKeyWindow) app \(NSApp.isActive) running \(NSRunningApplication.current.isActive)")
            if way == "key again" {
                window.makeKey()
                await wait(until: { window.isKeyWindow }, turns: 100)
                log.append("again key \(window.isKeyWindow) app \(NSApp.isActive)")
            }
            window.close()
            if let front {
                NSApp.yieldActivation(to: front)
                log.append("back \(front.activate(from: .current))")
            }
            await wait(until: { !NSRunningApplication.current.isActive }, turns: 200)
            log.append("end running \(NSRunningApplication.current.isActive) front \(NSWorkspace.shared.frontmostApplication?.bundleIdentifier ?? "none")")
            NSApp.setActivationPolicy(.accessory)
            Issue.record("PROBE \(way): \(log.joined(separator: "; "))")
        }
    }
}
