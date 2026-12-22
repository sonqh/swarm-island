import AppKit

/// What VoiceOver finds in a view, and so also what a person reads there.
struct AccessibleElement: Equatable {
    var text: String
    var isEnabled: Bool
}

@MainActor
func accessibleElements(in root: Any) -> [AccessibleElement] {
    guard let element = root as? any NSAccessibilityProtocol else { return [] }
    let texts = [
        element.accessibilityLabel(), element.accessibilityTitle(), element.accessibilityValue() as? String,
    ]
    let own = texts.compactMap(\.self).filter { !$0.isEmpty }.map {
        AccessibleElement(text: $0, isEnabled: element.isAccessibilityEnabled())
    }
    return own + (element.accessibilityChildren() ?? []).flatMap { accessibleElements(in: $0) }
}
