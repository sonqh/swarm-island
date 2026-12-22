import AppKit
import ApplicationServices
import SwarmIslandCore
import Testing

@testable import SwarmIslandApp

private func axTexts(_ element: AXUIElement, depth: Int = 0) -> String {
    func read(_ name: String) -> CFTypeRef? {
        var value: CFTypeRef?
        let status = AXUIElementCopyAttributeValue(element, name as CFString, &value)
        return status == .success ? value : "error \(status.rawValue)" as CFString
    }
    let line = "\(String(repeating: " ", count: depth))\(read("AXRole") as Any) \(read("AXTitle") as Any) \(read("AXDescription") as Any) \(read("AXValue") as Any)\n"
    let children = read("AXChildren") as? [AXUIElement] ?? []
    return depth > 8 ? line : line + children.map { axTexts($0, depth: depth + 1) }.joined()
}

extension WindowTests {
    @MainActor @Suite(.serialized)
    struct AccessibilityProbeTests {
        @Test func probe() async throws {
            let harness = OpenIsland()
            defer { harness.presenter.stop() }
            await harness.show(.customTimer)
            var report = "trusted \(AXIsProcessTrusted())\n"
            let app = AXUIElementCreateApplication(getpid())
            let pid = getpid()
            report += await Task.detached { axTexts(AXUIElementCreateApplication(pid)) }.value
            report += "set enhanced \(AXUIElementSetAttributeValue(app, "AXEnhancedUserInterface" as CFString, kCFBooleanTrue).rawValue)\n"
            report += "set manual \(AXUIElementSetAttributeValue(app, "AXManualAccessibility" as CFString, kCFBooleanTrue).rawValue)\n"
            await wait(until: { false }, turns: 10)
            report += accessibilityOutline(of: harness.panel.contentView!)
            let selector = NSSelectorFromString("setAccessibilityEnhancedUserInterface:")
            report += "responds \(NSApp.responds(to: selector))\n"
            if NSApp.responds(to: selector) { NSApp.setValue(true, forKey: "accessibilityEnhancedUserInterface") }
            await wait(until: { false }, turns: 10)
            report += accessibilityOutline(of: harness.panel.contentView!)
            let hit = harness.panel.contentView!.accessibilityHitTest(NSPoint(x: 512, y: 700))
            report += "hit \(String(describing: hit))\n"
            report += accessibilityOutline(of: harness.panel.contentView!)
            report += "focused \(String(describing: harness.panel.contentView!.accessibilityFocusedUIElement))\n"
            Issue.record("\(report)")
        }
    }
}
