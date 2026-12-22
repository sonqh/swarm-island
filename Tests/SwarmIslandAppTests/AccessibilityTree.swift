import AppKit

/// What VoiceOver finds in a view, and so also what a person reads there.
struct AccessibleElement: Equatable {
    var text: String
    var isEnabled: Bool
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

/// The classes and roles, to see why a text is missing.
@MainActor
func accessibilityOutline(of root: NSObject, depth: Int = 0) -> String {
    func read(_ key: String) -> Any? {
        root.responds(to: NSSelectorFromString(key)) ? root.value(forKey: key) : nil
    }
    let children = read("accessibilityChildren") as? [NSObject] ?? []
    let line = "\(String(repeating: " ", count: depth))\(type(of: root)) \(read("accessibilityRole") ?? "-") \(read("accessibilityLabel") ?? "-") \(read("accessibilityValue") ?? "-")\n"
    return line + children.map { accessibilityOutline(of: $0, depth: depth + 1) }.joined()
}
