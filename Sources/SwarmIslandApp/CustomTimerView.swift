// Implements: REQ-TIMER-003
import SwarmIslandCore
import SwiftUI

struct CustomTimerView: View {
    var send: (IslandEvent) -> Void = { _ in }

    @State var minutes = TimerMinutes()
    @FocusState private var fieldHasFocus: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: Layout.groupSpacing) {
            Text("Custom timer")
                .islandText(.title)
                .accessibilityAddTraits(.isHeader)
            HStack(spacing: Layout.badgeSpacing) {
                step("minus", "Decrease by 5 minutes", isEnabled: minutes.canStepDown) { minutes.stepDown() }
                field
                step("plus", "Increase by 5 minutes", isEnabled: minutes.canStepUp) { minutes.stepUp() }
            }
            Text("From 1 to 180 minutes")
                .islandText(.detail)
                .foregroundStyle((minutes.value == nil ? Theme.attention : Theme.secondary).color)
            HStack(spacing: Layout.buttonSpacing) {
                IslandButton("Cancel") { send(.back) }
                Spacer(minLength: 0)
                IslandButton(
                    minutes.value.map { "Start \($0) min" } ?? "Start", look: .primary, action: start
                )
                .disabled(minutes.value == nil)
            }
            .padding(.top, Layout.actionSpacing - Layout.groupSpacing)
        }
        .foregroundStyle(Theme.text.color)
        .padding(.horizontal, Layout.openSidePadding)
        .padding(.bottom, Layout.openBottomPadding)
    }

    private var field: some View {
        HStack(alignment: .firstTextBaseline, spacing: Layout.unitSpacing) {
            TextField("Minutes", text: $minutes.text)
                .textFieldStyle(.plain)
                .monospacedDigit()
                .focused($fieldHasFocus)
                .onSubmit(start)
                .padding(.horizontal, Layout.rowSidePadding)
                .frame(width: Layout.minutesFieldWidth, height: Layout.buttonHeight)
                .background(Theme.raised.color, in: shape)
                .overlay {
                    shape.strokeBorder(
                        (fieldHasFocus ? Theme.focusRing : Theme.border).color,
                        lineWidth: fieldHasFocus ? Layout.focusRingWidth : Layout.borderWidth)
                }
                .onAppear { fieldHasFocus = true }
            Text("min")
                .accessibilityHidden(true)
        }
        .islandText(.field)
    }

    private var shape: RoundedRectangle { RoundedRectangle(cornerRadius: Layout.fieldRadius) }

    private func step(
        _ symbol: String, _ name: String, isEnabled: Bool, action: @escaping () -> Void
    ) -> some View {
        IslandButton(look: .round) {
            action()
            // The button that reaches a limit turns off and would drop the keyboard.
            if !minutes.canStepDown || !minutes.canStepUp { fieldHasFocus = true }
        } label: {
            Image(systemName: symbol).accessibilityLabel(name)
        }
        .disabled(!isEnabled)
    }

    private func start() {
        if let value = minutes.value { send(.timer(.start(.custom, minutes: value))) }
    }
}
