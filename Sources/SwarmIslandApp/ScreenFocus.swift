// Implements: REQ-UI-006
import SwiftUI

/// Remembers which button of one screen has the keyboard. Without it a button that appears later could take the
/// keyboard away, and the next Return would do something else than the user meant.
struct ScreenFocus: Equatable {
    fileprivate(set) var current: UUID?
    /// One button had the keyboard. After that only the user moves it.
    fileprivate(set) var isSettled = false

    var isLost: Bool { isSettled && current == nil }

    fileprivate mutating func changed(_ button: UUID, isFocused: Bool) {
        if isFocused {
            current = button
            isSettled = true
        } else if current == button {
            current = nil
        }
    }
}

extension EnvironmentValues {
    @Entry var screenFocus: Binding<ScreenFocus>?
}

/// Gives a screen its own memory of the keyboard.
struct ScreenFocusScope<Content: View>: View {
    @ViewBuilder let content: Content

    @State private var focus = ScreenFocus()

    var body: some View { content.environment(\.screenFocus, $focus) }
}

/// Moves the keyboard to a button and tells the screen about it.
struct TakesScreenFocus: ViewModifier {
    let takesFocus: Bool
    let catchesFocus: Bool
    @FocusState.Binding var isFocused: Bool

    @Environment(\.screenFocus) private var screen
    @State private var id = UUID()

    func body(content: Content) -> some View {
        content
            .onChange(of: takesFocus, initial: true) {
                guard takesFocus, screen?.wrappedValue.isSettled != true else { return }
                isFocused = true
                // The end of the control that had the keyboard can take it away again in the same turn.
                if screen == nil { Task { if !isFocused { isFocused = true } } }
            }
            .onChange(of: isFocused) { screen?.wrappedValue.changed(id, isFocused: isFocused) }
            .onChange(of: screen?.wrappedValue.isLost) {
                guard catchesFocus, screen?.wrappedValue.isLost == true else { return }
                // The next button reports its focus after the old one lost it.
                Task { if screen?.wrappedValue.isLost == true { isFocused = true } }
            }
            .onDisappear { screen?.wrappedValue.changed(id, isFocused: false) }
    }
}
