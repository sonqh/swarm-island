import AppKit

/// What VoiceOver finds in a view, and so also what a person reads there.
struct AccessibleElement: Equatable {
    var text: String
    var isEnabled: Bool
}

/// SwiftUI builds the elements only for an assistive app, so say once that there is one.
@MainActor
func turnOnAccessibility() {
    NSApplication.shared.setValue(true, forKey: "accessibilityEnhancedUserInterface")
}

/// The elements of SwiftUI answer the messages without the protocol, so ask by name.
@MainActor
func accessibleElements(in root: NSObject) -> [AccessibleElement] {
    func read(_ key: String) -> Any? {
        root.responds(to: NSSelectorFromString(key)) ? root.value(forKey: key) : nil
    }
    let texts = ["accessibilityLabel", "accessibilityTitle", "accessibilityValue"].compactMap {
        read($0) as? String
    }
    let isEnabled = read("isAccessibilityEnabled") as? Bool ?? true
    let children = read("accessibilityChildren") as? [NSObject] ?? []
    return texts.filter { !$0.isEmpty }.map { AccessibleElement(text: $0, isEnabled: isEnabled) }
        + children.flatMap { accessibleElements(in: $0) }
}
